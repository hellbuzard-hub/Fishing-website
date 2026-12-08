"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, SlidersHorizontal, X } from "lucide-react";
import { BAIT_TYPES, LINE_TYPES, SPECIES, WATER_CLARITY, label } from "@/lib/catalog";

export const POUND_RANGES = [
  { id: "ul", label: "Ultralight", hint: "2–6 lb", min: 1, max: 6 },
  { id: "light", label: "Light", hint: "8–12 lb", min: 7, max: 12 },
  { id: "med", label: "Medium", hint: "14–20 lb", min: 13, max: 20 },
  { id: "heavy", label: "Heavy", hint: "30–50 lb", min: 21, max: 50 },
  { id: "xh", label: "Extra heavy", hint: "65+ lb", min: 51, max: 200 },
] as const;

const SORTS = [
  ["featured", "Featured"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["newest", "Newest"],
] as const;

type Facets = { colors: { color: string; hex: string | null }[] };

/** Filters live in the URL so results are shareable, cacheable and back-button friendly. */
function useFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const getList = (key: string) => params.get(key)?.split(",").filter(Boolean) ?? [];

  const commit = (next: URLSearchParams) => {
    next.delete("page"); // any filter change resets pagination
    const qs = next.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  const toggle = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    const list = getList(key);
    const updated = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    if (updated.length) next.set(key, updated.join(","));
    else next.delete(key);
    commit(next);
  };

  const set = (entries: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(entries)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    commit(next);
  };

  const clearAll = () => {
    const next = new URLSearchParams();
    const q = params.get("q");
    if (q) next.set("q", q);
    commit(next);
  };

  return { params, getList, toggle, set, clearAll, pending };
}

