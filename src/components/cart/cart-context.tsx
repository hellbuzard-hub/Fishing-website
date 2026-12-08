"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { dispatch, getServerSnapshot, getSnapshot, subscribe, type CartLine } from "./cart-store";
import { useHydrated } from "@/lib/use-hydrated";

export type { CartLine };

type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotalCents: number;
  freeShippingThresholdCents: number;
  isOpen: boolean;
  hydrated: boolean;
  open: () => void;
  close: () => void;
  add: (line: CartLine, opts?: { openDrawer?: boolean }) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  children,
  freeShippingThresholdCents,
}: {
  children: ReactNode;
  freeShippingThresholdCents: number;
}) {
  const lines = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useHydrated();
  const [isOpen, setOpen] = useState(false);

  const add = useCallback((line: CartLine, opts?: { openDrawer?: boolean }) => {
    dispatch({ type: "add", line });
    if (opts?.openDrawer !== false) setOpen(true);
  }, []);
  const open = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotalCents: lines.reduce((n, l) => n + l.priceCents * l.quantity, 0),
      freeShippingThresholdCents,
      isOpen,
      hydrated,
      open,
      close,
      add,
      setQuantity: (variantId, quantity) => dispatch({ type: "setQty", variantId, quantity }),
      remove: (variantId) => dispatch({ type: "remove", variantId }),
      clear: () => dispatch({ type: "clear" }),
    }),
    [lines, freeShippingThresholdCents, isOpen, hydrated, open, close, add],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
