import "server-only";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { idSchema } from "@/lib/validation";

type Tx = Prisma.TransactionClient;

/**
 * Applies a verified Stripe event exactly once.
 *
 * The StripeEvent insert and all order/stock changes share one transaction:
 * - a duplicate delivery hits the primary-key constraint → skipped;
 * - if processing throws, everything rolls back (event not recorded) and
 *   Stripe's retry gets a clean second attempt.
 */
export async function handleStripeEvent(event: Stripe.Event): Promise<"processed" | "duplicate" | "ignored"> {
  const handler = HANDLERS[event.type];
  if (!handler) return "ignored";

  try {
    await db().$transaction(async (tx) => {
      await tx.stripeEvent.create({ data: { id: event.id, type: event.type } });
      await handler(tx, event);
    });
    return "processed";
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return "duplicate";
    throw err;
  }
}

const HANDLERS: Partial<Record<Stripe.Event.Type, (tx: Tx, e: Stripe.Event) => Promise<void>>> = {
  "checkout.session.completed": (tx, e) => onSessionCompleted(tx, e.data.object as Stripe.Checkout.Session),
  "checkout.session.async_payment_succeeded": (tx, e) =>
    onSessionCompleted(tx, e.data.object as Stripe.Checkout.Session),
  "checkout.session.async_payment_failed": (tx, e) => cancelOrder(tx, e.data.object as Stripe.Checkout.Session),
  "checkout.session.expired": (tx, e) => cancelOrder(tx, e.data.object as Stripe.Checkout.Session),
  "charge.refunded": (tx, e) => onRefund(tx, e.data.object as Stripe.Charge),
};

function orderIdFrom(session: Stripe.Checkout.Session): string | null {
  const parsed = idSchema.safeParse(session.metadata?.orderId ?? session.client_reference_id);
  return parsed.success ? parsed.data : null;
}

async function onSessionCompleted(tx: Tx, session: Stripe.Checkout.Session) {
  // Delayed methods (e.g. ACH) complete the session before funds arrive;
  // those are fulfilled on async_payment_succeeded instead.
  if (session.payment_status !== "paid") return;

  const orderId = orderIdFrom(session);
  if (!orderId) {
    console.error("[stripe] session without a valid order id", session.id);
    return;
  }
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) {
    console.error("[stripe] paid session for unknown order", orderId, session.id);
    return;
  }
  if (order.status === "PAID" || order.status === "FULFILLED" || order.status === "REFUNDED") return;

  const review: string[] = [];
  if (order.status === "CANCELLED") review.push("Payment received after the order was cancelled.");
  if (session.id !== order.stripeCheckoutSessionId) review.push("Session id does not match the order.");
  if (session.amount_total !== order.totalCents || session.currency !== order.currency) {
    review.push(
      `Amount mismatch: Stripe charged ${session.amount_total} ${session.currency}, order total ${order.totalCents} ${order.currency}.`,
    );
  }

  // Decrement stock atomically; never go below zero (also enforced by a CHECK constraint).
  for (const item of order.items) {
    if (!item.variantId) continue;
    const { count } = await tx.productVariant.updateMany({
      where: { id: item.variantId, stock: { gte: item.quantity } },
      data: { stock: { decrement: item.quantity } },
    });
    if (count === 0) review.push(`Oversold: ${item.sku} × ${item.quantity}.`);
  }

  const paymentIntent =
    typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
  const shipping = session.collected_information?.shipping_details ?? null;

  await tx.order.update({
    where: { id: order.id },
    data: {
      status: "PAID",
      paidAt: new Date(),
      email: session.customer_details?.email ?? order.email,
      stripePaymentIntentId: paymentIntent,
      shippingAddress: shipping ? (JSON.parse(JSON.stringify(shipping)) as Prisma.InputJsonValue) : Prisma.DbNull,
      needsReview: review.length > 0,
      reviewReason: review.length ? review.join(" ") : null,
    },
  });
}

async function cancelOrder(tx: Tx, session: Stripe.Checkout.Session) {
  const orderId = orderIdFrom(session);
  if (!orderId) return;
  // Only PENDING orders can be cancelled by Stripe; paid ones are untouched.
  await tx.order.updateMany({ where: { id: orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
}

async function onRefund(tx: Tx, charge: Stripe.Charge) {
  const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!pi) return;
  const full = charge.amount_refunded >= charge.amount;
  await tx.order.updateMany({
    where: { stripePaymentIntentId: pi, status: { in: ["PAID", "FULFILLED"] } },
    data: full
      ? { status: "REFUNDED" }
      : { needsReview: true, reviewReason: `Partial refund of ${charge.amount_refunded} ${charge.currency}.` },
  });
}
