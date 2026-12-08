# CastLine & Lure

Online store for fishing line and bait, built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Prisma 7 on PostgreSQL, Auth.js v5 and Stripe Checkout.

## Status

| Step | Scope | State |
| --- | --- | --- |
| 1 | Project setup, Tailwind theme, security headers and CSP | ✅ done |
| 2 | Database schema, migration and seed data | ✅ done |
| 3 | Storefront: hero, Gear Finder, product grid, PDP, slide-out cart | ✅ done |
| 4 | Cart validation API, Stripe Checkout, webhook | ✅ done; tested offline, needs real Stripe test keys for a live run |
| 5 | Protected `/admin` inventory and orders dashboard, customer login/register | ⏳ next |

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
        │
        │  ── coming in step 5 ──
        ├── (store)/account/          # login, register, order history
        └── admin/                    # inventory CRUD and orders (requireAdmin on every page)
```

## Security model

- **RBAC.** Each user has a `role` (`CUSTOMER` or `ADMIN`) that is carried in a signed JWT. `proxy.ts` blocks `/admin` for anyone who isn't an admin. Every admin page, server action and API route also calls `requireAdmin()` or `getAdminSession()`, so a mistake in the proxy matcher can't expose them.
- **Validation.** Every input goes through a zod schema in `src/lib/validation`. Free text is stripped of control characters and `<` and `>`. Image URLs must be same-origin paths or `https:` URLs. All queries go through Prisma, which parameterises them; never use `$queryRawUnsafe`.
- **Payments.** The browser sends only `variantId` and `quantity`. The server reads prices from `ProductVariant.priceCents`. Payment happens on Stripe's hosted Checkout page, so card data never reaches this server. Webhooks are verified with `stripe.webhooks.constructEvent`, and the `StripeEvent` table stops a resent event from being processed twice.
- **Checkout flow.** `/api/checkout` re-prices the cart and returns 409 with the updated bag if anything changed. Otherwise it saves a `PENDING` order snapshot and creates the Checkout Session with an idempotency key. The webhook marks the order `PAID` only after a verified `checkout.session.completed` (or `async_payment_succeeded`). It reduces stock with a conditional update so stock can't go negative, and if the amount charged doesn't match the order or an item is oversold, it marks the order `needsReview` instead of failing quietly.
- **CSRF.** JSON endpoints that use cookies require a same-origin `Origin` header. The webhook has no such check because its signature serves as authentication.
- **Database constraints.** `CHECK` constraints reject negative stock, prices below one cent, and empty order quantities.
- **Rate limits.** Login allows 5 attempts per minute, counted separately per IP and per email. Checkout allows 10 requests per minute. The current store is in memory, so on serverless or multi-instance hosting, replace it with Redis or Upstash.
- **Headers.** `next.config.ts` sets a strict CSP (no third-party script origins, `frame-ancestors 'none'`, `object-src 'none'`), HSTS, nosniff, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`, and turns on SRI hashes for scripts. See the comment there for moving to nonce-based CSP.
- **Login hardening.** A missing user gets the same bcrypt comparison as a wrong password, so response times don't reveal which emails have accounts.
- **Secrets.** Secrets are read from `.env.local` only and validated by `src/lib/env.ts`. A missing secret makes the request that needs it fail immediately with an error.

## Getting started

```bash
npm install                      # also runs prisma generate
cp .env.example .env.local       # fill in DATABASE_URL, AUTH_SECRET, Stripe keys, seed admin
npm run db:migrate               # apply migrations
npm run db:seed                  # load the catalog and create the admin user
npm run dev
```

Other scripts: `npm run art` rebuilds the product SVGs, `npm run db:studio` opens Prisma Studio, `npm run typecheck` runs the TypeScript compiler, and `npm run lint` runs ESLint.

### Stripe setup (step 4)

1. Put your test keys in `.env.local`: `STRIPE_SECRET_KEY=sk_test_…`.
2. Forward webhooks locally with `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and copy the `whsec_…` it prints into `STRIPE_WEBHOOK_SECRET`.
3. In production, add a Dashboard webhook endpoint for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `charge.refunded`.
4. Pay with test card `4242 4242 4242 4242`.

Sales tax isn't calculated yet. Turn on Stripe Tax and add `automatic_tax: { enabled: true }` in `api/checkout` once your tax registrations are set up.

### Known limitations

- **The first request for an unknown product URL returns 200.** It shows the not-found page and carries `noindex`, and later requests return 404. This is a side effect of Partial Prerendering serving the app shell first.
- **Rate limits are kept in memory per server instance.** Use Redis or Upstash when running multiple instances.
- **The Account link leads to a missing page until step 5** (login, register and order history).

**Builds need the database.** Product pages and the home page are prerendered at build time from Postgres, so `DATABASE_URL` must be reachable when `npm run build` runs. Catalog data is cached for up to an hour; the admin dashboard will invalidate the `catalog` cache tag whenever inventory changes.

**Supabase.** Use the pooled connection string as `DATABASE_URL`. Auth is handled by Auth.js, so Supabase serves only as Postgres.
