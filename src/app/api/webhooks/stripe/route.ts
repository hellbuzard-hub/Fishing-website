import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { env } from "@/lib/env";
import { stripe } from "@/lib/stripe";
import { handleStripeEvent } from "@/lib/checkout/fulfillment";

/**
 * Stripe webhook endpoint.
 *
 * - The raw body is verified with stripe.webhooks.constructEvent; anything
 *   unsigned or tampered is rejected with 400 before it touches the database.
 * - No same-origin/CSRF check here on purpose: the signature IS the auth.
 * - Returns 5xx on processing errors so Stripe retries; duplicates return 200.
 */
export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let secret: string;
  try {
    secret = env("STRIPE_WEBHOOK_SECRET");
  } catch (err) {
    console.error("[webhook] not configured:", (err as Error).message);
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const payload = await req.text();
  if (payload.length > 1_000_000) return NextResponse.json({ error: "Payload too large" }, { status: 413 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const result = await handleStripeEvent(event);
    return NextResponse.json({ received: true, result });
  } catch (err) {
    console.error("[webhook] processing failed", event.id, event.type, err);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
