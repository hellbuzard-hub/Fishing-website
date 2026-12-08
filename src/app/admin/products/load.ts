import "server-only";
import { db } from "@/lib/db";
import type { ProductFormValues } from "@/components/admin/product-form";

export async function loadProductForm(id: string) {
  const p = await db().product.findUnique({
    where: { id },
    include: { variants: { orderBy: [{ priceCents: "asc" }, { sku: "asc" }] } },
  });
  if (!p) return null;
  const values: ProductFormValues = {
    slug: p.slug,
    name: p.name,
    tagline: p.tagline ?? "",
    description: p.description,
    category: p.category,
    type: p.type,
    species: p.species,
    waterClarity: p.waterClarity,
    images: p.images,
    featured: p.featured,
    active: p.active,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      priceCents: v.priceCents,
      stock: v.stock,
      poundTest: v.poundTest,
      lengthYds: v.lengthYds,
      weightOz: v.weightOz?.toNumber() ?? null,
      color: v.color,
      colorHex: v.colorHex,
      active: v.active,
    })),
  };
  return { values, slug: p.slug, active: p.active, updatedAt: p.updatedAt };
}
