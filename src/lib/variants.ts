// Variant option logic shared by the product card, quick view and product page.
import type { VariantDTO } from "@/lib/data/types";

export type Axis = "poundTest" | "lengthYds" | "weightOz" | "color";

const AXIS_ORDER: Axis[] = ["color", "poundTest", "weightOz", "lengthYds"];

export const AXIS_LABEL: Record<Axis, string> = {
  color: "Color",
  poundTest: "Pound test",
  weightOz: "Weight",
  lengthYds: "Length",
};

/** Formats 0.375 → "3/8 oz", 1 → "1 oz", 0.03 → "1/32 oz". */
export function formatOz(oz: number): string {
  const whole = Math.floor(oz);
  const frac = oz - whole;
  if (frac < 0.001) return `${whole} oz`;
  for (const d of [2, 4, 8, 16, 32]) {
    const n = Math.round(frac * d);
    if (Math.abs(n / d - frac) < 0.004) {
      return `${whole ? `${whole} ` : ""}${n}/${d} oz`;
    }
  }
  return `${oz} oz`;
}

export function formatAxisValue(axis: Axis, value: string | number): string {
  switch (axis) {
    case "poundTest":
      return `${value} lb`;
    case "lengthYds":
      return `${value} yd`;
    case "weightOz":
      return formatOz(Number(value));
    default:
      return String(value);
  }
}

/** Axes along which this product's variants actually differ. */
export function variantAxes(variants: VariantDTO[]): Axis[] {
  return AXIS_ORDER.filter((axis) => new Set(variants.map((v) => v[axis])).size > 1);
}

export function axisValues(variants: VariantDTO[], axis: Axis) {
  const seen = new Map<string | number, { value: string | number; hex: string | null }>();
  for (const v of variants) {
    const val = v[axis];
    if (val !== null && !seen.has(val)) seen.set(val, { value: val, hex: axis === "color" ? v.colorHex : null });
  }
  const values = [...seen.values()];
  if (axis !== "color") values.sort((a, b) => Number(a.value) - Number(b.value));
  return values;
}

/**
 * Pick the variant after the user changes one axis: keep the other selected
 * values where possible, otherwise take the closest match (prefer in stock).
 */
export function selectVariant(
  variants: VariantDTO[],
  current: VariantDTO,
  axis: Axis,
  value: string | number,
): VariantDTO {
  const candidates = variants.filter((v) => v[axis] === value);
  if (!candidates.length) return current;
  const otherAxes = variantAxes(variants).filter((a) => a !== axis);
  const score = (v: VariantDTO) =>
    otherAxes.reduce((s, a) => s + (v[a] === current[a] ? 2 : 0), 0) + (v.inStock ? 1 : 0);
  return candidates.reduce((best, v) => (score(v) > score(best) ? v : best));
}

/** Is there any variant with this value given the other current selections? */
export function isValueAvailable(
  variants: VariantDTO[],
  current: VariantDTO,
  axis: Axis,
  value: string | number,
): { exists: boolean; inStock: boolean } {
  const otherAxes = variantAxes(variants).filter((a) => a !== axis);
  const exact = variants.find((v) => v[axis] === value && otherAxes.every((a) => v[a] === current[a]));
  const any = variants.filter((v) => v[axis] === value);
  return { exists: !!exact, inStock: exact ? exact.inStock : any.some((v) => v.inStock) };
}

export function defaultVariant(variants: VariantDTO[]): VariantDTO {
  return variants.find((v) => v.inStock) ?? variants[0];
}
