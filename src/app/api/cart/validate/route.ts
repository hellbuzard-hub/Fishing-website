import { NextResponse } from "next/server";
import { priceCart } from "@/lib/checkout/pricing";
import { cartSchema } from "@/lib/validation";
import { LIMITS } from "@/lib/rate-limit";
import { isSameOrigin, jsonError, limitByIp, readJson, tooManyRequests } from "@/lib/http";

/**
 * Re-prices a cart against the database. The cart drawer calls this when it
 * opens so displayed prices/stock always match what checkout will charge.
 */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return jsonError(403, "Forbidden");
  const rl = limitByIp(req, "cart-validate", LIMITS.cartValidate);
  if (!rl.ok) return tooManyRequests(rl);

  const body = await readJson(req, cartSchema);
  if (!body.ok) return body.response;

  try {
    const priced = await priceCart(body.data);
    return NextResponse.json(priced, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[cart/validate] failed", err);
    return jsonError(500, "Could not validate cart");
  }
}
