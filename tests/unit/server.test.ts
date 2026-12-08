import { test } from "node:test";
import assert from "node:assert/strict";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { shippingFor } from "@/lib/checkout/pricing";

test("rateLimit allows `limit` requests per window, then reports retry-after", () => {
  const key = `unit:${Math.random()}`;
  const opts = { limit: 3, windowMs: 60_000 };
  assert.deepEqual([1, 2, 3].map(() => rateLimit(key, opts).ok), [true, true, true]);
  const blocked = rateLimit(key, opts);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfterSeconds > 0 && blocked.retryAfterSeconds <= 60);
  assert.ok(rateLimit(`${key}:other`, opts).ok, "keys are independent");
});

test("clientIp takes the first x-forwarded-for hop", () => {
  assert.equal(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" })), "1.2.3.4");
  assert.equal(clientIp(new Headers({ "x-real-ip": "5.6.7.8" })), "5.6.7.8");
  assert.equal(clientIp(new Headers()), "unknown");
});

test("shippingFor: flat rate below the threshold, free at or above it and for empty carts", () => {
  process.env.FREE_SHIPPING_THRESHOLD_CENTS = "5000";
  process.env.FLAT_SHIPPING_CENTS = "699";
  assert.equal(shippingFor(4999).shippingCents, 699);
  assert.equal(shippingFor(5000).shippingCents, 0);
  assert.equal(shippingFor(0).shippingCents, 0);
  assert.equal(shippingFor(100).threshold, 5000);
});
