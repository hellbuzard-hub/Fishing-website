"use client";

import { useTransition } from "react";
import { CheckCheck, Loader2, Truck } from "lucide-react";
import { markOrderFulfilled, resolveOrderReview } from "@/app/admin/actions";

export function OrderActions({ orderId, canFulfill, needsReview }: { orderId: string; canFulfill: boolean; needsReview: boolean }) {
  const [pending, start] = useTransition();
  if (!canFulfill && !needsReview) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {needsReview && (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (confirm("Mark this review as resolved? Make sure stock and payment have been checked.")) {
              start(() => resolveOrderReview(orderId));
            }
          }}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-navy-900 ring-1 ring-slate-300 hover:bg-slate-50"
        >
          <CheckCheck className="size-4" aria-hidden /> Resolve review
        </button>
      )}
      {canFulfill && (
        <button type="button" disabled={pending} onClick={() => start(() => markOrderFulfilled(orderId))} className="btn-cta">
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Truck className="size-4" aria-hidden />}
          Mark as shipped
        </button>
      )}
    </div>
  );
}
