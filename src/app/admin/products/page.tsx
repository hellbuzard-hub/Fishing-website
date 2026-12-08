import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { label } from "@/lib/catalog";
import { safeText } from "@/lib/validation";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Inventory" };

const querySchema = z.object({ q: safeText(80).optional().catch(undefined) });

export default async function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const { q } = querySchema.parse(await searchParams);
  const term = q?.trim();

  const products = await db().product.findMany({
    where: term
      ? {
          OR: [
            { name: { contains: term, mode: "insensitive" } },
            { slug: { contains: term, mode: "insensitive" } },
            { variants: { some: { sku: { contains: term, mode: "insensitive" } } } },
          ],
        }
      : undefined,
    orderBy: [{ category: "asc" }, { name: "asc" }],
    take: 200,
    select: {
      id: true,
      name: true,
      slug: true,
      category: true,
      type: true,
      active: true,
      featured: true,
      variants: { select: { priceCents: true, stock: true, active: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Inventory"
        description={`${products.length} product${products.length === 1 ? "" : "s"}`}
        actions={
          <Link href="/admin/products/new" className="btn-cta">
            <Plus className="size-4" aria-hidden /> New product
          </Link>
        }
      />

      <form method="get" role="search" className="mb-4 max-w-sm">
        <label className="relative block">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            name="q"
            type="search"
            defaultValue={term}
            maxLength={80}
            placeholder="Search name, slug or SKU"
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-blaze-500 focus:outline-none"
          />
        </label>
      </form>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-card ring-1 ring-slate-200">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold">Price</th>
              <th className="px-4 py-3 text-right font-semibold">Stock</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => {
              const live = p.variants.filter((v) => v.active);
              const prices = live.map((v) => v.priceCents);
              const stock = live.reduce((n, v) => n + v.stock, 0);
              const min = Math.min(...prices);
              const max = Math.max(...prices);
              return (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/products/${p.id}`} className="font-semibold text-navy-900 hover:text-blaze-600 hover:underline">
                      {p.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {live.length} variant{live.length === 1 ? "" : "s"} · /{p.slug}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{label(p.type)}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {prices.length ? (min === max ? formatCents(min) : `${formatCents(min)}–${formatCents(max)}`) : "—"}
                  </td>
                  <td className={`px-4 py-3 text-right font-semibold tabular-nums ${stock === 0 ? "text-red-600" : ""}`}>{stock}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.active ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-500"}`}
                    >
                      {p.active ? "Live" : "Hidden"}
                    </span>
                    {p.featured && (
                      <span className="ml-1 rounded-full bg-chartreuse-300/50 px-2 py-0.5 text-xs font-semibold text-navy-900">
                        Featured
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  No products match “{term}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
