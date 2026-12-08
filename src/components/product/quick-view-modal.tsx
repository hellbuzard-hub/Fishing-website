"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import type { ProductDTO } from "@/lib/data/types";
import { defaultVariant } from "@/lib/variants";
import { formatCents } from "@/lib/money";
import { label } from "@/lib/catalog";
import { VariantSelector } from "./variant-selector";
import { AddToCartButton } from "./add-to-cart-button";
import { QuantityStepper } from "./quantity-stepper";
import { useHydrated } from "@/lib/use-hydrated";

export function QuickViewModal({
  product,
  open,
  onClose,
  initialVariantId,
}: {
  product: ProductDTO;
  open: boolean;
  onClose: () => void;
  initialVariantId?: string;
}) {
  const [variant, setVariant] = useState(
    () => product.variants.find((v) => v.id === initialVariantId) ?? defaultVariant(product.variants),
  );
  const [qty, setQty] = useState(1);
  const [imageIdx, setImageIdx] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const mounted = useHydrated(); // portals need document.body

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      opener?.focus(); // return focus to the button that opened the dialog
    };
  }, [open, onClose]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`qv-title-${product.id}`}
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            className="relative grid max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl outline-none sm:grid-cols-2 sm:rounded-3xl"
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 34 }}
          >
            <button
              onClick={onClose}
              className="absolute top-3 right-3 z-10 rounded-full bg-white/90 p-2 text-slate-600 shadow hover:text-navy-900"
              aria-label="Close quick view"
            >
              <X className="size-5" />
            </button>

            <div className="bg-foam p-4">
              <div className="relative aspect-square overflow-hidden rounded-2xl">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={imageIdx}
                    className="absolute inset-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Image
                      src={product.images[imageIdx]}
                      alt={product.name}
                      fill
                      unoptimized
                      sizes="(min-width: 640px) 384px, 100vw"
                      className="object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
              {product.images.length > 1 && (
                <div className="mt-3 flex gap-2">
                  {product.images.map((src, i) => (
                    <button
                      key={src}
                      onClick={() => setImageIdx(i)}
                      className={`relative size-16 overflow-hidden rounded-lg ring-2 transition ${
                        i === imageIdx ? "ring-blaze-500" : "ring-transparent hover:ring-slate-300"
                      }`}
                      aria-label={`Show image ${i + 1}`}
                    >
                      <Image src={src} alt="" fill unoptimized sizes="64px" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-5 p-6">
              <div>
                <p className="text-xs font-semibold tracking-wider text-blaze-600 uppercase">{label(product.type)}</p>
                <h2 id={`qv-title-${product.id}`} className="mt-1 text-2xl font-extrabold text-navy-900">
                  {product.name}
                </h2>
                <p className="mt-2 text-2xl font-bold text-navy-900 tabular-nums">{formatCents(variant.priceCents)}</p>
                {product.tagline && <p className="mt-2 text-slate-600">{product.tagline}</p>}
              </div>

              <VariantSelector
                variants={product.variants}
                selected={variant}
                onChange={setVariant}
                idPrefix={`qv-${product.id}`}
              />

              <div className="flex items-center gap-3">
                <QuantityStepper value={qty} onChange={setQty} />
                <AddToCartButton product={product} variant={variant} quantity={qty} className="flex-1" />
              </div>
              {variant.lowStock && <p className="text-sm font-medium text-blaze-600">Only a few left in stock</p>}

              <Link
                href={`/products/${product.slug}`}
                onClick={onClose}
                className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:underline"
              >
                View full details <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
