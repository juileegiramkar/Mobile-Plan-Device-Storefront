# Aster Mobile: plan and device storefront

A full shopping experience for a mobile carrier, built with Next.js, React,
TypeScript, Tailwind CSS and PostgreSQL: plan comparison, a phone catalog with
filters over real specifications for 1,255 phones, promotion banners, a cart
that prices bundles on the server, and checkout with test card payments.

Aster Mobile is a fictional carrier. No real orders are placed, and payments
only run in Stripe's test mode, so no real card is ever charged.

## Features

- **Phone catalog.** 1,255 Android and iOS phones (2018–2021) with real specs
  from an open GSMArena dataset. Filter by brand, price, storage, RAM, 5G, OS,
  screen size, battery and year; search; sort; paginate. Filters live in the
  URL and work without JavaScript (plain GET form).
- **Phone pages.** Color, storage and payment pickers, a plan picker, full
  specifications, live deals and similar phones. The 60 most popular are
  prerendered at build time; the rest render on first request.
- **Link previews.** Open Graph and Twitter card tags on every page, with
  preview images rendered by `next/og`: one for the site and one per phone
  showing its name, price and key specs.
- **Plan comparison.** Four plans, in two layouts (cards and a side-by-side
  table) that are A/B tested.
- **Promotions engine.** Configurable rules stored in Postgres: bundle deals,
  limited-time discounts, bring-your-own-phone credits, multi-line discounts
  and activation offers. Each has zod-validated conditions and rewards,
  start/end dates, priority, stacking rules and an optional feature flag.
  Pricing is a pure function (`src/lib/promotions/engine.ts`) with unit tests.
- **Feature flags.** On/off plus percentage rollouts, bucketed by a stable hash
  of the visitor id. Toggled from `/admin`; cached pages update immediately.
- **A/B test.** The proxy assigns each visitor a sticky plan layout and
  rewrites `/plans` to one of two prerendered pages. Exposures and conversions
  (plan added to cart, order placed) are logged; `/admin` shows conversion
  rates, lift and a two-proportion z-test.
- **Cart and checkout.** Server actions with zod validation. Every price is
  computed on the server from the database; the page never sends totals.
  Orders store a snapshot of what was bought and the promotions applied.
