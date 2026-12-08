import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cartSchema,
  catalogQuerySchema,
  loginSchema,
  MAX_CART_LINES,
  passwordSchema,
  productInputSchema,
  registerSchema,
  safeText,
  variantInputSchema,
} from "@/lib/validation";

const ID = "clx0000000000000000000001";

test("safeText strips angle brackets and control characters, and trims", () => {
  assert.equal(safeText(50).parse("  <script>alert(1)</script>\u0007 "), "scriptalert(1)/script");
  assert.equal(safeText(5).safeParse("123456").success, false);
});

test("cartSchema accepts only variantId + quantity within limits", () => {
  assert.ok(cartSchema.safeParse({ items: [{ variantId: ID, quantity: 2 }] }).success);
  assert.equal(cartSchema.safeParse({ items: [] }).success, false);
  assert.equal(cartSchema.safeParse({ items: [{ variantId: ID, quantity: 0 }] }).success, false);
  assert.equal(cartSchema.safeParse({ items: [{ variantId: ID, quantity: 26 }] }).success, false);
  assert.equal(cartSchema.safeParse({ items: [{ variantId: ID, quantity: 1.5 }] }).success, false);
  assert.equal(cartSchema.safeParse({ items: [{ variantId: "'; drop table", quantity: 1 }] }).success, false);
  const many = Array.from({ length: MAX_CART_LINES + 1 }, () => ({ variantId: ID, quantity: 1 }));
  assert.equal(cartSchema.safeParse({ items: many }).success, false);
  // Price-like fields from the browser are dropped, never trusted.
  const parsed = cartSchema.parse({ items: [{ variantId: ID, quantity: 1, priceCents: 1 }] });
  assert.deepEqual(parsed.items[0], { variantId: ID, quantity: 1 });
});

test("catalogQuerySchema normalises multi-value filters and rejects unknown enums", () => {
  const q = catalogQuerySchema.parse({ species: "BASS,TROUT", clarity: ["CLEAR"], lbMin: "10" });
  assert.deepEqual(q.species, ["BASS", "TROUT"]);
  assert.deepEqual(q.clarity, ["CLEAR"]);
  assert.equal(q.lbMin, 10);
  assert.equal(q.sort, "featured");
  assert.equal(catalogQuerySchema.safeParse({ species: "SHARK" }).success, false);
  assert.equal(catalogQuerySchema.safeParse({ page: "0" }).success, false);
});

test("auth schemas: email is normalised, password policy enforced", () => {
  assert.equal(loginSchema.parse({ email: " Admin@Example.COM ", password: "x" }).email, "admin@example.com");
  assert.equal(passwordSchema.safeParse("short1").success, false);
  assert.equal(passwordSchema.safeParse("nonumbershere").success, false);
  assert.equal(passwordSchema.safeParse("1234567890").success, false);
  assert.ok(passwordSchema.safeParse("goodpassw0rd").success);
  assert.equal(registerSchema.safeParse({ name: "<>", email: "a@b.co", password: "goodpassw0rd" }).success, false);
});

test("register input cannot set a role", () => {
  const r = registerSchema.parse({ name: "A", email: "a@b.co", password: "goodpassw0rd", role: "ADMIN" });
  assert.equal("role" in r, false);
});

const variant = { sku: "abc-1", name: "20 lb", priceCents: "1999", stock: "5" };
const product = {
  slug: "test-braid",
  name: "Test Braid",
  description: "A braid used only in unit tests.",
  category: "LINE",
  type: "BRAIDED",
  species: ["BASS"],
  waterClarity: ["CLEAR"],
  images: ["/products/test-1.svg"],
  variants: [variant],
};

test("variantInputSchema coerces numbers and upper-cases SKUs", () => {
  const v = variantInputSchema.parse(variant);
  assert.equal(v.sku, "ABC-1");
  assert.equal(v.priceCents, 1999);
  assert.equal(v.active, true);
  assert.equal(variantInputSchema.safeParse({ ...variant, priceCents: "0" }).success, false);
  assert.equal(variantInputSchema.safeParse({ ...variant, stock: "-1" }).success, false);
  assert.equal(variantInputSchema.safeParse({ ...variant, colorHex: "red" }).success, false);
  assert.equal(variantInputSchema.safeParse({ ...variant, sku: "bad sku!" }).success, false);
});

test("productInputSchema: valid product, category/type mismatch, image path rules", () => {
  assert.ok(productInputSchema.safeParse(product).success);
  assert.equal(productInputSchema.safeParse({ ...product, type: "CRANKBAIT" }).success, false);
  assert.equal(productInputSchema.safeParse({ ...product, slug: "Bad Slug" }).success, false);
  for (const bad of ["https://evil.example/x.png", "javascript:alert(1)", "/products/../../etc/passwd", "data:image/png;base64,AA", "//evil.example/x.png"]) {
    assert.equal(productInputSchema.safeParse({ ...product, images: [bad] }).success, false, bad);
  }
  assert.equal(productInputSchema.safeParse({ ...product, variants: [] }).success, false);
});
