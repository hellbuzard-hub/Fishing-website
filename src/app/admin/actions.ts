"use server";

import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { CATALOG_TAG } from "@/lib/data/catalog";
import { idSchema, productInputSchema } from "@/lib/validation";

export type SaveProductResult = { ok: false; error: string; fieldErrors?: Record<string, string> };

class ValidationFailure extends Error {
  constructor(public fieldErrors: Record<string, string>) {
    super("validation");
  }
}

/**
 * Create (productId = null) or update a product and its variants.
 * Every admin action re-checks the role: server actions are public POST
 * endpoints, so the proxy and the page guard are not enough on their own.
 */
export async function saveProduct(productId: string | null, input: unknown): Promise<SaveProductResult> {
  await requireAdmin();

  if (productId !== null && !idSchema.safeParse(productId).success) {
    return { ok: false, error: "Unknown product." };
  }

  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "form";
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }
  const { variants, ...p } = parsed.data;

  // Duplicate SKUs inside the submission itself.
  const seen = new Map<string, number>();
  const dupErrors: Record<string, string> = {};
  variants.forEach((v, i) => {
    if (seen.has(v.sku)) dupErrors[`variants.${i}.sku`] = "Duplicate SKU in this product";
    seen.set(v.sku, i);
  });
  if (Object.keys(dupErrors).length) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: dupErrors };

  let savedId: string;
  try {
    savedId = await db().$transaction(async (tx) => {
      // Friendly uniqueness errors (the DB constraints remain the real guarantee).
      const slugOwner = await tx.product.findUnique({ where: { slug: p.slug }, select: { id: true } });
      if (slugOwner && slugOwner.id !== productId) throw new ValidationFailure({ slug: "Another product uses this slug" });

      const skuOwners = await tx.productVariant.findMany({
        where: { sku: { in: variants.map((v) => v.sku) } },
        select: { id: true, sku: true, productId: true },
      });
      const skuErrors: Record<string, string> = {};
      variants.forEach((v, i) => {
        const owner = skuOwners.find((o) => o.sku === v.sku);
        if (owner && owner.id !== v.id) skuErrors[`variants.${i}.sku`] = "SKU already in use";
      });
      if (Object.keys(skuErrors).length) throw new ValidationFailure(skuErrors);

      const productData = {
        slug: p.slug,
        name: p.name,
        tagline: p.tagline || null,
        description: p.description,
        category: p.category,
        type: p.type,
        species: p.species,
        waterClarity: p.waterClarity,
        images: p.images,
        featured: p.featured,
        active: p.active,
      };

      const product = productId
        ? await tx.product.update({ where: { id: productId }, data: productData, select: { id: true } })
        : await tx.product.create({ data: productData, select: { id: true } });

      const existing = await tx.productVariant.findMany({
        where: { productId: product.id },
        select: { id: true, _count: { select: { orderItems: true } } },
      });
      const existingIds = new Set(existing.map((e) => e.id));

      const keep = new Set<string>();
      for (const [i, v] of variants.entries()) {
        const data = {
          sku: v.sku,
          name: v.name,
          priceCents: v.priceCents,
          stock: v.stock,
          poundTest: v.poundTest ?? null,
          lengthYds: v.lengthYds ?? null,
          weightOz: v.weightOz ?? null,
          color: v.color || null,
          colorHex: v.colorHex ?? null,
          active: v.active,
        };
        if (v.id) {
          // A variant id from the client must belong to THIS product (no moving
          // another product's variants by posting its id).
          if (!existingIds.has(v.id)) throw new ValidationFailure({ [`variants.${i}.sku`]: "Unknown variant" });
          await tx.productVariant.update({ where: { id: v.id }, data });
          keep.add(v.id);
        } else {
          await tx.productVariant.create({ data: { ...data, productId: product.id } });
        }
      }

      // Removed variants: delete if never ordered; otherwise deactivate so order
      // history and any in-flight webhook stock updates still resolve.
      for (const e of existing) {
        if (keep.has(e.id)) continue;
        if (e._count.orderItems === 0) await tx.productVariant.delete({ where: { id: e.id } });
        else await tx.productVariant.update({ where: { id: e.id }, data: { active: false } });
      }
      return product.id;
    });
  } catch (e) {
    if (e instanceof ValidationFailure) {
      return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: e.fieldErrors };
    }
    const code = (e as { code?: string }).code;
    if (code === "P2002") return { ok: false, error: "A slug or SKU is already in use." };
    if (code === "P2025") return { ok: false, error: "That product no longer exists." };
    console.error("[admin] saveProduct failed", e);
    return { ok: false, error: "Could not save the product. Please try again." };
  }

  // Storefront reads are cached under this tag; expire them now so the next
  // request (including the redirect below) sees the change.
  updateTag(CATALOG_TAG);
  redirect(`/admin/products/${savedId}?saved=1`);
}

export async function markOrderFulfilled(orderId: string) {
  await requireAdmin();
  const id = idSchema.parse(orderId);
  // Conditional update: only PAID orders can ship; a concurrent refund wins.
  await db().order.updateMany({
    where: { id, status: "PAID" },
    data: { status: "FULFILLED", fulfilledAt: new Date() },
  });
  refresh();
}

export async function resolveOrderReview(orderId: string) {
  const session = await requireAdmin();
  const id = idSchema.parse(orderId);
  const order = await db().order.findUnique({ where: { id }, select: { reviewReason: true } });
  if (!order) return;
  const note = `Resolved by ${session.user.email ?? "admin"} on ${new Date().toISOString()}`;
  await db().order.update({
    where: { id },
    data: {
      needsReview: false,
      reviewReason: order.reviewReason ? `${order.reviewReason}\n${note}` : note,
    },
  });
  refresh();
}
