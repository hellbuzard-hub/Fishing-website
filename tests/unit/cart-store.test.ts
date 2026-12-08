import { test } from "node:test";
import assert from "node:assert/strict";
import { cartReducer, type CartLine } from "@/components/cart/cart-store";
import { MAX_CART_LINES, MAX_QTY_PER_LINE } from "@/lib/validation";

const line = (n: number, quantity = 1): CartLine => ({
  variantId: `clx${String(n).padStart(22, "0")}`,
  quantity,
  slug: "x",
  productName: "Product",
  variantName: "Variant",
  image: "/products/x-1.svg",
  priceCents: 1000,
});

test("add merges lines and clamps quantity", () => {
  let s = cartReducer([], { type: "add", line: line(1, 2) });
  s = cartReducer(s, { type: "add", line: line(1, 30) });
  assert.equal(s.length, 1);
  assert.equal(s[0].quantity, MAX_QTY_PER_LINE);
});

test("add refuses more than MAX_CART_LINES distinct lines", () => {
  let s: CartLine[] = [];
  for (let i = 0; i < MAX_CART_LINES + 5; i++) s = cartReducer(s, { type: "add", line: line(i) });
  assert.equal(s.length, MAX_CART_LINES);
});

test("setQty clamps to 1..MAX", () => {
  const s = [line(1, 3)];
  assert.equal(cartReducer(s, { type: "setQty", variantId: s[0].variantId, quantity: 0 })[0].quantity, 1);
  assert.equal(cartReducer(s, { type: "setQty", variantId: s[0].variantId, quantity: 999 })[0].quantity, MAX_QTY_PER_LINE);
});

test("sync replaces display data with server prices and drops unsold lines", () => {
  const s = [line(1), line(2)];
  const out = cartReducer(s, {
    type: "sync",
    priced: [
      { variantId: s[1].variantId, slug: "y", productName: "New", variantName: "V", image: "javascript:alert(1)", unitPriceCents: 1234, quantity: 3 },
    ],
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].priceCents, 1234);
  assert.equal(out[0].quantity, 3);
  assert.equal(out[0].image, "/products/x-1.svg", "non-path image from server is ignored");
});

test("remove and clear", () => {
  const s = [line(1), line(2)];
  assert.equal(cartReducer(s, { type: "remove", variantId: s[0].variantId }).length, 1);
  assert.deepEqual(cartReducer(s, { type: "clear" }), []);
});

test("sync ignores protocol-relative image URLs from the server", () => {
  const s = [line(1)];
  const out = cartReducer(s, {
    type: "sync",
    priced: [{ variantId: s[0].variantId, slug: "x", productName: "P", variantName: "V", image: "//evil.example/x.png", unitPriceCents: 1, quantity: 1 }],
  });
  assert.equal(out[0].image, "/products/x-1.svg");
});
