import "server-only";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { MAX_QTY_PER_LINE, type CartInput } from "@/lib/validation";

/**
 * Server-side cart pricing — the ONLY source of truth for what a customer pays.
 * The browser sends variant ids + quantities; everything else (price, name,
 * availability, shipping) is read from the database here. Never cached:
 * prices and stock must be current at checkout.
 */

export type PricedLine = {
  variantId: string;
  sku: string;
  slug: string;
  productName: string;
  variantName: string;
  image: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
};

export type CartIssue =
  | { variantId: string; kind: "unavailable" }
  | { variantId: string; kind: "quantity_reduced"; requested: number; available: number };

export type PricedCart = {
  lines: PricedLine[];
  issues: CartIssue[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  freeShippingThresholdCents: number;
  currency: "usd";
};

export function shippingFor(subtotalCents: number) {
  const threshold = env("FREE_SHIPPING_THRESHOLD_CENTS");
  return { threshold, shippingCents: subtotalCents === 0 || subtotalCents >= threshold ? 0 : env("FLAT_SHIPPING_CENTS") };
}

export async function priceCart(input: CartInput): Promise<PricedCart> {
  // Merge duplicate lines so `[{a,1},{a,1}]` can't bypass per-line limits.
  const requested = new Map<string, number>();
  for (const item of input.items) {
    requested.set(item.variantId, Math.min(MAX_QTY_PER_LINE, (requested.get(item.variantId) ?? 0) + item.quantity));
  }

  const variants = await db().productVariant.findMany({
    where: { id: { in: [...requested.keys()] }, active: true, product: { active: true } },
    include: { product: { select: { name: true, slug: true, images: true } } },
  });
  const byId = new Map(variants.map((v) => [v.id, v]));

  const lines: PricedLine[] = [];
  const issues: CartIssue[] = [];

  for (const [variantId, qty] of requested) {
    const v = byId.get(variantId);
    if (!v || v.stock <= 0) {
      issues.push({ variantId, kind: "unavailable" });
      continue;
    }
    const quantity = Math.min(qty, v.stock);
    if (quantity < qty) issues.push({ variantId, kind: "quantity_reduced", requested: qty, available: quantity });
    lines.push({
      variantId,
      sku: v.sku,
      slug: v.product.slug,
      productName: v.product.name,
      variantName: v.name,
      image: v.product.images[0] ?? "",
      unitPriceCents: v.priceCents,
      quantity,
      lineTotalCents: v.priceCents * quantity,
    });
  }

  const subtotalCents = lines.reduce((n, l) => n + l.lineTotalCents, 0);
  const { threshold, shippingCents } = shippingFor(subtotalCents);
  return {
    lines,
    issues,
    subtotalCents,
    shippingCents,
    totalCents: subtotalCents + shippingCents,
    freeShippingThresholdCents: threshold,
    currency: "usd",
  };
}
