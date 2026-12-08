import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { z } from "zod";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { ClearCart } from "@/components/cart/clear-cart";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

const sessionIdSchema = z.string().regex(/^cs_(test|live)_[A-Za-z0-9]{10,250}$/);

export default function CheckoutSuccessPage({ searchParams }: PageProps<"/checkout/success">) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Suspense fallback={<p className="text-center text-slate-500">Loading your order…</p>}>
        <OrderSummary searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function OrderSummary({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const parsed = sessionIdSchema.safeParse((await searchParams).session_id);
  // The Checkout Session id is an unguessable bearer token returned by Stripe's
  // redirect; we show only the order summary (no address or payment details).
  const order = parsed.success
    ? await db().order.findUnique({
        where: { stripeCheckoutSessionId: parsed.data },
        select: {
          id: true,
          status: true,
          subtotalCents: true,
          shippingCents: true,
          totalCents: true,
          items: { select: { id: true, productName: true, variantName: true, quantity: true, unitPriceCents: true } },
        },
      })
    : null;

  if (!order) {
    return (
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-navy-900">We couldn&apos;t find that order</h1>
        <p className="mt-2 text-slate-600">If you completed a payment, a confirmation email from Stripe is on its way.</p>
        <Link href="/shop" className="btn-cta mt-8">
          Keep shopping
        </Link>
      </div>
    );
  }

  const paid = order.status === "PAID" || order.status === "FULFILLED";
  return (
    <div>
      <ClearCart />
      <div className="text-center">
        {paid ? (
          <CheckCircle2 className="mx-auto size-14 text-green-600" aria-hidden />
        ) : (
          <Clock className="mx-auto size-14 text-blaze-500" aria-hidden />
        )}
        <h1 className="mt-4 text-3xl font-extrabold text-navy-900">
          {paid ? "Thanks — your order is confirmed!" : "Thanks — we're confirming your payment"}
        </h1>
        <p className="mt-2 text-slate-600">
          Order <span className="font-mono font-semibold text-navy-900">#{order.id.slice(-8).toUpperCase()}</span>
          {paid ? " will ship within 1 business day." : ". This usually takes a few seconds — refresh to update."}
        </p>
      </div>

      <div className="mt-10 rounded-3xl bg-white p-6 shadow-card ring-1 ring-slate-200">
        <ul className="divide-y divide-slate-100">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3">
              <div>
                <p className="font-semibold text-navy-900">{i.productName}</p>
                <p className="text-sm text-slate-500">
                  {i.variantName} · Qty {i.quantity}
                </p>
              </div>
              <p className="font-semibold tabular-nums">{formatCents(i.unitPriceCents * i.quantity)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-slate-200 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-600">Subtotal</dt>
            <dd className="tabular-nums">{formatCents(order.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-600">Shipping</dt>
            <dd className="tabular-nums">{order.shippingCents ? formatCents(order.shippingCents) : "Free"}</dd>
          </div>
          <div className="flex justify-between text-base font-bold text-navy-900">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatCents(order.totalCents)}</dd>
          </div>
        </dl>
      </div>
      <div className="mt-8 text-center">
        <Link href="/shop" className="btn-cta">
          Keep shopping
        </Link>
      </div>
    </div>
  );
}
