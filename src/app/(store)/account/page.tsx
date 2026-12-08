import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogOut, Package, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { formatDate, orderNumber, StatusBadge } from "@/components/admin/status-badge";
import { signOutAction } from "./actions";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-white/70" />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const session = await requireUser("/account");
  const orders = await db().order.findMany({
    // Only this user's orders; abandoned (PENDING/CANCELLED-before-payment) checkouts are hidden.
    where: { userId: session.user.id, status: { in: ["PAID", "FULFILLED", "REFUNDED"] } },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      status: true,
      createdAt: true,
      totalCents: true,
      items: { select: { id: true, productName: true, variantName: true, quantity: true } },
    },
  });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-900">Hi, {session.user.name ?? "angler"}</h1>
          <p className="mt-1 text-slate-600">{session.user.email}</p>
        </div>
        <div className="flex gap-2">
          {session.user.role === "ADMIN" && (
            <Link href="/admin" className="btn-lime">
              <ShieldCheck className="size-4" aria-hidden /> Admin
            </Link>
          )}
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-white"
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </div>

      <h2 className="mt-10 text-lg font-bold text-navy-900">Order history</h2>
      {orders.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-white p-8 text-center shadow-card ring-1 ring-slate-200">
          <Package className="mx-auto size-10 text-slate-400" aria-hidden />
          <p className="mt-3 text-slate-600">No orders yet.</p>
          <Link href="/shop" className="btn-cta mt-6">
            Find your gear
          </Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {orders.map((o) => (
            <li key={o.id} className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono font-semibold text-navy-900">{orderNumber(o.id)}</p>
                  <p className="text-sm text-slate-500">{formatDate(o.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={o.status} />
                  <span className="font-bold tabular-nums text-navy-900">{formatCents(o.totalCents)}</span>
                </div>
              </div>
              <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-700">
                {o.items.map((i) => (
                  <li key={i.id}>
                    {i.quantity} × {i.productName} <span className="text-slate-500">— {i.variantName}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
