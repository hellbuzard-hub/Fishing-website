"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Lock, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "./cart-context";
import { dispatch, getSnapshot, type ServerLine } from "./cart-store";
import { formatCents } from "@/lib/money";
import { MAX_QTY_PER_LINE } from "@/lib/validation";

export function CartDrawer() {
  const { lines, isOpen, close, subtotalCents, count, setQuantity, remove, freeShippingThresholdCents } =
    useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notices, setNotices] = useState<string[]>([]);

  type PricedCart = {
    lines: ServerLine[];
    issues: { variantId: string; kind: "unavailable" | "quantity_reduced"; available?: number }[];
  };

  /** Apply a server-priced cart and explain any differences to the shopper. */
  const applyServerCart = useCallback((priced: PricedCart) => {
    const before = new Map(getSnapshot().map((l) => [l.variantId, l]));
    const msgs: string[] = [];
    for (const issue of priced.issues) {
      const name = before.get(issue.variantId)?.productName ?? "An item";
      msgs.push(
        issue.kind === "unavailable"
          ? `${name} is no longer available and was removed.`
          : `${name}: only ${issue.available} left, so we updated the quantity.`,
      );
    }
    for (const s of priced.lines) {
      const old = before.get(s.variantId);
      if (old && old.priceCents !== s.unitPriceCents) {
        msgs.push(`${s.productName} is now ${formatCents(s.unitPriceCents)} (was ${formatCents(old.priceCents)}).`);
      }
    }
    dispatch({ type: "sync", priced: priced.lines });
    setNotices(msgs);
  }, []);

  // Re-price against the server each time the bag opens.
  useEffect(() => {
    if (!isOpen || getSnapshot().length === 0) return;
    const ctrl = new AbortController();
    fetch("/api/cart/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: getSnapshot().map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
      }),
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((priced: PricedCart | null) => priced && applyServerCart(priced))
      .catch(() => {
        /* offline / aborted: keep showing the local snapshot */
      });
    return () => ctrl.abort();
  }, [isOpen, applyServerCart]);

  const remaining = Math.max(0, freeShippingThresholdCents - subtotalCents);
  const progress = freeShippingThresholdCents
    ? Math.min(1, subtotalCents / freeShippingThresholdCents)
    : 1;

  // Esc to close, lock page scroll, move focus into the dialog.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, close]);

  async function checkout() {
    setCheckingOut(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only ids and quantities — the server sets the prices.
        body: JSON.stringify({
          items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string; cart?: PricedCart };
      if (res.status === 409 && data.cart) {
        applyServerCart(data.cart);
        setError("Your bag was updated — please review it and try again.");
        setCheckingOut(false);
        return;
      }
      if (!res.ok || !data.url) throw new Error(data.error ?? "Checkout is unavailable right now.");
      window.location.assign(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed.");
      setCheckingOut(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            aria-hidden
          />
          <motion.aside
            key="panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping bag"
            tabIndex={-1}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl outline-none"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
                <ShoppingBag className="size-5" aria-hidden /> Your bag
                <span className="text-sm font-medium text-slate-500">({count})</span>
              </h2>
              <button
                onClick={close}
                className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-navy-900"
                aria-label="Close bag"
              >
                <X className="size-5" />
              </button>
            </header>

            {/* Free-shipping progress */}
            <div className="border-b border-slate-200 bg-foam px-5 py-4">
              <p className="flex items-center gap-2 text-sm font-medium text-navy-900">
                <Truck className="size-4 text-blaze-500" aria-hidden />
                {remaining > 0 ? (
                  <>
                    You&apos;re <strong className="text-blaze-600">{formatCents(remaining)}</strong> away from
                    free shipping
                  </>
                ) : (
                  <>You&apos;ve unlocked <strong className="text-green-700">free shipping!</strong></>
                )}
              </p>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress * 100)}
                aria-label="Progress to free shipping"
              >
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-blaze-500 to-chartreuse-400"
                  initial={false}
                  animate={{ width: `${progress * 100}%` }}
                  transition={{ type: "spring", stiffness: 120, damping: 20 }}
                />
              </div>
            </div>

            {notices.length > 0 && (
              <ul role="status" className="space-y-1 border-b border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">
                {notices.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <div className="rounded-full bg-foam p-5">
                  <ShoppingBag className="size-8 text-navy-600" aria-hidden />
                </div>
                <p className="text-lg font-semibold text-navy-900">Your bag is empty</p>
                <p className="text-sm text-slate-500">Find the right line and bait for your next trip.</p>
                <Link href="/shop" onClick={close} className="btn-cta">
                  Open the Gear Finder
                </Link>
              </div>
            ) : (
              <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5">
                <AnimatePresence initial={false}>
                  {lines.map((line) => (
                    <motion.li
                      key={line.variantId}
                      layout
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }}
                      className="overflow-hidden"
                    >
                      <div className="flex gap-4 py-4">
                        <Link
                          href={`/products/${line.slug}`}
                          onClick={close}
                          className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-foam"
                        >
                          <Image src={line.image} alt="" fill sizes="80px" unoptimized className="object-cover" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/products/${line.slug}`}
                                onClick={close}
                                className="line-clamp-1 font-semibold text-navy-900 hover:underline"
                              >
                                {line.productName}
                              </Link>
                              <p className="text-sm text-slate-500">{line.variantName}</p>
                            </div>
                            <p className="shrink-0 font-semibold text-navy-900">
                              {formatCents(line.priceCents * line.quantity)}
                            </p>
                          </div>
                          <div className="mt-auto flex items-center justify-between pt-2">
                            <div className="flex items-center rounded-full border border-slate-200">
                              <button
                                className="grid size-9 place-items-center rounded-full text-navy-900 transition hover:bg-slate-100 disabled:opacity-30"
                                onClick={() => setQuantity(line.variantId, line.quantity - 1)}
                                disabled={line.quantity <= 1}
                                aria-label={`Decrease quantity of ${line.productName}`}
                              >
                                <Minus className="size-4" />
                              </button>
                              <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
                                {line.quantity}
                              </span>
                              <button
                                className="grid size-9 place-items-center rounded-full text-navy-900 transition hover:bg-slate-100 disabled:opacity-30"
                                onClick={() => setQuantity(line.variantId, line.quantity + 1)}
                                disabled={line.quantity >= MAX_QTY_PER_LINE}
                                aria-label={`Increase quantity of ${line.productName}`}
                              >
                                <Plus className="size-4" />
                              </button>
                            </div>
                            <button
                              onClick={() => remove(line.variantId)}
                              className="flex items-center gap-1 rounded-full px-2 py-1 text-sm text-slate-500 transition hover:text-red-600"
                              aria-label={`Remove ${line.productName}`}
                            >
                              <Trash2 className="size-4" /> Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}

            {lines.length > 0 && (
              <footer className="border-t border-slate-200 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <div className="flex items-center justify-between text-base">
                  <span className="text-slate-600">Subtotal</span>
                  <span className="font-bold text-navy-900">{formatCents(subtotalCents)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Shipping and taxes are calculated at checkout. Prices are confirmed on the server.
                </p>
                {error && (
                  <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                  </p>
                )}
                <button onClick={checkout} disabled={checkingOut} className="btn-cta mt-4 w-full py-4 text-base">
                  <Lock className="size-4" aria-hidden />
                  {checkingOut ? "Redirecting to secure checkout…" : "Secure checkout"}
                </button>
                <button onClick={close} className="mt-2 w-full py-2 text-sm font-medium text-navy-700 hover:underline">
                  Keep shopping
                </button>
              </footer>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
