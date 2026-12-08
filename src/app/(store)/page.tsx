import Link from "next/link";
import { ArrowRight, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { Hero } from "@/components/home/hero";
import { QuickFinder } from "@/components/home/quick-finder";
import { ProductGrid } from "@/components/product/product-grid";
import { getFeaturedProducts } from "@/lib/data/catalog";
import { env } from "@/lib/env";
import { formatCents } from "@/lib/money";

const CATEGORY_TILES = [
  { href: "/shop?type=BRAIDED", title: "Braided", copy: "Zero stretch, max sensitivity", img: "/products/bluewater-x9-braid-1.svg" },
  { href: "/shop?type=FLUOROCARBON", title: "Fluorocarbon", copy: "Invisible in clear water", img: "/products/ghostline-100-fluoro-1.svg" },
  { href: "/shop?type=SOFT_PLASTIC", title: "Soft Plastics", copy: "Worms, swimbaits & craws", img: "/products/shad-tail-swimbait-1.svg" },
  { href: "/shop?type=TOPWATER", title: "Topwater", copy: "Explosive surface strikes", img: "/products/walker-pencil-1.svg" },
];

export default async function HomePage() {
  const featured = await getFeaturedProducts(6);
  const freeShipping = formatCents(env("FREE_SHIPPING_THRESHOLD_CENTS")).replace(/\.00$/, "");

  return (
    <>
      <Hero freeShippingLabel={freeShipping} />
      <QuickFinder />

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6" aria-labelledby="cat-title">
        <h2 id="cat-title" className="text-2xl font-extrabold text-navy-900 sm:text-3xl">
          Shop by category
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {CATEGORY_TILES.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="group relative overflow-hidden rounded-2xl bg-navy-900 text-white shadow-card"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- decorative static SVG */}
              <img
                src={t.img}
                alt=""
                className="aspect-[4/3] w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-950/90 to-transparent p-4">
                <p className="text-lg font-extrabold">{t.title}</p>
                <p className="text-xs text-white/70 sm:text-sm">{t.copy}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6" aria-labelledby="featured-title">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-blaze-600 uppercase">Angler favorites</p>
            <h2 id="featured-title" className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
              Featured gear
            </h2>
          </div>
          <Link href="/shop" className="hidden items-center gap-1 font-semibold text-navy-700 hover:underline sm:flex">
            Shop all <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <div className="mt-6">
          <ProductGrid products={featured} />
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <ul className="grid gap-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200 sm:grid-cols-3">
          {[
            { icon: Truck, title: `Free shipping over ${freeShipping}`, copy: "Flat-rate shipping on everything else." },
            { icon: RotateCcw, title: "30-day returns", copy: "Unopened gear, no questions asked." },
            { icon: ShieldCheck, title: "Secure checkout", copy: "Payments processed by Stripe." },
          ].map(({ icon: Icon, title, copy }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="rounded-xl bg-chartreuse-400/30 p-2.5 text-navy-900">
                <Icon className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-bold text-navy-900">{title}</p>
                <p className="text-sm text-slate-500">{copy}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
