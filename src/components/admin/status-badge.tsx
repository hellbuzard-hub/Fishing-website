const STYLES: Record<string, string> = {
  PENDING: "bg-slate-100 text-slate-700 ring-slate-200",
  PAID: "bg-chartreuse-300/40 text-navy-900 ring-chartreuse-500/50",
  FULFILLED: "bg-green-50 text-green-700 ring-green-200",
  CANCELLED: "bg-slate-100 text-slate-500 ring-slate-200",
  REFUNDED: "bg-blaze-400/15 text-blaze-600 ring-blaze-400/40",
};

const LABEL: Record<string, string> = {
  PENDING: "Awaiting payment",
  PAID: "Paid",
  FULFILLED: "Shipped",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STYLES[status] ?? STYLES.PENDING}`}
    >
      {LABEL[status] ?? status}
    </span>
  );
}

export const orderNumber = (id: string) => `#${id.slice(-8).toUpperCase()}`;

const dateFmt = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });
export const formatDate = (d: Date) => dateFmt.format(d);
