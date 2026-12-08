// zod schemas shared by client forms and server handlers.
// The server ALWAYS re-validates — client validation is for UX only.
import { z } from "zod";
import {
  CATEGORIES,
  PRODUCT_TYPES,
  SPECIES,
  WATER_CLARITY,
} from "@/lib/catalog";

// ─────────── primitives ───────────

/**
 * A path on this site such as `/products/x-1.svg`. Rejects `//host/...`
 * (protocol-relative, i.e. another origin), `..` segments, schemes and
 * anything outside a conservative character set.
 */
export const isSameOriginPath = (s: string) => /^\/(?!\/)[\w\-./]+$/.test(s) && !s.includes("..");

/** cuid-style ids produced by Prisma @default(cuid()). */
export const idSchema = z
  .string()
  .min(20)
  .max(40)
  .regex(/^[a-z0-9]+$/i, "Invalid id");

export const slugSchema = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only");

/**
 * Free-text that will be rendered back to users. React escapes on output, but we
 * also strip control chars and angle brackets so stored data is inert anywhere
 * else it might be rendered (emails, CSV exports, admin tooling).
 */
export const safeText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>]/g, ""));

/** Accepts `?x=a&x=b` (array) or `?x=a,b` (string) and normalises to string[]. */
const multi = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : v.split(",")))
    .pipe(z.array(z.enum(values)).max(values.length));

// ─────────── storefront: gear finder ───────────

export const catalogQuerySchema = z.object({
  q: safeText(80).optional(),
  category: z.enum(CATEGORIES).optional(),
  type: multi(PRODUCT_TYPES),
  species: multi(SPECIES),
  clarity: multi(WATER_CLARITY),
  lbMin: z.coerce.number().int().min(1).max(200).optional(),
  lbMax: z.coerce.number().int().min(1).max(200).optional(),
  color: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : v.split(",")))
    .pipe(z.array(safeText(40)).max(12)),
  sort: z.enum(["featured", "price-asc", "price-desc", "newest"]).default("featured"),
  page: z.coerce.number().int().min(1).max(500).default(1),
});
export type CatalogQuery = z.infer<typeof catalogQuerySchema>;

// ─────────── cart & checkout ───────────

export const MAX_QTY_PER_LINE = 25;
export const MAX_CART_LINES = 50;

export const cartLineSchema = z.object({
  variantId: idSchema,
  quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
});

/**
 * Note: no price field. Anything price-like the browser sends is ignored;
 * the server looks prices up by variantId.
 */
export const cartSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(MAX_CART_LINES),
});
export type CartInput = z.infer<typeof cartSchema>;

// ─────────── auth ───────────

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

export const passwordSchema = z
  .string()
  .min(10, "At least 10 characters")
  .max(128)
  .regex(/[a-z]/i, "Include a letter")
  .regex(/[0-9]/, "Include a number");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const registerSchema = z.object({
  name: safeText(80).pipe(z.string().min(1, "Name is required")),
  email: emailSchema,
  password: passwordSchema,
});

// ─────────── admin inventory ───────────

export const variantInputSchema = z.object({
  id: idSchema.optional(),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{3,40}$/, "SKU: A–Z, 0–9 and dashes"),
  name: safeText(60).pipe(z.string().min(1)),
  priceCents: z.coerce.number().int().min(50).max(1_000_00),
  stock: z.coerce.number().int().min(0).max(100_000),
  poundTest: z.coerce.number().int().min(1).max(200).nullish(),
  lengthYds: z.coerce.number().int().min(1).max(5000).nullish(),
  weightOz: z.coerce.number().min(0.01).max(32).nullish(),
  color: safeText(40).nullish(),
  colorHex: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullish(),
  active: z.boolean().default(true),
});

export const productInputSchema = z
  .object({
    slug: slugSchema,
    name: safeText(100).pipe(z.string().min(2)),
    tagline: safeText(140).nullish(),
    description: safeText(4000).pipe(z.string().min(10)),
    category: z.enum(CATEGORIES),
    type: z.enum(PRODUCT_TYPES),
    species: z.array(z.enum(SPECIES)).min(1),
    waterClarity: z.array(z.enum(WATER_CLARITY)).min(1),
    images: z
      .array(
        z
          .string()
          .max(300)
          // Same-origin paths only: matches the CSP (img-src 'self') and the cart's
          // storage schema, and blocks javascript:/data:/external URLs.
          .refine(isSameOriginPath, "Use an image path on this site, e.g. /products/my-lure-1.svg"),
      )
      .min(1)
      .max(8),
    featured: z.boolean().default(false),
    active: z.boolean().default(true),
    variants: z.array(variantInputSchema).min(1).max(40),
  })
  .refine(
    (p) =>
      p.category === "LINE"
        ? ["BRAIDED", "FLUOROCARBON", "MONOFILAMENT"].includes(p.type)
        : !["BRAIDED", "FLUOROCARBON", "MONOFILAMENT"].includes(p.type),
    { message: "Product type does not match category", path: ["type"] },
  );
export type ProductInput = z.infer<typeof productInputSchema>;
