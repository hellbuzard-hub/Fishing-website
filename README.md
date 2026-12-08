# CastLine & Lure

Online store for fishing line and bait, built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Prisma 7 on PostgreSQL, Auth.js v5 and Stripe Checkout.

## Status

| Step | Scope | State |
| --- | --- | --- |
| 1 | Project setup, Tailwind theme, security headers and CSP | ✅ done |
| 2 | Database schema, migration and seed data | ✅ done |
| 3 | Storefront: hero, Gear Finder, product grid, PDP, slide-out cart | ✅ done |
| 4 | Cart validation API, Stripe Checkout, webhook | ✅ done; tested offline, needs real Stripe test keys for a live run |
| 5 | Protected `/admin` inventory and orders dashboard, customer login/register | ✅ done |

## Folder structure

```
.
├── prisma/
│   ├── schema.prisma          # User, Product, ProductVariant, Order, OrderItem, StripeEvent
│   ├── migrations/            # SQL migrations (init adds CHECK constraints)
│   ├── data/products.ts       # seed catalog: 21 products, 87 variants
│   └── seed.ts                # idempotent seed; creates the first admin from env
├── prisma.config.ts           # Prisma CLI config (reads .env.local)
├── scripts/generate-art.ts    # makes the self-hosted product SVGs and topo textures
├── scripts/test-checkout.mjs  # 36 offline API/webhook tests (local DB only)
├── docs/pricing-and-suppliers.md  # supplier shortlist, competitor prices, margins
├── public/
│   ├── products/              # <slug>-1.svg (main image) and <slug>-2.svg (hover image)
│   └── textures/              # topographic background patterns
├── next.config.ts             # CSP and security headers, SRI
└── src/
    ├── proxy.ts               # Auth.js gate for /admin, /api/admin and /account
    ├── auth.config.ts         # JWT/session callbacks and role check (no DB access)
    ├── auth.ts                # Credentials provider: bcrypt, rate limiting, timing-safe
    ├── types/next-auth.d.ts   # adds `role` to the session type
    ├── generated/prisma/      # generated Prisma client (gitignored)
    ├── components/
    │   ├── cart/                  # localStorage cart store, context, slide-out drawer
    │   ├── product/               # card, quick view, variant selector, gallery, purchase panel
    │   ├── shop/gear-finder.tsx   # filter sidebar (desktop) and bottom sheet (mobile)
    │   ├── home/                  # hero, quick finder
    │   └── layout/                # header, mobile bottom nav, footer, logo
    ├── lib/
    │   ├── checkout/pricing.ts    # the only place prices and shipping are computed
    │   ├── checkout/fulfillment.ts# applies Stripe events exactly once
    │   ├── http.ts                # same-origin check, size-capped zod JSON parsing
    │   ├── data/catalog.ts        # cached catalog queries ("use cache" + "catalog" tag)
    │   ├── variants.ts            # variant axes (color, lb test, weight) and selection logic
    │   ├── env.ts             # zod-validated server env, read on first use
    │   ├── db.ts              # Prisma client singleton (pg driver adapter)
    │   ├── stripe.ts          # Stripe SDK client (server only)
    │   ├── rate-limit.ts      # fixed-window limiter with presets for auth and checkout
    │   ├── auth-guards.ts     # requireAdmin(), requireUser(), getAdminSession()
    │   ├── catalog.ts         # categories, species, water clarity, labels
    │   ├── money.ts           # currency formatting from cents
    │   └── validation/        # zod schemas for client and server
    └── app/
        ├── api/auth/[...nextauth]/route.ts
        ├── (store)/                  # storefront layout: header, bottom nav, cart drawer
        │   ├── page.tsx              # hero, two-tap quick finder, categories, featured
        │   ├── template.tsx          # page-enter transition
        │   ├── shop/page.tsx         # Gear Finder: URL-driven filters and results
        │   └── products/[slug]/      # product page, prerendered for every product
        │
        │   └── checkout/success/     # order confirmation (looked up by Stripe session id)
        ├── api/cart/validate/        # re-prices the cart from the DB (bag calls it on open)
        ├── api/checkout/             # server-priced Stripe Checkout Session (rate limited)
        ├── api/webhooks/stripe/      # signature-verified, idempotent order fulfillment
        ├── (store)/account/          # login, register, order history, sign out (server actions)
        ├── sitemap.ts, robots.ts     # storefront URLs; /admin, /account, /checkout and /api disallowed
        ├── forbidden.tsx             # 403 page for signed-in users who aren't admins
        └── admin/                    # back office: requireAdmin() on every page and action
            ├── page.tsx              # dashboard: revenue, ready to ship, needs review, low stock
            ├── actions.ts            # saveProduct, markOrderFulfilled, resolveOrderReview
            ├── products/             # inventory list with search, new and edit forms
            └── orders/               # filterable order list and order detail
```

