import { test } from "node:test";
import assert from "node:assert/strict";
import { axisValues, defaultVariant, formatOz, isValueAvailable, selectVariant, variantAxes } from "@/lib/variants";
import type { VariantDTO } from "@/lib/data/types";

const v = (id: string, poundTest: number, color: string, inStock = true): VariantDTO => ({
  id,
  sku: id,
  name: `${poundTest} lb ${color}`,
  priceCents: 1000 + poundTest,
  inStock,
  lowStock: false,
  poundTest,
  lengthYds: 150,
  weightOz: null,
  color,
  colorHex: color === "Green" ? "#00ff00" : "#0000ff",
});

const vs = [v("a", 10, "Green"), v("b", 20, "Green", false), v("c", 10, "Blue"), v("d", 20, "Blue")];

test("variantAxes lists only axes that differ", () => {
  assert.deepEqual(variantAxes(vs).sort(), ["color", "poundTest"]);
});

test("axisValues sorts numbers and keeps color hex", () => {
  assert.deepEqual(axisValues(vs, "poundTest").map((x) => x.value), [10, 20]);
  assert.equal(axisValues(vs, "color").find((x) => x.value === "Green")?.hex, "#00ff00");
});

test("selectVariant keeps other selections, falls back to in-stock", () => {
  assert.equal(selectVariant(vs, vs[0], "color", "Blue").id, "c");
  // 20 lb Green is out of stock but still the exact match for keeping Green.
  assert.equal(selectVariant(vs, vs[0], "poundTest", 20).id, "b");
  assert.equal(selectVariant(vs, vs[0], "poundTest", 99).id, "a");
});

test("isValueAvailable reports stock for the exact combination", () => {
  assert.deepEqual(isValueAvailable(vs, vs[0], "poundTest", 20), { exists: true, inStock: false });
  assert.deepEqual(isValueAvailable(vs, vs[2], "poundTest", 20), { exists: true, inStock: true });
});

test("defaultVariant prefers in-stock", () => {
  assert.equal(defaultVariant([vs[1], vs[3]]).id, "d");
  assert.equal(defaultVariant([vs[1]]).id, "b");
});

test("formatOz renders common fractions", () => {
  assert.match(formatOz(0.375), /3\/8/);
});
