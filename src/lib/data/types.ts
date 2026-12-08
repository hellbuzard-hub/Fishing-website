// Serializable DTOs passed from server to client components.
// (No Prisma Decimal / Date objects — they don't cross the RSC boundary cleanly.)

export type VariantDTO = {
  id: string;
  sku: string;
  name: string;
  priceCents: number;
  inStock: boolean;
  lowStock: boolean;
  poundTest: number | null;
  lengthYds: number | null;
  weightOz: number | null;
  color: string | null;
  colorHex: string | null;
};

export type ProductDTO = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string;
  category: "LINE" | "BAIT";
  type: string;
  species: string[];
  waterClarity: string[];
  images: string[];
  featured: boolean;
  minPriceCents: number;
  maxPriceCents: number;
  variants: VariantDTO[];
  /** Set by Gear Finder searches: the variant that best matches the active filters. */
  matchVariantId?: string;
};

export type CatalogResult = {
  products: ProductDTO[];
  total: number;
  page: number;
  pageCount: number;
};
