import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search, SearchX } from "lucide-react";
import { GearFinder, SortSelect } from "@/components/shop/gear-finder";
import { ProductGrid, ProductGridSkeleton } from "@/components/product/product-grid";
import { getColorFacets, searchProducts } from "@/lib/data/catalog";
import { catalogQuerySchema, type CatalogQuery } from "@/lib/validation";
import { label } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Gear Finder",
  description: "Filter fishing line and bait by species, water clarity, pound test and color.",
};

type SearchParams = Record<string, string | string[] | undefined>;

/** Validate query params with zod; invalid input falls back to an unfiltered search. */
function parseQuery(sp: SearchParams): { query: CatalogQuery; invalid: boolean } {
  const parsed = catalogQuerySchema.safeParse(sp);
  if (parsed.success) return { query: parsed.data, invalid: false };
  return { query: catalogQuerySchema.parse({}), invalid: true };
}

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:pt-10">
      <Suspense fallback={<HeadingFallback />}>
        <Heading searchParams={searchParams} />
      </Suspense>

      <div className="mt-4 lg:mt-8 lg:grid lg:grid-cols-[17rem_1fr] lg:gap-10">
        <Suspense fallback={<div className="hidden lg:block" />}>
          <FinderWithFacets />
        </Suspense>
        <div>
          <Suspense fallback={<ProductGridSkeleton />}>
            <Results searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

function HeadingFallback() {
  return <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">Gear Finder</h1>;
}

async function Heading({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { query } = parseQuery(await searchParams);
  const title = query.q
    ? `Results for “${query.q}”`
    : query.type.length === 1
      ? label(query.type[0])
      : query.category
        ? label(query.category)
        : "Gear Finder";
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy-900 sm:text-4xl">{title}</h1>
      <p className="mt-1 text-slate-600">
        Filter by target species, water clarity, pound test and color — results update instantly.
      </p>
      {/* Header search is hidden on phones; offer it here instead. */}
      <form action="/shop" method="get" role="search" className="mt-4 sm:hidden">
        <label className="relative block">
          <span className="sr-only">Search gear</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            type="search"
            maxLength={80}
            defaultValue={query.q ?? ""}
            placeholder="Search line, lures, rigs…"
            className="min-h-12 w-full rounded-full border border-slate-300 bg-white pr-4 pl-10 text-base focus:border-navy-600 focus:outline-none"
          />
        </label>
      </form>
    </div>
  );
}

async function FinderWithFacets() {
  const colors = await getColorFacets();
  return <GearFinder facets={{ colors }} />;
}

async function Results({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const { query, invalid } = parseQuery(sp);
  const result = await searchProducts(query);

  const pageHref = (page: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      if (typeof v === "string" && k !== "page") next.set(k, v);
    }
    if (page > 1) next.set("page", String(page));
    const qs = next.toString();
    return qs ? `/shop?${qs}` : "/shop";
  };

  return (
    <section aria-live="polite" aria-busy="false">
      <div className="mb-4 hidden items-center justify-between lg:flex">
        <p className="text-sm text-slate-600">
          <strong className="text-navy-900">{result.total}</strong> product{result.total === 1 ? "" : "s"}
        </p>
        <Suspense>
          <SortSelect />
        </Suspense>
      </div>
      <p className="mb-3 text-sm text-slate-600 lg:hidden">
        <strong className="text-navy-900">{result.total}</strong> product{result.total === 1 ? "" : "s"}
      </p>

      {invalid && (
        <p role="status" className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Some filters in the link weren&apos;t recognised, so we&apos;re showing everything.
        </p>
      )}

      {result.products.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-slate-200">
          <SearchX className="size-10 text-slate-400" aria-hidden />
          <p className="mt-4 text-lg font-bold text-navy-900">No gear matches those filters</p>
          <p className="mt-1 text-slate-500">Try removing a filter or widening the pound-test range.</p>
          <Link href="/shop" className="btn-cta mt-6">
            Reset filters
          </Link>
        </div>
      ) : (
        <ProductGrid products={result.products} priorityCount={3} />
      )}

      {result.pageCount > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
          {result.page > 1 && (
            <Link href={pageHref(result.page - 1)} className="flex min-h-11 items-center gap-1 rounded-full border border-slate-300 bg-white px-4 font-semibold">
              <ChevronLeft className="size-4" aria-hidden /> Prev
            </Link>
          )}
          <span className="px-3 text-sm text-slate-600">
            Page {result.page} of {result.pageCount}
          </span>
          {result.page < result.pageCount && (
            <Link href={pageHref(result.page + 1)} className="flex min-h-11 items-center gap-1 rounded-full border border-slate-300 bg-white px-4 font-semibold">
              Next <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
