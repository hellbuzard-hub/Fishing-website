import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import type { Prisma, Species } from "@/generated/prisma/client";
import type { CatalogQuery } from "@/lib/validation";
import type { CatalogResult, ProductDTO } from "./types";

/** Cache tag invalidated by the admin dashboard whenever inventory changes. */
export const CATALOG_TAG = "catalog";
export const PAGE_SIZE = 12;
const LOW_STOCK = 5;

const productInclude = {
  variants: {
    where: { active: true },
    orderBy: [{ poundTest: "asc" }, { weightOz: "asc" }, { priceCents: "asc" }],
  },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

function toDTO(p: ProductRow): ProductDTO {
  const prices = p.variants.map((v) => v.priceCents);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
    category: p.category,
    type: p.type,
    species: p.species,
    waterClarity: p.waterClarity,
    images: p.images,
    featured: p.featured,
    minPriceCents: prices.length ? Math.min(...prices) : 0,
    maxPriceCents: prices.length ? Math.max(...prices) : 0,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      priceCents: v.priceCents,
      // Expose availability, not exact inventory counts.
      inStock: v.stock > 0,
      lowStock: v.stock > 0 && v.stock <= LOW_STOCK,
      poundTest: v.poundTest,
      lengthYds: v.lengthYds,
      weightOz: v.weightOz === null ? null : Number(v.weightOz),
      color: v.color,
      colorHex: v.colorHex,
    })),
  };
}

export async function getFeaturedProducts(limit = 8): Promise<ProductDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const rows = await db().product.findMany({
    where: { active: true, featured: true, variants: { some: { active: true } } },
    include: productInclude,
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  return rows.map(toDTO);
}

export async function getProductBySlug(slug: string): Promise<ProductDTO | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const row = await db().product.findFirst({
    where: { slug, active: true },
    include: productInclude,
  });
  return row && row.variants.length ? toDTO(row) : null;
}

export async function getAllProductSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const rows = await db().product.findMany({ where: { active: true }, select: { slug: true } });
  return rows.map((r) => r.slug);
}

export async function getRelatedProducts(product: ProductDTO, limit = 4): Promise<ProductDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const rows = await db().product.findMany({
    where: {
      active: true,
      id: { not: product.id },
      species: { hasSome: product.species as Species[] },
      variants: { some: { active: true } },
    },
    include: productInclude,
    take: 24,
  });
  // Prefer a mix: same category first, then complementary (line ↔ bait).
  const dtos = rows.map(toDTO);
  const same = dtos.filter((p) => p.type === product.type);
  const other = dtos.filter((p) => p.type !== product.type);
  return [...other.filter((p) => p.category !== product.category).slice(0, 2), ...same, ...other]
    .filter((p, i, arr) => arr.findIndex((x) => x.id === p.id) === i)
    .slice(0, limit);
}

/** Distinct variant colours for the Gear Finder colour filter. */
export async function getColorFacets(): Promise<{ color: string; hex: string | null }[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const rows = await db().productVariant.findMany({
    where: { active: true, color: { not: null }, product: { active: true } },
    select: { color: true, colorHex: true },
    distinct: ["color"],
    orderBy: { color: "asc" },
  });
  return rows.map((r) => ({ color: r.color!, hex: r.colorHex }));
}

/**
 * Gear Finder search. Inputs are already zod-validated (enums, bounded ints,
 * sanitised text) and every filter is passed to Prisma as a parameter.
 */
export async function searchProducts(query: CatalogQuery): Promise<CatalogResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);

  const variantFilter: Prisma.ProductVariantWhereInput = { active: true };
  if (query.lbMin !== undefined || query.lbMax !== undefined) {
    variantFilter.poundTest = { gte: query.lbMin, lte: query.lbMax };
  }
  if (query.color.length) {
    variantFilter.OR = query.color.map((c) => ({ color: { equals: c, mode: "insensitive" as const } }));
  }

  const q = query.q?.replace(/[\\%_]/g, "\\$&");
  const where: Prisma.ProductWhereInput = {
    active: true,
    variants: { some: variantFilter },
    ...(query.category && { category: query.category }),
    ...(query.type.length && { type: { in: query.type } }),
    ...(query.species.length && { species: { hasSome: query.species } }),
    ...(query.clarity.length && { waterClarity: { hasSome: query.clarity } }),
    ...(query.q && {
      // Escape LIKE wildcards so "%" or "_" are searched literally (Postgres' default escape char is "\").
      OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { tagline: { contains: q, mode: "insensitive" as const } },
        { description: { contains: q, mode: "insensitive" as const } },
      ],
    }),
  };

  const rows = await db().product.findMany({
    where,
    include: productInclude,
    orderBy: { createdAt: query.sort === "newest" ? "desc" : "asc" },
  });

  const matches = (v: ProductDTO["variants"][number]) =>
    (query.lbMin === undefined || (v.poundTest !== null && v.poundTest >= query.lbMin)) &&
    (query.lbMax === undefined || (v.poundTest !== null && v.poundTest <= query.lbMax)) &&
    (!query.color.length || query.color.some((c) => v.color?.toLowerCase() === c.toLowerCase()));

  let products = rows
    .map(toDTO)
    .filter((p) => p.variants.length)
    .map((p) => {
      // Preselect the variant the shopper filtered for (e.g. 30 lb, or "Clear").
      const hit = p.variants.find((v) => matches(v) && v.inStock) ?? p.variants.find(matches);
      return hit ? { ...p, matchVariantId: hit.id } : p;
    });
  // Price sorts use the cheapest variant; catalog sizes here are small enough
  // to sort in memory. Move to SQL (min-price column/view) if the catalog grows large.
  if (query.sort === "price-asc") products.sort((a, b) => a.minPriceCents - b.minPriceCents);
  if (query.sort === "price-desc") products.sort((a, b) => b.minPriceCents - a.minPriceCents);
  if (query.sort === "featured") products.sort((a, b) => Number(b.featured) - Number(a.featured));

  const total = products.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  products = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return { products, total, page, pageCount };
}
