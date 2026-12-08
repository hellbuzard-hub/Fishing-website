import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Droplets, Fish } from "lucide-react";
import { getAllProductSlugs, getProductBySlug, getRelatedProducts } from "@/lib/data/catalog";
import { ProductGallery } from "@/components/product/product-gallery";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { ProductGrid, ProductGridSkeleton } from "@/components/product/product-grid";
import { label } from "@/lib/catalog";
import { formatCents } from "@/lib/money";
import { formatOz } from "@/lib/variants";
import { slugSchema } from "@/lib/validation";
import type { ProductDTO } from "@/lib/data/types";

export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

async function loadProduct(rawSlug: string) {
  const slug = slugSchema.safeParse(rawSlug);
  return slug.success ? getProductBySlug(slug.data) : null;
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await loadProduct((await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.tagline ?? product.description.slice(0, 160),
    openGraph: { images: product.images.slice(0, 1) },
  };
}

// Resolved outside <Suspense> so unknown slugs get a real 404 status instead of a
// streamed "not found" inside a 200 response. Known slugs are prerendered.
export default async function ProductPage({ params }: PageProps<"/products/[slug]">) {
  const product = await loadProduct((await params).slug);
  if (!product) notFound();
  return <ProductDetails product={product} />;
}

function ProductDetails({ product }: { product: ProductDTO }) {

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 md:pb-0">
      <ProductJsonLd product={product} />
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-sm text-slate-500">
        <Link href="/shop" className="hover:text-navy-900">
          Shop
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link href={`/shop?type=${product.type}`} className="hover:text-navy-900">
          {label(product.type)}
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span className="truncate text-navy-900">{product.name}</span>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
        <ProductGallery images={product.images} name={product.name} />

        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-blaze-600 uppercase">
            {label(product.category)} · {label(product.type)}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">{product.name}</h1>
          {product.tagline && <p className="mt-2 text-lg text-slate-600">{product.tagline}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            {product.species.map((s) => (
              <Link
                key={s}
                href={`/shop?species=${s}`}
                className="inline-flex items-center gap-1 rounded-full bg-navy-900/5 px-3 py-1 text-xs font-semibold text-navy-800 hover:bg-navy-900/10"
              >
                <Fish className="size-3.5" aria-hidden /> {label(s)}
              </Link>
            ))}
            {product.waterClarity.map((c) => (
              <Link
                key={c}
                href={`/shop?clarity=${c}`}
                className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900 hover:bg-sky-200"
              >
                <Droplets className="size-3.5" aria-hidden /> {label(c)} water
              </Link>
            ))}
          </div>

          <div className="mt-6 border-t border-slate-200 pt-6">
            <PurchasePanel product={product} />
          </div>

          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="text-lg font-bold text-navy-900">About this {product.category === "LINE" ? "line" : "bait"}</h2>
            <p className="mt-2 leading-relaxed whitespace-pre-line text-slate-700">{product.description}</p>
          </div>

          <SpecsTable product={product} />
        </div>
      </div>

      <section className="mt-20" aria-labelledby="related-title">
        <h2 id="related-title" className="text-2xl font-extrabold text-navy-900">
          Pairs well with
        </h2>
        <div className="mt-6">
          <Suspense fallback={<ProductGridSkeleton count={3} />}>
            <Related product={product} />
          </Suspense>
        </div>
      </section>
    </div>
  );
}

async function Related({ product }: { product: ProductDTO }) {
  const related = await getRelatedProducts(product, 3);
  return related.length ? <ProductGrid products={related} /> : null;
}

function SpecsTable({ product }: { product: ProductDTO }) {
  const cols = [
    { key: "poundTest", title: "Test", fmt: (v: number) => `${v} lb` },
    { key: "lengthYds", title: "Length", fmt: (v: number) => `${v} yd` },
    { key: "weightOz", title: "Weight", fmt: (v: number) => formatOz(v) },
    { key: "color", title: "Color", fmt: (v: string) => v },
  ] as const;
  const used = cols.filter((c) => product.variants.some((v) => v[c.key] !== null));

  return (
    <details className="group mt-6 rounded-2xl bg-white ring-1 ring-slate-200" open={product.variants.length <= 8}>
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-bold text-navy-900">
        All sizes &amp; options ({product.variants.length})
        <ChevronRight className="size-4 transition group-open:rotate-90" aria-hidden />
      </summary>
      <div className="overflow-x-auto px-4 pb-4">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-500 uppercase">
            <tr>
              {used.map((c) => (
                <th key={c.key} className="py-2 pr-4 font-semibold">
                  {c.title}
                </th>
              ))}
              <th className="py-2 pr-4 font-semibold">Price</th>
              <th className="py-2 font-semibold">Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {product.variants.map((v) => (
              <tr key={v.id}>
                {used.map((c) => {
                  const val = v[c.key];
                  return (
                    <td key={c.key} className="py-2 pr-4">
                      {val === null ? "—" : (c.fmt as (x: typeof val) => string)(val)}
                    </td>
                  );
                })}
                <td className="py-2 pr-4 font-semibold tabular-nums">{formatCents(v.priceCents)}</td>
                <td className={`py-2 ${v.inStock ? "text-green-700" : "text-red-600"}`}>
                  {v.inStock ? (v.lowStock ? "Low" : "In stock") : "Sold out"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/** schema.org Product data. JSON is escaped so product text can't break out of the script tag. */
function ProductJsonLd({ product }: { product: ProductDTO }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images,
    brand: { "@type": "Brand", name: "CastLine & Lure" },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "USD",
      lowPrice: (product.minPriceCents / 100).toFixed(2),
      highPrice: (product.maxPriceCents / 100).toFixed(2),
      offerCount: product.variants.length,
      availability: product.variants.some((v) => v.inStock)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
