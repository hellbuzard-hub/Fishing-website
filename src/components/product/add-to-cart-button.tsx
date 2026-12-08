"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/cart-context";
import type { ProductDTO, VariantDTO } from "@/lib/data/types";

type Props = {
  product: ProductDTO;
  variant: VariantDTO;
  quantity?: number;
  className?: string;
  label?: string;
  size?: "sm" | "lg";
  openDrawer?: boolean;
};

export function AddToCartButton({
  product,
  variant,
  quantity = 1,
  className = "",
  label = "Add to bag",
  size = "lg",
  openDrawer = true,
}: Props) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const disabled = !variant.inStock;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        add(
          {
            variantId: variant.id,
            quantity,
            slug: product.slug,
            productName: product.name,
            variantName: variant.name,
            image: product.images[0] ?? "/products/placeholder.svg",
            priceCents: variant.priceCents,
          },
          { openDrawer },
        );
        setAdded(true);
        setTimeout(() => setAdded(false), 1400);
      }}
      className={`btn-cta ${size === "sm" ? "px-4 py-2 text-sm" : "py-3.5"} ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {added ? (
          <motion.span
            key="added"
            className="flex items-center gap-2"
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
          >
            <Check className="size-4" aria-hidden /> Added
          </motion.span>
        ) : (
          <motion.span
            key="add"
            className="flex items-center gap-2"
            initial={{ y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
          >
            <ShoppingBag className="size-4" aria-hidden />
            {disabled ? "Sold out" : label}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
