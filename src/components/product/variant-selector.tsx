"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import type { VariantDTO } from "@/lib/data/types";
import {
  AXIS_LABEL,
  axisValues,
  formatAxisValue,
  isValueAvailable,
  selectVariant,
  variantAxes,
  type Axis,
} from "@/lib/variants";

type Props = {
  variants: VariantDTO[];
  selected: VariantDTO;
  onChange: (v: VariantDTO) => void;
  /** compact = product cards: only the first axis, smaller chips */
  compact?: boolean;
  idPrefix: string;
};

export function VariantSelector({ variants, selected, onChange, compact, idPrefix }: Props) {
  const axes = variantAxes(variants);
  if (!axes.length) return null;
  const shown = compact ? axes.slice(0, 1) : axes;

  return (
    <div className={compact ? "space-y-1" : "space-y-5"}>
      {shown.map((axis) => (
        <AxisGroup
          key={axis}
          axis={axis}
          variants={variants}
          selected={selected}
          onChange={onChange}
          compact={compact}
          idPrefix={idPrefix}
        />
      ))}
    </div>
  );
}

function AxisGroup({
  axis,
  variants,
  selected,
  onChange,
  compact,
  idPrefix,
}: Omit<Props, "compact"> & { axis: Axis; compact?: boolean }) {
  const values = axisValues(variants, axis);
  const labelId = `${idPrefix}-${axis}`;
  const current = selected[axis];

  return (
    <div>
      {!compact && (
        <p id={labelId} className="mb-2 text-sm font-semibold text-navy-900">
          {AXIS_LABEL[axis]}:{" "}
          <span className="font-normal text-slate-600">
            {current !== null ? formatAxisValue(axis, current) : "—"}
          </span>
        </p>
      )}
      <div
        role="radiogroup"
        aria-labelledby={compact ? undefined : labelId}
        aria-label={compact ? AXIS_LABEL[axis] : undefined}
        className={`flex flex-wrap ${compact ? "gap-1.5" : "gap-2"}`}
      >
        {values.map(({ value, hex }) => {
          const isSelected = current === value;
          const { inStock } = isValueAvailable(variants, selected, axis, value);
          const text = formatAxisValue(axis, value);

          if (axis === "color" && hex) {
            return (
              <button
                key={String(value)}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`${text}${inStock ? "" : " (sold out)"}`}
                title={text}
                onClick={(e) => {
                  e.preventDefault();
                  onChange(selectVariant(variants, selected, axis, value));
                }}
                className={`relative grid place-items-center rounded-full ring-offset-2 transition ${
                  compact ? "size-6" : "size-9"
                } ${isSelected ? "ring-2 ring-navy-900" : "ring-1 ring-slate-300 hover:ring-navy-600"} ${
                  inStock ? "" : "opacity-40"
                }`}
                style={{ backgroundColor: hex }}
              >
                {isSelected && (
                  <Check
                    className={`${compact ? "size-3" : "size-4"} drop-shadow`}
                    style={{ color: isLight(hex) ? "#0b1a2e" : "#fff" }}
                    aria-hidden
                  />
                )}
                {!inStock && <span className="absolute h-px w-full rotate-45 bg-slate-700" aria-hidden />}
              </button>
            );
          }

          return (
            <button
              key={String(value)}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={(e) => {
                e.preventDefault();
                onChange(selectVariant(variants, selected, axis, value));
              }}
              className={`relative isolate rounded-full border font-semibold transition ${
                compact ? "px-2.5 py-1 text-xs" : "min-h-11 px-4 py-2 text-sm"
              } ${
                isSelected
                  ? `border-navy-900 text-white ${compact ? "bg-navy-900" : "bg-transparent"}`
                  : "border-slate-300 bg-white text-navy-900 hover:border-navy-600"
              } ${inStock ? "" : "text-slate-400 line-through decoration-slate-400"}`}
            >
              {isSelected && !compact && (
                <motion.span
                  layoutId={`${labelId}-pill`}
                  className="absolute inset-0 -z-10 rounded-full bg-navy-900"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
              {text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}
