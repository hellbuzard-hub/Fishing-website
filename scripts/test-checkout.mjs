/**
 * End-to-end tests for cart validation, checkout and the Stripe webhook.
 * Runs entirely offline: webhook events are signed locally with a test secret.
 *
 *   1. npm run build
 *   2. STRIPE_SECRET_KEY=sk_test_dummy_not_real STRIPE_WEBHOOK_SECRET=whsec_local_test_secret PORT=3123 npm start
 *   3. npm run test:checkout
 *
 * SAFETY: refuses to run unless DATABASE_URL points at localhost. It creates
 * test orders and briefly changes stock, then cleans up only what it created.
 */
import { config } from "dotenv";
config({ path: ".env.local" });
const DB_URL = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(DB_URL)) {
  console.error("Refusing to run: DATABASE_URL must point at a local database.");
  process.exit(1);
}
const startedAt = new Date();
import Stripe from "stripe";
import pg from "pg";
const B = process.env.TEST_BASE_URL ?? "http://localhost:3123", ORIGIN = { Origin: B };
const db = new pg.Client(DB_URL.replace(/\?.*$/, "")); await db.connect();
const q = async (s, a=[]) => (await db.query(s, a)).rows;
let pass = 0, fail = 0;
const check = (name, cond, extra="") => { if (cond) pass++; else fail++; console.log(`${cond ? "PASS" : "FAIL"}  ${name} ${extra}`); };
const post = (path, body, headers = {}) => fetch(B + path, { method: "POST", headers: { "Content-Type": "application/json", ...ORIGIN, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
const vid = async (sku) => (await q(`select id, stock, "priceCents" from "ProductVariant" where sku=$1`, [sku]))[0];

const braid = await vid("DL8-GRN-20LB-150");   // $19.99
const crank = await vid("RRS-REDCRAW-12");      // $8.49
console.log("braid", braid, "crank", crank);

// ── /api/cart/validate ──
let r = await post("/api/cart/validate", { items: [{ variantId: braid.id, quantity: 2, priceCents: 1 }] });
let j = await r.json();
check("validate: prices come from DB, client price ignored", r.status === 200 && j.lines[0].unitPriceCents === braid.priceCents && j.subtotalCents === braid.priceCents * 2, JSON.stringify({ sub: j.subtotalCents, ship: j.shippingCents }));
check("validate: shipping $6.99 under $50", j.shippingCents === 699);
r = await post("/api/cart/validate", { items: [{ variantId: braid.id, quantity: 2 }, { variantId: braid.id, quantity: 2 }, { variantId: crank.id, quantity: 1 }] }); j = await r.json();
check("validate: duplicate lines merged", j.lines.length === 2 && j.lines.find(l => l.variantId === braid.id).quantity === 4);
check("validate: free shipping at $50+", j.subtotalCents >= 5000 && j.shippingCents === 0, `sub=${j.subtotalCents}`);
r = await post("/api/cart/validate", { items: [{ variantId: braid.id, quantity: 1 }] }, { Origin: "https://evil.example" });
check("validate: cross-origin rejected", r.status === 403);
r = await post("/api/cart/validate", { items: [{ variantId: "x'; drop table--", quantity: 1 }] });
check("validate: malformed id rejected by zod", r.status === 400);
r = await post("/api/cart/validate", { items: [{ variantId: braid.id, quantity: 999 }] });
check("validate: qty > 25 rejected", r.status === 400);
r = await post("/api/cart/validate", "{not json");
check("validate: malformed JSON → 400", r.status === 400);
r = await post("/api/cart/validate", JSON.stringify({ items: [], pad: "x".repeat(20000) }));
check("validate: oversized body → 413", r.status === 413);
r = await fetch(B + "/api/cart/validate", { method: "POST", headers: { ...ORIGIN, "Content-Type": "text/plain" }, body: "{}" });
check("validate: wrong content-type → 415", r.status === 415);

// stock & inactive
await q(`update "ProductVariant" set stock=2 where id=$1`, [crank.id]);
const fake = "c" + "z".repeat(24);
r = await post("/api/cart/validate", { items: [{ variantId: crank.id, quantity: 5 }, { variantId: fake, quantity: 1 }] }); j = await r.json();
check("validate: qty clamped to stock with issue", j.lines[0]?.quantity === 2 && j.issues.some(i => i.kind === "quantity_reduced" && i.available === 2));
check("validate: unknown variant flagged unavailable", j.issues.some(i => i.variantId === fake && i.kind === "unavailable"));

// ── /api/checkout ──
const ordersBefore = +(await q(`select count(*) from "Order"`))[0].count;
r = await post("/api/checkout", { items: [{ variantId: crank.id, quantity: 5 }] }); j = await r.json();
check("checkout: 409 + priced cart when stock changed", r.status === 409 && j.cart?.lines?.[0]?.quantity === 2);
check("checkout: no order written on 409", +(await q(`select count(*) from "Order"`))[0].count === ordersBefore);
await q(`update "ProductVariant" set stock=$2 where id=$1`, [crank.id, crank.stock]);

r = await post("/api/checkout", { items: [{ variantId: braid.id, quantity: 1, unitPriceCents: 1 }] }); j = await r.json();
const last = (await q(`select o.id, o.status, o."totalCents", o."subtotalCents", o."shippingCents", i."unitPriceCents" from "Order" o join "OrderItem" i on i."orderId"=o.id order by o."createdAt" desc limit 1`))[0];
check("checkout: Stripe call fails safely with fake key → 502", r.status === 502, JSON.stringify(j));
check("checkout: order snapshot used DB price, then CANCELLED", last.unitPriceCents === braid.priceCents && last.totalCents === braid.priceCents + 699 && last.status === "CANCELLED", JSON.stringify(last));
r = await post("/api/checkout", { items: [{ variantId: braid.id, quantity: 1 }] }, { Origin: "https://evil.example" });
check("checkout: cross-origin rejected", r.status === 403);

// ── webhook ──
const stripe = new Stripe("sk_test_dummy_not_real");
const SECRET = "whsec_local_test_secret";
const send = async (event, secret = SECRET) => {
  const payload = JSON.stringify(event);
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
  const res = await fetch(B + "/api/webhooks/stripe", { method: "POST", headers: { "stripe-signature": header, "Content-Type": "application/json" }, body: payload });
  return { status: res.status, body: await res.json() };
};
const mkOrder = async (sessionId, variant, qty) => {
  const id = "ctest" + Math.random().toString(36).slice(2, 20).padEnd(18, "0");
  const total = variant.priceCents * qty + (variant.priceCents * qty >= 5000 ? 0 : 699);
  await q(`insert into "Order"(id,status,"stripeCheckoutSessionId","subtotalCents","shippingCents","totalCents","updatedAt") values($1,'PENDING',$2,$3,$4,$5,now())`, [id, sessionId, variant.priceCents*qty, total - variant.priceCents*qty, total]);
  await q(`insert into "OrderItem"(id,"orderId","variantId","productName","variantName",sku,"unitPriceCents",quantity) values($1,$2,$3,'P','V','SKU',$4,$5)`, ["i"+id, id, variant.id, variant.priceCents, qty]);
  return { id, total };
};
const sessionEvent = (evtId, type, sessionId, orderId, amount, extra = {}) => ({
  id: evtId, object: "event", type, api_version: "2026-11-18.endive", created: Math.floor(Date.now()/1000),
  data: { object: { id: sessionId, object: "checkout.session", payment_status: "paid", amount_total: amount, currency: "usd",
    client_reference_id: orderId, metadata: { orderId }, payment_intent: "pi_test_" + orderId,
    customer_details: { email: "angler@example.com" },
    collected_information: { shipping_details: { name: "Test Angler", address: { line1: "1 Dock St", city: "Lakeview", state: "MN", postal_code: "55000", country: "US" } } }, ...extra } },
});

const stockBefore = (await vid("DL8-GRN-20LB-150")).stock;
const o1 = await mkOrder("cs_test_order1aaaaaaaaaaaa", braid, 2);
let w = await send(sessionEvent("evt_test_1", "checkout.session.completed", "cs_test_order1aaaaaaaaaaaa", o1.id, o1.total));
let ord = (await q(`select * from "Order" where id=$1`, [o1.id]))[0];
check("webhook: valid signature → order PAID", w.status === 200 && ord.status === "PAID" && !ord.needsReview, JSON.stringify(w.body));
check("webhook: email + shipping address + PI saved", ord.email === "angler@example.com" && ord.shippingAddress?.address?.city === "Lakeview" && ord.stripePaymentIntentId === "pi_test_" + o1.id);
check("webhook: stock decremented by 2", (await vid("DL8-GRN-20LB-150")).stock === stockBefore - 2);
w = await send(sessionEvent("evt_test_1", "checkout.session.completed", "cs_test_order1aaaaaaaaaaaa", o1.id, o1.total));
check("webhook: duplicate delivery ignored", w.status === 200 && w.body.result === "duplicate" && (await vid("DL8-GRN-20LB-150")).stock === stockBefore - 2);
w = await send(sessionEvent("evt_test_1b", "checkout.session.completed", "cs_test_order1aaaaaaaaaaaa", o1.id, o1.total));
check("webhook: second event for already-paid order doesn't double-decrement", (await vid("DL8-GRN-20LB-150")).stock === stockBefore - 2);

w = await send(sessionEvent("evt_test_bad", "checkout.session.completed", "cs_test_x", o1.id, 1), "whsec_wrong");
check("webhook: bad signature → 400", w.status === 400);
const res = await fetch(B + "/api/webhooks/stripe", { method: "POST", body: "{}" });
check("webhook: missing signature → 400", res.status === 400);
// tampered payload with a valid header for different body
{ const payload = JSON.stringify(sessionEvent("evt_t", "checkout.session.completed", "cs_test_x", o1.id, 1));
  const header = stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET });
  const r2 = await fetch(B + "/api/webhooks/stripe", { method: "POST", headers: { "stripe-signature": header }, body: payload.replace('"amount_total":1', '"amount_total":2') });
  check("webhook: tampered body → 400", r2.status === 400); }

const o2 = await mkOrder("cs_test_order2aaaaaaaaaaaa", braid, 1);
await send(sessionEvent("evt_test_2", "checkout.session.completed", "cs_test_order2aaaaaaaaaaaa", o2.id, 100));
ord = (await q(`select * from "Order" where id=$1`, [o2.id]))[0];
check("webhook: amount mismatch → PAID but flagged for review", ord.status === "PAID" && ord.needsReview && /Amount mismatch/.test(ord.reviewReason), ord.reviewReason);

await q(`update "ProductVariant" set stock=1 where id=$1`, [crank.id]);
const o3 = await mkOrder("cs_test_order3aaaaaaaaaaaa", crank, 3);
await send(sessionEvent("evt_test_3", "checkout.session.completed", "cs_test_order3aaaaaaaaaaaa", o3.id, o3.total));
ord = (await q(`select * from "Order" where id=$1`, [o3.id]))[0];
check("webhook: oversold → flagged, stock never negative", ord.needsReview && /Oversold/.test(ord.reviewReason) && (await vid("RRS-REDCRAW-12")).stock === 1, ord.reviewReason);
await q(`update "ProductVariant" set stock=$2 where id=$1`, [crank.id, crank.stock]);

const o4 = await mkOrder("cs_test_order4aaaaaaaaaaaa", braid, 1);
await send(sessionEvent("evt_test_4", "checkout.session.expired", "cs_test_order4aaaaaaaaaaaa", o4.id, o4.total, { payment_status: "unpaid" }));
check("webhook: session expired → CANCELLED", (await q(`select status from "Order" where id=$1`, [o4.id]))[0].status === "CANCELLED");

const o5 = await mkOrder("cs_test_order5aaaaaaaaaaaa", braid, 1);
await send(sessionEvent("evt_test_5", "checkout.session.completed", "cs_test_order5aaaaaaaaaaaa", o5.id, o5.total, { payment_status: "unpaid" }));
check("webhook: completed-but-unpaid (async method) stays PENDING", (await q(`select status from "Order" where id=$1`, [o5.id]))[0].status === "PENDING");
await send(sessionEvent("evt_test_5b", "checkout.session.async_payment_succeeded", "cs_test_order5aaaaaaaaaaaa", o5.id, o5.total));
check("webhook: async_payment_succeeded → PAID", (await q(`select status from "Order" where id=$1`, [o5.id]))[0].status === "PAID");

await send({ id: "evt_test_6", object: "event", type: "charge.refunded", data: { object: { id: "ch_1", object: "charge", payment_intent: "pi_test_" + o1.id, amount: o1.total, amount_refunded: o1.total, currency: "usd" } } });
check("webhook: full refund → REFUNDED", (await q(`select status from "Order" where id=$1`, [o1.id]))[0].status === "REFUNDED");
w = await send({ id: "evt_test_7", object: "event", type: "customer.created", data: { object: {} } });
check("webhook: unhandled event type → 200 ignored", w.status === 200 && w.body.result === "ignored");

// success page
let html = await (await fetch(B + "/checkout/success?session_id=cs_test_order2aaaaaaaaaaaa")).text();
check("success page: shows confirmed order", /your order is confirmed/.test(html) && html.includes(o2.id.slice(-8).toUpperCase()));
html = await (await fetch(B + "/checkout/success?session_id=cs_test_order5aaaaaaaaaaaa")).text();
check("success page: no address/email leaked", !html.includes("Dock St") && !html.includes("angler@example.com"));
html = await (await fetch(B + "/checkout/success?session_id=<script>")).text();
check("success page: bad session id handled", /find that order/.test(html));

// rate limit (checkout: 10/min; we've used 3)
let codes = [];
for (let i = 0; i < 10; i++) codes.push((await post("/api/checkout", { items: [{ variantId: braid.id, quantity: 1 }] })).status);
check("checkout: rate limited after 10/min → 429", codes.includes(429), codes.join(","));

// cleanup test orders & restore stock
await q(`delete from "Order" where "createdAt" >= $1 or id like 'ctest%'`, [startedAt]); await q(`delete from "StripeEvent" where id like 'evt_test_%'`);
await q(`update "ProductVariant" set stock=$2 where id=$1`, [braid.id, braid.stock]);
console.log(`\n${pass} passed, ${fail} failed`); await db.end(); process.exit(fail ? 1 : 0);