export function GearFinder({ facets }: { facets: Facets }) {
  const f = useFilters();
  const [sheetOpen, setSheetOpen] = useState(false);

  const activeCount =
    (f.params.get("category") ? 1 : 0) +
    f.getList("type").length +
    f.getList("species").length +
    f.getList("clarity").length +
    f.getList("color").length +
    (f.params.get("lbMin") || f.params.get("lbMax") ? 1 : 0);

  useEffect(() => {
    if (!sheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSheetOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [sheetOpen]);

  return (
    <>
      {/* Mobile toolbar */}
      <div className="sticky top-16 z-30 -mx-4 flex items-center gap-2 border-b border-slate-200 bg-foam/95 px-4 py-3 backdrop-blur lg:hidden">
        <button
          onClick={() => setSheetOpen(true)}
          className="flex min-h-11 items-center gap-2 rounded-full bg-navy-900 px-4 text-sm font-semibold text-white"
        >
          <SlidersHorizontal className="size-4" aria-hidden /> Filters
          {activeCount > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-chartreuse-400 text-[11px] font-bold text-navy-950">
              {activeCount}
            </span>
          )}
        </button>
        <SortSelect f={f} className="ml-auto" />
        {f.pending && <Loader2 className="size-4 animate-spin text-navy-600" aria-label="Updating results" />}
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block" aria-label="Gear Finder filters">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
              <SlidersHorizontal className="size-5 text-blaze-500" aria-hidden /> Gear Finder
              {f.pending && <Loader2 className="size-4 animate-spin text-navy-600" aria-label="Updating results" />}
            </h2>
            {activeCount > 0 && (
              <button onClick={f.clearAll} className="text-sm font-semibold text-blaze-600 hover:underline">
                Clear all
              </button>
            )}
          </div>
          <FilterPanel f={f} facets={facets} />
        </div>
      </aside>

      {/* Mobile bottom sheet */}
      <AnimatePresence>
        {sheetOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-navy-950/60 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheetOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filters"
              className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-3xl bg-white lg:hidden"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 40 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => info.offset.y > 120 && setSheetOpen(false)}
            >
              <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-slate-300" aria-hidden />
              <div className="flex items-center justify-between px-5 py-3">
                <h2 className="text-lg font-extrabold text-navy-900">Gear Finder</h2>
                <button onClick={() => setSheetOpen(false)} className="rounded-full p-2" aria-label="Close filters">
                  <X className="size-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 pb-4">
                <FilterPanel f={f} facets={facets} />
              </div>
              <div className="flex gap-3 border-t border-slate-200 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <button onClick={f.clearAll} className="min-h-12 flex-1 rounded-full border border-slate-300 font-semibold">
                  Clear
                </button>
                <button onClick={() => setSheetOpen(false)} className="btn-cta min-h-12 flex-[2]">
                  {f.pending ? <Loader2 className="size-4 animate-spin" /> : null} Show results
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

type F = ReturnType<typeof useFilters>;

function FilterPanel({ f, facets }: { f: F; facets: Facets }) {
  const category = f.params.get("category");
  const types = category === "LINE" ? LINE_TYPES : category === "BAIT" ? BAIT_TYPES : [...LINE_TYPES, ...BAIT_TYPES];
  const lbMin = f.params.get("lbMin");
  const lbMax = f.params.get("lbMax");

  return (
    <div className="space-y-6">
      <Group title="Shop for">
        <div className="grid grid-cols-3 gap-1 rounded-full bg-slate-100 p-1">
          {[
            [null, "All"],
            ["LINE", "Line"],
            ["BAIT", "Bait"],
          ].map(([value, text]) => {
            const active = category === value;
            return (
              <button
                key={text}
                onClick={() => f.set({ category: value, type: null })}
                className={`relative min-h-10 rounded-full text-sm font-semibold transition ${
                  active ? "text-white" : "text-navy-900 hover:bg-white/60"
                }`}
                aria-pressed={active}
              >
                {active && (
                  <motion.span
                    layoutId="finder-category"
                    className="absolute inset-0 rounded-full bg-navy-900"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <span className="relative">{text}</span>
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Type">
        <ChipList values={types} selected={f.getList("type")} onToggle={(v) => f.toggle("type", v)} />
      </Group>

      <Group title="Target species">
        <ChipList values={SPECIES} selected={f.getList("species")} onToggle={(v) => f.toggle("species", v)} />
      </Group>

      <Group title="Water clarity">
        <div className="grid grid-cols-3 gap-2">
          {WATER_CLARITY.map((c) => {
            const active = f.getList("clarity").includes(c);
            const swatch = { CLEAR: "#bfe3f2", STAINED: "#8a9a5b", MUDDY: "#7a5c3e" }[c];
            return (
              <button
                key={c}
                onClick={() => f.toggle("clarity", c)}
                aria-pressed={active}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border-2 text-xs font-semibold transition ${
                  active ? "border-navy-900 bg-navy-900/5" : "border-slate-200 hover:border-slate-400"
                }`}
              >
                <span className="size-5 rounded-full ring-1 ring-black/10" style={{ background: swatch }} aria-hidden />
                {label(c)}
              </button>
            );
          })}
        </div>
      </Group>

      <Group title="Pound test">
        <div className="space-y-1.5">
          {POUND_RANGES.map((r) => {
            const active = lbMin === String(r.min) && lbMax === String(r.max);
            return (
              <button
                key={r.id}
                onClick={() =>
                  f.set(active ? { lbMin: null, lbMax: null } : { lbMin: String(r.min), lbMax: String(r.max) })
                }
                aria-pressed={active}
                className={`flex min-h-11 w-full items-center justify-between rounded-xl border px-3 text-sm transition ${
                  active ? "border-navy-900 bg-navy-900 text-white" : "border-slate-200 hover:border-slate-400"
                }`}
              >
                <span className="font-semibold">{r.label}</span>
                <span className={active ? "text-white/80" : "text-slate-500"}>{r.hint}</span>
              </button>
            );
          })}
        </div>
      </Group>

      {facets.colors.length > 0 && (
        <Group title="Color">
          <div className="flex flex-wrap gap-2">
            {facets.colors.map(({ color, hex }) => {
              const active = f.getList("color").includes(color);
              return (
                <button
                  key={color}
                  onClick={() => f.toggle("color", color)}
                  aria-pressed={active}
                  title={color}
                  className={`flex min-h-9 items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-xs font-medium transition ${
                    active ? "border-navy-900 bg-navy-900 text-white" : "border-slate-200 bg-white hover:border-slate-400"
                  }`}
                >
                  <span
                    className="size-6 rounded-full ring-1 ring-black/10"
                    style={{ background: hex ?? "#ccc" }}
                    aria-hidden
                  />
                  {color}
                </button>
              );
            })}
          </div>
        </Group>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">{title}</legend>
      {children}
    </fieldset>
  );
}

function ChipList({
  values,
  selected,
  onToggle,
}: {
  values: readonly string[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {values.map((v) => {
        const active = selected.includes(v);
        return (
          <button
            key={v}
            onClick={() => onToggle(v)}
            aria-pressed={active}
            className={`flex min-h-10 items-center gap-1 rounded-full border px-3.5 text-sm font-semibold transition ${
              active
                ? "border-chartreuse-500 bg-chartreuse-400 text-navy-950"
                : "border-slate-200 bg-white text-navy-900 hover:border-slate-400"
            }`}
          >
            {active && <Check className="size-3.5" aria-hidden />}
            {label(v)}
          </button>
        );
      })}
    </div>
  );
}

export function SortSelect({ f: given, className = "" }: { f?: F; className?: string }) {
  const own = useFilters();
  const f = given ?? own;
  return (
    <label className={`flex items-center gap-2 text-sm ${className}`}>
      <span className="sr-only sm:not-sr-only sm:text-slate-500">Sort</span>
      <select
        value={f.params.get("sort") ?? "featured"}
        onChange={(e) => f.set({ sort: e.target.value === "featured" ? null : e.target.value })}
        className="min-h-11 rounded-full border border-slate-300 bg-white px-3 font-semibold text-navy-900"
      >
        {SORTS.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}
