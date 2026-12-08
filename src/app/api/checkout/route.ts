import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { stripe } from "@/lib/stripe";
import { priceCart } from "@/lib/checkout/pricing";
import { cartSchema } from "@/lib/validation";
import { LIMITS } from "@/lib/rate-limit";
import { isSameOrigin, jsonError, limitByIp, readJson, tooManyRequests } from "@/lib/http";

const SESSION_TTL_SECONDS = 30 * 60; // Stripe minimum is 30 minutes

/**
 * Creates a Stripe Checkout Session from a server-priced cart.
 *
 * 1. Same-origin + rate limit + zod validation.
 * 2. Re-price every line from the DB (client prices are never read).
 * 3. If anything changed (sold out / reduced qty) → 409 with the priced cart,
 *    so the shopper reviews the new totals before paying.
 * 4. Persist a PENDING order snapshot, then create the session with
 *    idempotency keyed on the order id. Card data only ever goes to Stripe.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  const rl = limitByIp(req, "checkout", LIMITS.checkout);
  if (!rl.ok) return tooManyRequests(rl);

  const body = await readJson(req, cartSchema);
  if (!body.ok) return body.response;

  // Fail fast (before writing an order) if payments aren't configured.
  let siteUrl: string;
  try {
    env("STRIPE_SECRET_KEY");
    siteUrl = env("NEXT_PUBLIC_SITE_URL");
  } catch (err) {
    console.error("[checkout] payments not configured:", (err as Error).message);
    return jsonError(503, "Checkout is temporarily unavailable. Please try again soon.");
  }

  const priced = await priceCart(body.data);
  if (priced.issues.length || priced.lines.length === 0) {
    return jsonError(409, "Some items in your bag changed. Please review your bag.", { cart: priced });
  }

  const session = await auth();

  const order = await db().order.create({
    data: {
      userId: session?.user?.id ?? null,
      email: session?.user?.email ?? null,
      status: "PENDING",
      subtotalCents: priced.subtotalCents,
      shippingCents: priced.shippingCents,
      totalCents: priced.totalCents,
      currency: priced.currency,
      items: {
        create: priced.lines.map((l) => ({
          variantId: l.variantId,
          productName: l.productName,
          variantName: l.variantName,
          sku: l.sku,
          unitPriceCents: l.unitPriceCents,
          quantity: l.quantity,
        })),
      },
    },
  });

  try {
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = priced.lines.map((l) => ({
      quantity: l.quantity,
      price_data: {
        currency: priced.currency,
        unit_amount: l.unitPriceCents, // from the database
        product_data: {
          name: l.productName,
          description: l.variantName,
          ...(l.image.startsWith("/") && !l.image.endsWith(".svg") ? { images: [`${siteUrl}${l.image}`] } : {}),
          metadata: { sku: l.sku, variantId: l.variantId },
        },
      },
    }));

    const checkout = await stripe().checkout.sessions.create(
      {
        mode: "payment",
        line_items: lineItems,
        client_reference_id: order.id,
        metadata: { orderId: order.id },
        payment_intent_data: { metadata: { orderId: order.id } },
        customer_email: session?.user?.email ?? undefined,
        shipping_address_collection: { allowed_countries: ["US"] },
        shipping_options: [
          {
            shipping_rate_data: {
              display_name: priced.shippingCents === 0 ? "Free shipping" : "Standard shipping",
              type: "fixed_amount",
              fixed_amount: { amount: priced.shippingCents, currency: priced.currency },
              delivery_estimate: {
                minimum: { unit: "business_day", value: 3 },
                maximum: { unit: "business_day", value: 6 },
              },
            },
          },
        ],
        expires_at: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
        success_url: `${siteUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${siteUrl}/shop?checkout=cancelled`,
      },
      { idempotencyKey: `checkout:${order.id}` },
    );

    await db().order.update({ where: { id: order.id }, data: { stripeCheckoutSessionId: checkout.id } });

    if (!checkout.url) throw new Error("Stripe returned no checkout URL");
    return NextResponse.json({ url: checkout.url }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[checkout] stripe session failed for order", order.id, err);
    await db()
      .order.update({ where: { id: order.id }, data: { status: "CANCELLED" } })
      .catch(() => {});
    return jsonError(502, "We couldn't start checkout. Please try again.");
  }
}