## Security model

- **RBAC.** Each user has a `role` (`CUSTOMER` or `ADMIN`) that is carried in a signed JWT. `proxy.ts` blocks `/admin` for anyone who isn't an admin. Every admin page, server action and API route also calls `requireAdmin()` or `getAdminSession()`, so a mistake in the proxy matcher can't expose them.
- **Validation.** Every input goes through a zod schema in `src/lib/validation`. Free text is stripped of control characters and `<` and `>`. Image URLs must be same-origin paths (for example `/products/x.svg`), which matches the CSP's `img-src 'self'`. Post-login redirects are reduced to a same-origin path, so `callbackUrl` can't be used as an open redirect. All queries go through Prisma, which parameterises them; never use `$queryRawUnsafe`.
- **Payments.** The browser sends only `variantId` and `quantity`. The server reads prices from `ProductVariant.priceCents`. Payment happens on Stripe's hosted Checkout page, so card data never reaches this server. Webhooks are verified with `stripe.webhooks.constructEvent`, and the `StripeEvent` table stops a resent event from being processed twice.
- **Checkout flow.** `/api/checkout` re-prices the cart and returns 409 with the updated bag if anything changed. Otherwise it saves a `PENDING` order snapshot and creates the Checkout Session with an idempotency key. The webhook marks the order `PAID` only after a verified `checkout.session.completed` (or `async_payment_succeeded`). It reduces stock with a conditional update so stock can't go negative, and if the amount charged doesn't match the order or an item is oversold, it marks the order `needsReview` instead of failing quietly.
- **CSRF.** JSON endpoints that use cookies require a same-origin `Origin` header. The webhook has no such check because its signature serves as authentication.
- **Database constraints.** `CHECK` constraints reject negative stock, prices below one cent, and empty order quantities.
- **Rate limits.** Login allows 5 attempts per minute, counted separately per IP and per email; registration allows 5 per minute per IP. Checkout allows 10 requests per minute. The current store is in memory, so on serverless or multi-instance hosting, replace it with Redis or Upstash.
- **Headers.** `next.config.ts` sets a strict CSP (no third-party script origins, `frame-ancestors 'none'`, `object-src 'none'`), HSTS, nosniff, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`, and turns on SRI hashes for scripts. See the comment there for moving to nonce-based CSP.
- **Login hardening.** A missing user gets the same bcrypt comparison as a wrong password, so response times don't reveal which emails have accounts.
- **Admin writes.** Server actions are public POST endpoints, so each admin action calls `requireAdmin()` itself; replaying an admin action with a customer's cookies, or none, changes nothing (covered by the end-to-end test). Product saves run in one transaction, check that every submitted variant id belongs to that product, and refuse duplicate slugs and SKUs. A removed variant that has been ordered is hidden instead of deleted. "Mark as shipped" only moves `PAID` orders, so a refund that arrives at the same moment wins.
- **Accounts.** Self-registration always creates a `CUSTOMER`; the role is never read from the form. A duplicate email gets a neutral message.
- **Secrets.** Secrets are read from `.env.local` only and validated by `src/lib/env.ts`. A missing secret makes the request that needs it fail immediately with an error.

## Getting started

```bash
npm install                      # also runs prisma generate
cp .env.example .env.local       # fill in DATABASE_URL, AUTH_SECRET, Stripe keys, seed admin
npm run db:migrate               # apply migrations
npm run db:seed                  # load the catalog and create the admin user
npm run dev
```

Other scripts: `npm run art` rebuilds the product SVGs, `npm run db:studio` opens Prisma Studio, `npm run typecheck` generates route types and runs the TypeScript compiler, and `npm run lint` runs ESLint.

### Tests

| Command | What it covers | Needs |
| --- | --- | --- |
| `npm run test:unit` | zod schemas, the redirect guard, the cart reducer, variant selection, rate limiting and shipping rules (Node's built-in test runner) | nothing |
| `npm run test:checkout` | 36 API and webhook checks: server-side pricing, 409 on changed carts, signature checks, idempotency, oversell and refund handling | a running server and a local database |
| `npm run test:e2e` | 28 browser checks of accounts and the back office, including replaying an admin action without admin rights | the same, plus Playwright with Chromium |

For the last two, build and start the server with fake Stripe keys first: `STRIPE_SECRET_KEY=sk_test_dummy_not_real STRIPE_WEBHOOK_SECRET=whsec_local_test_secret PORT=3123 npm start`. Both refuse to run against a non-local `DATABASE_URL` and delete only the rows they create.

**CI.** `.github/workflows/ci.yml` runs on every push and pull request. It starts Postgres 16, migrates and seeds it, then runs lint, typecheck, unit tests and the build, then both server test suites. It uses throwaway credentials and fake Stripe keys; no repository secrets are needed.

### Accounts and the back office (step 5)

- Sign in at `/account/login` with the seeded admin (`SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`), then open `/admin`. To make another user an admin, change their `role` to `ADMIN` in Prisma Studio.
- Customers register at `/account/register`. `/account` lists their paid, shipped and refunded orders. Orders link to an account when the shopper is signed in at checkout.
- **Inventory.** Edit details, categories, species and water clarity, image paths, and a table of variants (SKU, price, stock, lb test, yards, ounces, color). New products start hidden. Saving expires the `catalog` cache tag with `updateTag`, so the storefront shows the change on the next request.
- **Orders.** Filter by to ship, needs review, shipped, refunded, unpaid or cancelled, and search by email or order number. An order page shows items, totals, the shipping address and a timeline. From there you can mark it shipped or resolve a review flag; the resolution is appended to the review note with the admin's email and time. Refunds are made in the Stripe Dashboard, and the `charge.refunded` webhook updates the order.

### Stripe setup (step 4)

1. Put your test keys in `.env.local`: `STRIPE_SECRET_KEY=sk_test_…`.
2. Forward webhooks locally with `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and copy the `whsec_…` it prints into `STRIPE_WEBHOOK_SECRET`.
3. In production, add a Dashboard webhook endpoint for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `charge.refunded`.
4. Pay with test card `4242 4242 4242 4242`.

Sales tax isn't calculated yet. Turn on Stripe Tax and add `automatic_tax: { enabled: true }` in `api/checkout` once your tax registrations are set up.

### Known limitations

- **The first request for an unknown product URL returns 200.** It shows the not-found page and carries `noindex`, and later requests return 404. This is a side effect of Partial Prerendering serving the app shell first.
- **Rate limits are kept in memory per server instance.** Use Redis or Upstash when running multiple instances.
- **One stale view after a cold start.** If a product page hasn't been requested since the server started, the first request after an admin edit can still get the build-time copy; the next request is fresh. Checkout always reprices from the database, so this never affects what a customer pays.
- **Signed-in customers who open `/admin` are sent to the login page** (the proxy's response), so they can switch to an admin account. `forbidden.tsx` is the fallback if the proxy is ever bypassed.
- **No password reset or email verification yet.** These need an email provider.

**Builds need the database.** Product pages and the home page are prerendered at build time from Postgres, so `DATABASE_URL` must be reachable when `npm run build` runs. Catalog data is cached for up to an hour; admin saves expire the `catalog` cache tag immediately.

**Supabase.** Use the pooled connection string as `DATABASE_URL`. Auth is handled by Auth.js, so Supabase serves only as Postgres.
