"use client";

import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Compass } from "lucide-react";

export function Hero({ freeShippingLabel }: { freeShippingLabel: string }) {
  const reduce = useReducedMotion();
  const rise = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 18 },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <section className="bg-topo-dark relative overflow-hidden text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-14 pb-20 sm:px-6 md:grid-cols-2 md:pt-20 md:pb-28">
        <div>
          <motion.p
            {...rise(0)}
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.15em] text-chartreuse-400 uppercase"
          >
            Line · Lures · Rigs
          </motion.p>
          <motion.h1 {...rise(0.08)} className="mt-5 text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
            The right line.
            <br />
            The right lure. <span className="text-blaze-500">Every cast.</span>
          </motion.h1>
          <motion.p {...rise(0.16)} className="mt-5 max-w-lg text-lg text-white/75">
            Tell us what you&apos;re chasing and how the water looks — our Gear Finder matches line, pound test and
            bait to the conditions.
          </motion.p>
          <motion.div {...rise(0.24)} className="mt-8 flex flex-wrap gap-3">
            <Link href="/shop" className="btn-cta px-7 py-4 text-base">
              <Compass className="size-5" aria-hidden /> Open Gear Finder
            </Link>
            <Link href="/shop?category=LINE" className="btn-lime px-7 py-4 text-base">
              Shop line <ArrowRight className="size-5" aria-hidden />
            </Link>
          </motion.div>
          <motion.dl {...rise(0.32)} className="mt-10 grid max-w-md grid-cols-3 gap-4 text-center">
            {[
              ["Free", `shipping ${freeShippingLabel}+`],
              ["30-day", "easy returns"],
              ["Pro", "tested gear"],
            ].map(([a, b]) => (
              <div key={b} className="rounded-2xl bg-white/5 px-2 py-3 ring-1 ring-white/10">
                <dt className="text-lg font-extrabold text-white">{a}</dt>
                <dd className="text-xs text-white/60">{b}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <div className="relative mx-auto hidden aspect-square w-full max-w-md md:block">
          <motion.div
            className="absolute inset-0 rounded-full bg-blaze-500/20 blur-3xl"
            animate={reduce ? undefined : { scale: [1, 1.06, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            initial={{ opacity: 0, rotate: -20, scale: 0.9 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-0 left-0 w-3/4 overflow-hidden rounded-3xl shadow-2xl ring-8 ring-white/5"
          >
            <Image
              src="/products/deadlock-8-braid-1.svg"
              alt="DeadLock 8 braided line spool"
              width={600}
              height={600}
              unoptimized
              priority
            />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 40, y: 40 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ delay: 0.25, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 bottom-0 w-3/5 overflow-hidden rounded-3xl shadow-2xl ring-8 ring-white/5"
          >
            <motion.div
              animate={reduce ? undefined : { y: [0, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            >
              <Image
                src="/products/riprap-squarebill-1.svg"
                alt="RipRap squarebill crankbait"
                width={600}
                height={600}
                unoptimized
                priority
              />
            </motion.div>
          </motion.div>
        </div>
      </div>
      {/* wave divider */}
      <svg className="absolute bottom-0 left-0 w-full text-foam" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden>
        <path fill="currentColor" d="M0 40c120-20 240-20 360 0s240 20 360 0 240-20 360 0 240 20 360 0v20H0z" />
      </svg>
    </section>
  );
}
