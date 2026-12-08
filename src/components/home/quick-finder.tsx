"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { SPECIES, WATER_CLARITY, label, type SpeciesKey, type WaterClarityKey } from "@/lib/catalog";

const SPECIES_HINT: Record<SpeciesKey, string> = {
  BASS: "Largemouth & smallmouth",
  TROUT: "Rivers, streams & lakes",
  WALLEYE: "Jigging, trolling, rigging",
  SALTWATER: "Inshore & nearshore",
};
const CLARITY_HINT: Record<WaterClarityKey, string> = {
  CLEAR: "See bottom at 6 ft+",
  STAINED: "Tea-colored, 2–6 ft",
  MUDDY: "Under 2 ft visibility",
};
const CLARITY_SWATCH: Record<WaterClarityKey, string> = {
  CLEAR: "from-sky-200 to-cyan-100",
  STAINED: "from-lime-700/70 to-amber-600/40",
  MUDDY: "from-amber-900/80 to-stone-600/60",
};

/** Two-tap finder on the home page → deep-links into the full Gear Finder. */
export function QuickFinder() {
  const [species, setSpecies] = useState<SpeciesKey | null>(null);
  const [clarity, setClarity] = useState<WaterClarityKey | null>(null);

  const href = `/shop?${new URLSearchParams({
    ...(species && { species }),
    ...(clarity && { clarity }),
  })}`;

  return (
    <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:px-6" aria-labelledby="qf-title">
      <div className="bg-topo rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200 sm:p-8">
        <h2 id="qf-title" className="text-2xl font-extrabold text-navy-900">
          What are you fishing for?
        </h2>
        <p className="mt-1 text-slate-600">Two taps and we&apos;ll show you gear that fits.</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <fieldset>
            <legend className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">1 · Species</legend>
            <div className="grid grid-cols-2 gap-2">
              {SPECIES.map((s) => (
                <Option
                  key={s}
                  active={species === s}
                  onClick={() => setSpecies(species === s ? null : s)}
                  title={label(s)}
                  hint={SPECIES_HINT[s]}
                />
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">2 · Water clarity</legend>
            <div className="grid grid-cols-3 gap-2">
              {WATER_CLARITY.map((c) => (
                <Option
                  key={c}
                  active={clarity === c}
                  onClick={() => setClarity(clarity === c ? null : c)}
                  title={label(c)}
                  hint={CLARITY_HINT[c]}
                  swatch={CLARITY_SWATCH[c]}
                />
              ))}
            </div>
          </fieldset>

          <Link href={href} className="btn-cta min-h-14 px-8 text-base">
            Find my gear <ArrowRight className="size-5" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function Option({
  active,
  onClick,
  title,
  hint,
  swatch,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  hint: string;
  swatch?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative flex min-h-16 flex-col items-start justify-center rounded-2xl border-2 px-3 py-2 text-left transition ${
        active ? "border-navy-900 bg-navy-900 text-white" : "border-slate-200 bg-white hover:border-slate-400"
      }`}
    >
      {swatch && <span className={`mb-1 h-2 w-8 rounded-full bg-gradient-to-r ${swatch}`} aria-hidden />}
      <span className="font-bold">{title}</span>
      <span className={`text-xs ${active ? "text-white/70" : "text-slate-500"}`}>{hint}</span>
      <AnimatePresence>
        {active && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-chartreuse-400 text-navy-950"
          >
            <Check className="size-3" aria-hidden />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
