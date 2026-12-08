"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Eye } from "lucide-react";
import type { ProductDTO } from "@/lib/data/types";
import { defaultVariant } from "@/lib/variants";
import { formatCents } from "@/lib/money";
import { label } from "@/lib/catalog";
import { VariantSelector } from "./variant-selector";
import { AddToCartButton } from "./add-to-cart-button";
import { QuickViewModal } from "./quick-view-modal";

export function ProductCard({ product, priority = false }: { product: ProductDTO; priority?: boolean }) {
  const [variant, setVariant] = useState(
    () => product.variants.find((v) => v.id === product.matchVariantId) ?? defaultVariant(product.variants),
  );
  const [quickView, setQuickView] = useState(false);
  const [primary, hover] = product.images;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.25 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-xl"
    >
      <Link href={`/products/${product.slug}`} className="relative block aspect-square overflow-hidden bg-foam">
        <Image
          src={primary}
          alt={product.name}
          fill
          unoptimized
          priority={priority}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className={`object-cover transition duration-500 group-hover:scale-[1.03] ${hover ? "group-hover:opacity-0" : ""}`}
        />
        {hover && (
          <Image
            src={hover}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover opacity-0 transition duration-500 group-hover:scale-[1.03] group-hover:opacity-100"
          />
        )}
        <span className="absolute top-3 left-3 rounded-full bg-navy-900/85 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white uppercase">
          {label(product.type)}
        </span>
        {variant.lowStock && (
          <span className="absolute top-3 right-3 rounded-full bg-chartreuse-400 px-2.5 py-1 text-[11px] font-bold text-navy-950">
            Low stock
          </span>
        )}
      </Link>

      {/* Quick view: shown on hover (desktop), always available via keyboard */}
      <button
        type="button"
        onClick={() => setQuickView(true)}
        className="absolute top-[calc(50%-4rem)] left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-navy-900 opacity-0 shadow-lg transition group-hover:opacity-100 focus-visible:opacity-100 md:flex"
        aria-label={`Quick view ${product.name}`}
      >
        <Eye className="size-4" aria-hidden /> Quick view
      </button>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <Link href={`/products/${product.slug}`} className="font-bold text-navy-900 hover:underline">
            {product.name}
          </Link>
          {product.tagline && <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">{product.tagline}</p>}
        </div>

        <VariantSelector
          variants={product.variants}
          selected={variant}
          onChange={setVariant}
          compact
          idPrefix={`card-${product.id}`}
        />

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p
                key={variant.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="text-lg font-extrabold text-navy-900 tabular-nums"
              >
                {formatCents(variant.priceCents)}
              </motion.p>
            </AnimatePresence>
            <p className="truncate text-xs text-slate-500">{variant.name}</p>
          </div>
          <AddToCartButton product={product} variant={variant} size="sm" label="Add" />
        </div>
      </div>

      {/* keyed so it opens on the variant currently chosen on the card */}
      <QuickViewModal
        key={variant.id}
        product={product}
        initialVariantId={variant.id}
        open={quickView}
        onClose={() => setQuickView(false)}
      />
    </motion.article>
  );
}
