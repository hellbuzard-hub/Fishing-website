"use client";

import { z } from "zod";
import { idSchema, isSameOriginPath, MAX_CART_LINES, MAX_QTY_PER_LINE } from "@/lib/validation";

/**
 * Guest cart persisted in localStorage, exposed as an external store for
 * React's useSyncExternalStore (SSR-safe, and syncs across tabs).
 *
 * price/name/image are DISPLAY snapshots only. Checkout sends just
 * { variantId, quantity } and the server re-prices everything from the DB.
 */
const STORAGE_KEY = "castline.cart.v1";

const storedLineSchema = z.object({
  variantId: idSchema,
  quantity: z.number().int().min(1).max(MAX_QTY_PER_LINE),
  slug: z.string().max(80),
  productName: z.string().max(120),
  variantName: z.string().max(80),
  image: z.string().max(300).refine(isSameOriginPath), // same-origin paths only
  priceCents: z.number().int().nonnegative(),
});
const storedCartSchema = z.array(storedLineSchema).max(MAX_CART_LINES);

export type CartLine = z.infer<typeof storedLineSchema>;

export type CartAction =
  | { type: "add"; line: CartLine }
  | { type: "setQty"; variantId: string; quantity: number }
  | { type: "remove"; variantId: string }
  | { type: "clear" }
  | { type: "sync"; priced: ServerLine[] };

/** Shape returned by /api/cart/validate (subset). */
export type ServerLine = {
  variantId: string;
  slug: string;
  productName: string;
  variantName: string;
  image: string;
  unitPriceCents: number;
  quantity: number;
};

const clampQty = (n: number) => Math.max(1, Math.min(MAX_QTY_PER_LINE, Math.floor(n)));

export function cartReducer(state: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      const existing = state.find((l) => l.variantId === action.line.variantId);
      if (existing) {
        return state.map((l) =>
          l.variantId === action.line.variantId
            ? { ...action.line, quantity: clampQty(l.quantity + action.line.quantity) }
            : l,
        );
      }
      if (state.length >= MAX_CART_LINES) return state;
      return [...state, { ...action.line, quantity: clampQty(action.line.quantity) }];
    }
    case "setQty":
      return state.map((l) =>
        l.variantId === action.variantId ? { ...l, quantity: clampQty(action.quantity) } : l,
      );
    case "remove":
      return state.filter((l) => l.variantId !== action.variantId);
    case "clear":
      return [];
    case "sync": {
      // Replace display snapshots with server truth; drop lines the server
      // no longer sells. Keep the shopper's line order.
      const byId = new Map(action.priced.map((l) => [l.variantId, l]));
      return state.flatMap((l) => {
        const s = byId.get(l.variantId);
        if (!s) return [];
        return [
          {
            ...l,
            slug: s.slug,
            productName: s.productName,
            variantName: s.variantName,
            image: isSameOriginPath(s.image) ? s.image : l.image,
            priceCents: s.unitPriceCents,
            quantity: clampQty(s.quantity),
          },
        ];
      });
    }
  }
}

// ── external store ──

export const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; lines: CartLine[] } = { raw: null, lines: EMPTY };
let memoryFallback: CartLine[] | null = null; // used if localStorage is unavailable

function parse(raw: string | null): CartLine[] {
  if (!raw) return EMPTY;
  try {
    const parsed = storedCartSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return parsed.data;
  } catch {
    /* fall through */
  }
  // Malformed / tampered / old-format data is discarded.
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
  return EMPTY;
}

export function getSnapshot(): CartLine[] {
  if (memoryFallback) return memoryFallback;
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return EMPTY;
  }
  if (raw !== cache.raw) cache = { raw, lines: parse(raw) };
  return cache.lines;
}

export const getServerSnapshot = () => EMPTY;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function dispatch(action: CartAction) {
  const next = cartReducer(getSnapshot(), action);
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(STORAGE_KEY, raw);
    cache = { raw, lines: next };
  } catch {
    memoryFallback = next; // private mode / quota exceeded: keep the cart in memory
  }
  listeners.forEach((l) => l());
}
