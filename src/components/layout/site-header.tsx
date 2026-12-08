"use client";

import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/components/cart/cart-context";
import { Logo } from "./logo";

const NAV = [
  { href: "/shop?category=LINE", label: "Line" },
  { href: "/shop?category=BAIT", label: "Baits" },
  { href: "/shop", label: "Gear Finder" },
];

export function SiteHeader() {
  const { count, open, hydrated } = useCart();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-900/95 text-white backdrop-blur supports-[backdrop-filter]:bg-navy-900/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Logo dark />

        <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-full px-3 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        {/* Plain GET form: works without JS; the shop page validates `q` with zod. */}
        <form action="/shop" method="get" role="search" className="ml-auto hidden max-w-xs flex-1 sm:block">
          <label className="relative block">
            <span className="sr-only">Search gear</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-white/50" />
            <input
              name="q"
              type="search"
              maxLength={80}
              placeholder="Search line, lures, rigs…"
              className="w-full rounded-full border border-white/15 bg-white/10 py-2 pr-4 pl-9 text-sm text-white placeholder:text-white/50 focus:border-chartreuse-400 focus:bg-white/15 focus:outline-none"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1 sm:ml-2">
          <Link
            href="/account"
            className="hidden rounded-full p-2.5 text-white/80 transition hover:bg-white/10 hover:text-white md:block"
            aria-label="Account"
          >
            <User className="size-5" />
          </Link>
          <button
            onClick={open}
            className="relative rounded-full p-2.5 text-white/90 transition hover:bg-white/10 hover:text-white"
            aria-label={`Open bag, ${count} item${count === 1 ? "" : "s"}`}
          >
            <ShoppingBag className="size-5" />
            <AnimatePresence>
              {hydrated && count > 0 && (
                <motion.span
                  key={count}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-chartreuse-400 px-1 text-[11px] leading-5 font-bold text-navy-950"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>
    </header>
  );
}
