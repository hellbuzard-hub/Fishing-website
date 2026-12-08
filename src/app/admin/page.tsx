import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { Card, PageHeader, Stat } from "@/components/admin/ui";
import { formatDate, orderNumber, StatusBadge } from "@/components/admin/status-badge";

export const metadata: Metadata = { title: "Dashboard" };

const LOW_STOCK = 10;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const DAY = 24 * 60 * 60 * 1000;

async function getDashboardData() {
  const since = new Date(Date.now() - 30 * DAY);
  const paid = { in: ["PAID", "FULFILLED"] as ("PAID" | "FULFILLED")[] };

  const [revenue30, revenueAll, toShip, review, lowStock, recent] = await Promise.all([
    db().order.aggregate({ where: { status: paid, paidAt: { gte: since } }, _sum: { totalCents: true }, _count: true }),
    db().order.aggregate({ where: { status: paid }, _sum: { totalCents: true }, _count: true }),
    db().order.count({ where: { status: "PAID" } }),
    db().order.count({ where: { needsReview: true } }),
    db().productVariant.findMany({
      where: { active: true, stock: { lte: LOW_STOCK }, product: { active: true } },
      orderBy: [{ stock: "asc" }, { sku: "asc" }],
      take: 12,
      select: { id: true, sku: true, name: true, stock: true, product: { select: { id: true, name: true } } },
    }),
    db().order.findMany({
      where: { status: { not: "PENDING" } },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: { id: true, email: true, status: true, totalCents: true, createdAt: true, needsReview: true },
    }),
  ]);
  return { revenue30, revenueAll, toShip, review, lowStock, recent };
}

export default async function AdminDashboard() {
  await requireAdmin();
  const { revenue30, revenueAll, toShip, review, lowStock, recent } = await getDashboardData();

  return (
    <>
      <PageHeader title="Dashboard" description="Sales, fulfilment and stock at a glance." />

      {review > 0 && (
        <Link
          href="/admin/orders?review=1"
          className="mb-6 flex items-center gap-3 rounded-2xl bg-blaze-500 px-5 py-4 font-semibold text-white shadow-card hover:bg-blaze-600"
        >
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          {review} order{review === 1 ? " needs" : "s need"} review (stock or payment mismatch)
          <ArrowRight className="ml-auto size-5" aria-hidden />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Revenue · 30 days" value={formatCents(revenue30._sum.totalCents ?? 0)} hint={plural(revenue30._count, "order")} />
        <Stat label="Revenue · all time" value={formatCents(revenueAll._sum.totalCents ?? 0)} hint={plural(revenueAll._count, "order")} />
        <Stat label="Ready to ship" value={String(toShip)} hint="Paid, not yet fulfilled" />
        <Stat label="Low-stock variants" value={String(lowStock.length === 12 ? "12+" : lowStock.length)} hint={`${LOW_STOCK} or fewer on hand`} tone={lowStock.length ? "alert" : "default"} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-navy-900">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-blaze-600 hover:underline">
              All orders
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-sm font-semibold text-navy-900">
                        {orderNumber(o.id)} {o.needsReview && <AlertTriangle className="inline size-3.5 text-blaze-500" aria-label="Needs review" />}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {o.email ?? "—"} · {formatDate(o.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={o.status} />
                    <span className="w-20 text-right text-sm font-semibold tabular-nums">{formatCents(o.totalCents)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-navy-900">Low stock</h2>
            <Link href="/admin/products" className="text-sm font-semibold text-blaze-600 hover:underline">
              Inventory
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStock.map((v) => (
                <li key={v.id}>
                  <Link href={`/admin/products/${v.product.id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-navy-900">{v.product.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {v.name} · <span className="font-mono">{v.sku}</span>
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${v.stock === 0 ? "bg-red-50 text-red-700" : "bg-blaze-400/15 text-blaze-600"}`}
                    >
                      {v.stock === 0 ? "Sold out" : `${v.stock} left`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
