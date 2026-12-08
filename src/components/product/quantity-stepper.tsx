"use client";

import { Minus, Plus } from "lucide-react";
import { MAX_QTY_PER_LINE } from "@/lib/validation";

export function QuantityStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex h-12 items-center rounded-full border border-slate-300 bg-white">
      <button
        type="button"
        className="grid size-12 place-items-center rounded-full text-navy-900 hover:bg-slate-100 disabled:opacity-30"
        onClick={() => onChange(Math.max(1, value - 1))}
        disabled={value <= 1}
        aria-label="Decrease quantity"
      >
        <Minus className="size-4" />
      </button>
      <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite" aria-label={`Quantity ${value}`}>
        {value}
      </span>
      <button
        type="button"
        className="grid size-12 place-items-center rounded-full text-navy-900 hover:bg-slate-100 disabled:opacity-30"
        onClick={() => onChange(Math.min(MAX_QTY_PER_LINE, value + 1))}
        disabled={value >= MAX_QTY_PER_LINE}
        aria-label="Increase quantity"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
