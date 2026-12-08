import "server-only";
import Stripe from "stripe";
import { env } from "./env";

let client: Stripe | undefined;

/**
 * Official Stripe SDK client. Card data never touches our servers: we only
 * create hosted Checkout Sessions and receive signed webhooks.
 */
export function stripe(): Stripe {
  client ??= new Stripe(env("STRIPE_SECRET_KEY"), {
    appInfo: { name: "CastLine & Lure" },
    maxNetworkRetries: 2,
  });
  return client;
}