- **Test payments.** Checkout hands over to Stripe's hosted payment page, in
  test mode only. It charges what is due today, or saves the card when that is
  $0. The server asks Stripe for the result before confirming an order; see
  [Payments](#payments).
- **Real-user monitoring.** Each page load sends its LCP, INP, CLS, FCP and
  TTFB to `/api/vitals`, which stores them in Postgres by route and device
  class (no visitor id, IP or user agent). `/admin` shows the 75th percentile
  per page over 28 days, the way Google scores Core Web Vitals. Crawlers and
  automated browsers (tests, Lighthouse) are not counted.

## Stack

Next.js 16 (App Router, Cache Components, Partial Prerendering, Turbopack),
React 19, TypeScript, Tailwind CSS 4, PostgreSQL 17 with Drizzle ORM, zod,
Stripe Checkout, Vitest, Playwright, Lighthouse. Deploys to Vercel with Neon or Vercel Postgres.

## How it is built

**Rendering.** Cache Components (`cacheComponents: true`) makes every page a
static shell, prerendered at build and served from the CDN, with dynamic holes
in `<Suspense>`. Catalog, plan and promotion queries are cached with
`"use cache"`, `cacheLife` and `cacheTag`; admin changes call `updateTag` so
the next request sees them. Only what depends on the request (the cart badge,
search results for a URL, the cart itself) streams in.

**Images.** Product renders are generated at build time (`npm run images`,
sharp) and served through the Next.js image optimizer as AVIF or WebP with
phone-sized breakpoints. The LCP image on each page loads eagerly with
`fetchpriority="high"`; everything below the fold loads lazily. Product grids
use `getImageProps` and a plain `<img>`, so no client component per card.

**Design system.** Colors and shared components (buttons, badges, prices,
cards, form fields) come from the
[Aster design system](https://github.com/juileegiramkar/aster-design-system).
Its packages are not on npm, so they are installed from `vendor/`; see
[Updating the design system](#updating-the-design-system). Tailwind handles
page layout and uses the same design tokens, so `bg-brand` or `text-muted`
always match the components.

**Client JavaScript.** Most components are server components. Client
components are small leaves: the filter form wrapper, the phone configurator,
submit buttons and the exposure beacon. The listing hydrates the filter column
and the results as separate Suspense boundaries, so a tap on a filter does not
wait for 24 product cards to hydrate.

**Proxy.** `src/proxy.ts` runs only on `/plans` and `/admin`: it assigns the
experiment layout and guards the admin with Basic auth. Every other page is
served straight from the cache.

```
src/
  app/                 routes: /, /phones, /phones/[slug], /plans, /deals,
                       /cart, /checkout, /orders/[id], /admin, /api/events,
                       /api/stripe/webhook
  components/          catalog, plans, cart, checkout, promotions, layout
  db/                  Drizzle schema, client, seed data
  lib/
    catalog/           dataset parsing, filters, queries
    promotions/        rule schema, pricing engine, queries
    flags/             flag evaluation and bucketing
    experiments/       layout assignment, event logging, z-test
    cart/ checkout/    server actions, queries, pricing
    payments/          Stripe client, payment page options, order completion
    admin/             auth, queries, actions
  proxy.ts             A/B assignment and admin auth
vendor/                packages of the Aster design system
scripts/               data import, seed, migrations, image generation, perf
e2e/                   Playwright tests
data/                  phone dataset (GPL-3.0, see data/README.md)
```

## Running it locally

Requires Node.js 20.9 or later and Docker (for Postgres).

```bash
npm install
cp .env.example .env.local
npm run db:up        # Postgres 17 on localhost:5433
npm run db:setup     # migrations + seed (phones, plans, promotions, flags)
npm run dev          # http://localhost:3000
```

`/admin` is open in development. Set `ADMIN_PASSWORD` to require Basic auth
(user `admin`); in production it returns 404 without one.

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js dev server, production build, production server |
| `npm run lint` / `typecheck` | ESLint; route type generation and `tsc` |
| `npm test` | Unit tests (Vitest): parsing, filters, pricing engine, flags, experiment stats, admin auth |
| `npm run test:e2e` | Playwright against a production build (run `npm run build` first) |
| `npm run perf -- <label>` | Lighthouse and interaction timings against a running build, saved to `perf/<label>.json` |
| `npm run db:setup` | Apply migrations and seed; `npm run db:seed -- --all` also clears orders and experiment events |
| `npm run db:renew-promotions` | Restart demo deals whose end date has passed, with their original length (runs on every deploy) |
| `npm run data:import` | Rebuild `data/phones.json` from the pinned source dataset |
| `npm run images` | Generate product renders into `public/generated` (runs before dev and build) |

## Payments

Set `STRIPE_SECRET_KEY` to a **test** key (`sk_test_…`, from the
[Stripe Dashboard](https://dashboard.stripe.com/test/apikeys)) to turn on the
card step. Without a key, checkout saves the order and asks for no card. Live
keys are refused: the store logs an error and skips the card step.

Pay with `4242 4242 4242 4242`, any future date and any CVC. Stripe lists
[more test cards](https://docs.stripe.com/testing), such as
`4000 0000 0000 0002`, which is always declined.

1. Placing the order saves it as `pending` and opens Stripe's page. Card
   numbers never reach this app; it stores only the card's brand and last four
   digits.
2. Stripe sends the shopper to `/checkout/complete`. The server asks Stripe
   whether the payment went through, marks the order `complete` and deletes
   the cart.
3. If the shopper cancels, the cart and their details are still there. Trying
   again closes the earlier payment page and reuses the same order.

A shopper can also pay and close the tab before coming back. To complete those
orders too, add a webhook in Stripe for `checkout.session.completed` that
points to `/api/stripe/webhook`, and set its signing secret as
`STRIPE_WEBHOOK_SECRET`.

## Updating the design system

In a clone of
[aster-design-system](https://github.com/juileegiramkar/aster-design-system),
build and pack it into this project:

```bash
npm ci && npm run build:lib
npm pack -w @aster/tokens -w @aster/react --pack-destination ../mobile-plan-device-storefront/vendor
```

Then, here, install the new files and delete the old ones from `vendor/`:

```bash
npm install ./vendor/aster-tokens-<version>.tgz ./vendor/aster-react-<version>.tgz
```

## Tests

- **Unit:** `npm test` covers the parts with logic: dataset parsing, URL
  filters, promotion pricing (stacking, caps, monthly spreading, flags,
  dates), flag bucketing, experiment assignment, the z-test and payment page
  options.
- **End to end:** `npx playwright test` runs on desktop and mobile (Pixel 7)
  viewports: the full checkout from listing to order confirmation, server
  repricing when a plan changes, bring-your-own-phone, checkout validation,
  filters and search, the A/B assignment and admin auth. They run without a
  Stripe key, so the card step is not covered. Use
  `PW_CHANNEL=msedge` or `chrome` to run with an installed browser.

## Performance

Measured with `npm run perf` (Lighthouse mobile preset with 4x CPU slowdown,
median of 5 runs, plus a throttled Playwright pass for interaction latency) on
production builds before and after the optimization work:

| | Before | After |
| --- | ---: | ---: |
| LCP, home and phone listing | 1.96 s | 1.07 s |
| Slowest interaction, filtering the listing (INP proxy) | 400 ms | 128 ms |
| CLS, all pages | 0 | 0 |
| Lighthouse performance score, 5 pages | 96–99 | 97–100 |

These are lab numbers from one machine. Method, every page, and what changed:
[docs/performance.md](docs/performance.md). CI runs the same script on every
push and posts a summary on the workflow run.

Field numbers from real visitors are on `/admin` (see Real-user monitoring
above) and, as an overall score, in Vercel Speed Insights.

## Deploying to Vercel

1. Import the GitHub repo in Vercel (framework: Next.js, settings as
   detected).
2. In the project's **Storage** tab, add a Neon Postgres database and connect
   it to all environments. That sets `DATABASE_URL` (pooled) and
   `DATABASE_URL_UNPOOLED`. To give each preview deployment its own copy of
   the data, turn on Neon's preview branching.
3. Optionally set `ADMIN_PASSWORD` (enables `/admin`, user `admin`) and
   `PLAN_LAYOUT_EXPERIMENT` (`on`, `off`, `cards` or `table`). For the card
   step, set `STRIPE_SECRET_KEY` (see [Payments](#payments)) for Production
   only: the end-to-end tests place orders on previews without a card.
4. Deploy. `vercel.json` runs `npm run db:deploy` before every build: it
   applies migrations and seeds the catalog only when the database is empty,
   so admin changes survive redeploys. It then restarts any seeded
   limited-time deal that has ended (the flash sale runs 10 days, the 5G
   bundle 30), so the demo always has its deals running. Between deploys a
   deal can still end; the next deploy brings it back.
5. Every pull request then gets a preview deployment. When it is ready,
   Vercel sends a `vercel.deployment.success` repository dispatch event and
   `.github/workflows/preview-e2e.yml` runs the Playwright suite against the
   preview URL. The result appears on the pull request as the
   "E2E on Vercel preview" status.
   - Previews sit behind Vercel Authentication by default. Generate a secret
     under **Settings → Deployment Protection → Protection Bypass for
     Automation** and save it as the `VERCEL_AUTOMATION_BYPASS_SECRET`
     repository secret (`gh secret set VERCEL_AUTOMATION_BYPASS_SECRET`).
   - The suite places test orders, so turn on Neon's preview branching to keep
     them, and each preview's migrations, out of the production database.

## Working on it

Issues use the templates in `.github/ISSUE_TEMPLATE`; pull requests use
`.github/pull_request_template.md`. CI (`.github/workflows/ci.yml`) runs lint,
type checks and unit tests, the Playwright suite against a production build
with a real Postgres service, and the lab performance check. Protect `main` by
requiring the `checks` and `e2e` jobs.

## License

Code: MIT (see `LICENSE`). Phone data in `data/`: GPL-3.0, derived from
[ilyasozkurt/mobilephone-brands-and-models](https://github.com/ilyasozkurt/mobilephone-brands-and-models);
see `data/README.md`.
