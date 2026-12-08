"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Truck } from "lucide-react";
import type { ProductDTO } from "@/lib/data/types";
import { defaultVariant } from "@/lib/variants";
import { formatCents } from "@/lib/money";
import { useCart } from "@/components/cart/cart-context";
import { VariantSelector } from "./variant-selector";
import { AddToCartButton } from "./add-to-cart-button";
import { QuantityStepper } from "./quantity-stepper";

/**
 * Variant selection + add to cart for the product page, plus a sticky
 * bottom bar on phones that appears once the main button scrolls away.
 */
export function PurchasePanel({ product }: { product: ProductDTO }) {
  const [variant, setVariant] = useState(() => defaultVariant(product.variants));
  const [qty, setQty] = useState(1);
  const [showSticky, setShowSticky] = useState(false);
  const buttonRowRef = useRef<HTMLDivElement>(null);
  const { freeShippingThresholdCents } = useCart();

  useEffect(() => {
    const el = buttonRowRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting), {
      rootMargin: "0px 0px -40px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-baseline gap-3">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.p
            key={variant.priceCents}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="text-3xl font-extrabold text-navy-900 tabular-nums"
          >
            {formatCents(variant.priceCents)}
          </motion.p>
        </AnimatePresence>
        <span className="text-sm text-slate-500">{variant.name}</span>
      </div>

      <VariantSelector variants={product.variants} selected={variant} onChange={setVariant} idPrefix="pdp" />

      <div ref={buttonRowRef} className="flex items-center gap-3">
        <QuantityStepper value={qty} onChange={setQty} />
        <AddToCartButton product={product} variant={variant} quantity={qty} className="min-h-12 flex-1" />
      </div>

      <div className="space-y-1 text-sm">
        {!variant.inStock ? (
          <p className="font-semibold text-red-600">This option is sold out — try another size or color.</p>
        ) : variant.lowStock ? (
          <p className="font-semibold text-blaze-600">Only a few left — order soon.</p>
        ) : (
          <p className="font-semibold text-green-700">In stock, ships in 1 business day.</p>
        )}
        <p className="flex items-center gap-2 text-slate-600">
          <Truck className="size-4" aria-hidden /> Free shipping on orders over {formatCents(freeShippingThresholdCents)}
        </p>
        <p className="text-xs text-slate-400">SKU {variant.sku}</p>
      </div>

      {/* Sticky mobile add-to-cart bar */}
      <AnimatePresence>
        {showSticky && (
          <motion.div
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            exit={{ y: "110%" }}
            transition={{ type: "spring", stiffness: 420, damping: 40 }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgb(7_15_28/0.25)] backdrop-blur md:hidden"
          >
            <div className="flex items-center gap-3">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-foam">
                <Image src={product.images[0]} alt="" fill unoptimized sizes="48px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-navy-900">{variant.name}</p>
                <p className="text-sm font-semibold text-navy-900 tabular-nums">
                  {formatCents(variant.priceCents * qty)}
                  {qty > 1 && <span className="font-normal text-slate-500"> · {qty}×</span>}
                </p>
              </div>
              <AddToCartButton product={product} variant={variant} quantity={qty} className="min-h-12 px-5" label="Add" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
