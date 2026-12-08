import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth-guards";
import { db } from "@/lib/db";
import { formatCents } from "@/lib/money";
import { idSchema } from "@/lib/validation";
import { Card, PageHeader } from "@/components/admin/ui";
import { formatDate, orderNumber, StatusBadge } from "@/components/admin/status-badge";
import { OrderActions } from "@/components/admin/order-actions";

export const metadata: Metadata = { title: "Order" };

/** Stripe's shipping_details shape, read defensively from the JSON column. */
type Address = { name?: string | null; address?: Record<string, string | null | undefined> | null };

function AddressBlock({ value }: { value: unknown }) {
  if (!value || typeof value !== "object") return <p className="text-sm text-slate-500">No shipping address recorded.</p>;
  const { name, address } = value as Address;
  const a = address ?? {};
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const lines = [
    str(name),
    str(a.line1),
    str(a.line2),
    [str(a.city), str(a.state), str(a.postal_code)].filter(Boolean).join(", "),
    str(a.country),
  ].filter(Boolean);
  return (
    <address className="text-sm leading-6 text-slate-700 not-italic">
      {lines.map((l, i) => (
        <span key={i} className="block">
          {l}
        </span>
      ))}
    </address>
  );
}

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();

  const order = await db().order.findUnique({
    where: { id },
    include: {
      items: { orderBy: { productName: "asc" } },
      user: { select: { name: true, email: true } },
    },
  });
  if (!order) notFound();

  const timeline = [
    { label: "Created", at: order.createdAt },
    { label: "Paid", at: order.paidAt },
    { label: "Shipped", at: order.fulfilledAt },
  ];

  return (
    <>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-navy-900">
        <ArrowLeft className="size-4" aria-hidden /> Orders
      </Link>
      <PageHeader
        title={`Order ${orderNumber(order.id)}`}
        description={formatDate(order.createdAt)}
        actions={<OrderActions orderId={order.id} canFulfill={order.status === "PAID"} needsReview={order.needsReview} />}
      />

      {order.needsReview && (
        <div role="alert" className="mb-6 flex gap-3 rounded-2xl bg-blaze-500/10 p-4 text-sm text-navy-900 ring-1 ring-blaze-400">
          <AlertTriangle className="size-5 shrink-0 text-blaze-600" aria-hidden />
          <div>
            <p className="font-bold">Needs review</p>
            <p className="mt-0.5 whitespace-pre-line">{order.reviewReason ?? "Flagged by the payment webhook."}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-navy-900">Items</h2>
            <StatusBadge status={order.status} />
          </div>
          <ul className="divide-y divide-slate-100">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-4 py-3">
                <div>
                  {i.variantId ? (
                    <p className="font-semibold text-navy-900">{i.productName}</p>
                  ) : (
                    <p className="font-semibold text-navy-900">
                      {i.productName} <span className="text-xs font-normal text-slate-400">(variant deleted)</span>
                    </p>
                  )}
                  <p className="text-sm text-slate-500">
                    {i.variantName} · <span className="font-mono">{i.sku}</span> · {formatCents(i.unitPriceCents)} × {i.quantity}
                  </p>
                </div>
                <p className="font-semibold tabular-nums">{formatCents(i.unitPriceCents * i.quantity)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-sm">
            {[
              ["Subtotal", order.subtotalCents],
              ["Shipping", order.shippingCents],
              ["Tax", order.taxCents],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <dt className="text-slate-600">{k}</dt>
                <dd className="tabular-nums">{formatCents(v as number)}</dd>
              </div>
            ))}
            <div className="flex justify-between text-base font-bold text-navy-900">
              <dt>Total</dt>
              <dd className="tabular-nums">
                {formatCents(order.totalCents)} <span className="text-xs font-medium text-slate-500 uppercase">{order.currency}</span>
              </dd>
            </div>
          </dl>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-2 font-bold text-navy-900">Customer</h2>
            <p className="text-sm text-slate-700">{order.user?.name ?? "Guest checkout"}</p>
            <p className="text-sm break-all text-slate-700">{order.email ?? order.user?.email ?? "—"}</p>
            <h3 className="mt-4 mb-1 text-sm font-semibold text-navy-900">Ship to</h3>
            <AddressBlock value={order.shippingAddress} />
          </Card>
          <Card>
            <h2 className="mb-2 font-bold text-navy-900">Timeline</h2>
            <ol className="space-y-1.5 text-sm">
              {timeline.map((t) => (
                <li key={t.label} className="flex justify-between gap-3">
                  <span className="text-slate-600">{t.label}</span>
                  <span className={t.at ? "text-navy-900" : "text-slate-400"}>{t.at ? formatDate(t.at) : "—"}</span>
                </li>
              ))}
            </ol>
            <h3 className="mt-4 mb-1 text-sm font-semibold text-navy-900">Stripe</h3>
            <p className="font-mono text-xs break-all text-slate-500">{order.stripePaymentIntentId ?? order.stripeCheckoutSessionId ?? "—"}</p>
            <p className="mt-2 text-xs text-slate-500">Refunds are issued from the Stripe Dashboard; the webhook updates this order automatically.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
