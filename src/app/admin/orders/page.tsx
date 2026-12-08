import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { safeText } from "@/lib/validation";
import { PageHeader } from "@/components/admin/ui";
import { formatDate, orderNumber, StatusBadge } from "@/components/admin/status-badge";

export const metadata: Metadata = { title: "Orders" };

const STATUSES = ["PENDING", "PAID", "FULFILLED", "CANCELLED", "REFUNDED"] as const;
const PAGE = 25;

const querySchema = z.object({
  status: z.enum(STATUSES).optional().catch(undefined),
  review: z.literal("1").optional().catch(undefined),
  q: safeText(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(1000).catch(1).default(1),
});

const FILTERS: { label: string; status?: (typeof STATUSES)[number]; review?: "1" }[] = [
  { label: "All" },
  { label: "To ship", status: "PAID" },
  { label: "Needs review", review: "1" },
  { label: "Shipped", status: "FULFILLED" },
  { label: "Refunded", status: "REFUNDED" },
  { label: "Unpaid", status: "PENDING" },
  { label: "Cancelled", status: "CANCELLED" },
];

function href(params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") sp.set(k, String(v));
  const s = sp.toString();
  return `/admin/orders${s ? `?${s}` : ""}`;
}

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const { status, review, q, page } = querySchema.parse(await searchParams);
  const term = q?.trim();

  const where = {
    ...(status ? { status } : {}),
    ...(review ? { needsReview: true } : {}),
    ...(term
      ? {
          OR: [
            { email: { contains: term, mode: "insensitive" as const } },
            // Order numbers are the last 8 chars of the id, shown upper-cased.
            { id: { endsWith: term.replace(/^#/, "").toLowerCase() } },
          ],
        }
      : {}),
  };

  const [orders, total] = await Promise.all([
    db().order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      select: {
        id: true,
        email: true,
        status: true,
        totalCents: true,
        createdAt: true,
        needsReview: true,
        _count: { select: { items: true } },
      },
    }),
    db().order.count({ where }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <PageHeader title="Orders" description={`${total} order${total === 1 ? "" : "s"}`} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => {
          const active = f.status === status && f.review === review;
          return (
            <Link
              key={f.label}
              href={href({ status: f.status, review: f.review, q: term })}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${
                active ? "bg-navy-900 text-white ring-navy-900" : "bg-white text-slate-700 ring-slate-300 hover:ring-slate-400"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
        <form method="get" role="search" className="ml-auto">
          {status && <input type="hidden" name="status" value={status} />}
          {review && <input type="hidden" name="review" value={review} />}
          <label>
            <span className="sr-only">Search orders</span>
            <input
              name="q"
              type="search"
              defaultValue={term}
              maxLength={80}
              placeholder="Email or order #"
              className="w-56 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blaze-500 focus:outline-none"
            />
          </label>
        </form>
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-card ring-1 ring-slate-200">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3 font-semibold">Order</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Placed</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-mono font-semibold text-navy-900 hover:text-blaze-600 hover:underline">
                    {orderNumber(o.id)}
                  </Link>
                  {o.needsReview && (
                    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-blaze-500 px-2 py-0.5 text-xs font-semibold text-white">
                      <AlertTriangle className="size-3" aria-hidden /> Review
                    </span>
                  )}
                  <p className="text-xs text-slate-500">
                    {o._count.items} line{o._count.items === 1 ? "" : "s"}
                  </p>
                </td>
                <td className="max-w-56 truncate px-4 py-3 text-slate-700">{o.email ?? "—"}</td>
                <td className="px-4 py-3 text-slate-600">{formatDate(o.createdAt)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCents(o.totalCents)}</td>
              </tr>
            ))}
            {orders.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  No orders match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-end gap-2 text-sm">
          <span className="mr-2 text-slate-500">
            Page {page} of {pages}
          </span>
          {page > 1 && (
            <Link href={href({ status, review, q: term, page: page - 1 })} className="rounded-lg p-2 ring-1 ring-slate-300 hover:bg-white" aria-label="Previous page">
              <ChevronLeft className="size-4" />
            </Link>
          )}
          {page < pages && (
            <Link href={href({ status, review, q: term, page: page + 1 })} className="rounded-lg p-2 ring-1 ring-slate-300 hover:bg-white" aria-label="Next page">
              <ChevronRight className="size-4" />
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
