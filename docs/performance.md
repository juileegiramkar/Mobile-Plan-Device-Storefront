# Performance

Lab measurements of production builds, taken back to back on the same machine,
before and after the optimization work in this repository. Raw results are in
[`perf/before.json`](../perf/before.json) and [`perf/after.json`](../perf/after.json).

## How it was measured

`npm run perf -- <label>` (see [`scripts/perf.ts`](../scripts/perf.ts)) against
`npm run build && npm run start` with the seeded local database:

- **Lighthouse 13, mobile preset**: emulated mid-range phone on slow 4G with
  Lighthouse's default 4x CPU slowdown. Five runs per page; the table shows
  the median.
- **Interaction latency (INP proxy)**: Lighthouse cannot measure INP during a
  page load, so a Playwright pass on a 412 px touch viewport with the same 4x
  CPU slowdown opens the filter panel and applies two filters on `/phones`,
  and picks colors, storage and payment on a phone page. It records the
  slowest interaction (input to next paint), as INP does for a short session.
  Three sessions; median shown.
- Host Lighthouse `benchmarkIndex` was about 3,000 for both runs, the range the
  4x default is calibrated for. On a slower or busy machine (one earlier
  session measured about 450) the same builds show 3 to 5 times more blocking
  time, so compare runs only when their `benchmarkIndex` is similar.

These are lab numbers. After deploying, check field data (Vercel Speed
Insights or PageSpeed Insights on the production URL) before quoting Core Web
Vitals for real users.

## Results

Before: commit `93c214e`. After: the commit that adds this file.

| Page | LCP before | LCP after | Score before | Score after | TBT before | TBT after | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 1.96 s | **1.07 s** | 99 | 100 | 39 ms | 65 ms | 0 → 0 |
| Phone listing | 1.97 s | **1.07 s** | 99 | 98 | 41 ms | 72 ms | 0 → 0 |
| Filtered listing | 1.99 s | **1.07 s** | 99 | 97 | 64 ms | 129 ms | 0 → 0 |
| Phone detail | 1.17 s | 1.07 s | 99 | 99 | 102 ms | 106 ms | 0 → 0 |
| Plans | 0.78 s | 0.77 s | 96 | 100 | 245 ms | 41 ms | 0 → 0 |

| Interaction (4x CPU) | Before | After |
| --- | ---: | ---: |
| Open filters and apply two filters on `/phones` | 400 ms | **128 ms** |
| Configure a phone (color, storage, payment) | 56 ms | 72 ms |

What moved:

- **LCP on image-led pages: about 2.0 s to 1.1 s.** The largest element on the
  home page and the listings is an image that was lazy-loaded with no fetch
  priority, so the browser found it late.
- **Slowest interaction on the listing: 400 ms to 128 ms** (from "poor" to
  "good" against the 200 ms INP threshold). Tapping a filter forced React to
  hydrate the whole listing synchronously, and every click re-rendered all
  ~60 filter inputs to show a pending state.
- **CLS was already 0** and stayed there: every image has intrinsic
  dimensions and skeletons match the final layout.
- Scores were already high on this machine and stay at 97 to 100. Blocking
  time moved within noise (the Plans baseline ran while the host's benchmark
  briefly dropped to about 1,000); every page stays under 200 ms TBT.

## What changed

- **LCP images load first.** The home hero uses `preload`, `loading="eager"`
  and `fetchPriority="high"`; the first two cards on a listing get
  `fetchpriority="high"`, the first four load eagerly, and the rest stay lazy.
- **Smaller images.** The image optimizer serves AVIF (WebP fallback) at
  quality 60 with phone-first breakpoints (390–1600 px instead of up to
  3840 px). A card image on a phone is about 4 KB. Optimized images are
  cached for 30 days.
- **No client component per product card.** Cards use `getImageProps` and a
  plain `<img>` instead of `<Image>`, so a 24-card grid adds no client
  components to hydrate.
- **Separate hydration boundaries.** The filter column and the results on
  `/phones` are separate `<Suspense>` boundaries, so React hydrates them
  independently and an early tap on a filter only waits for the filter panel.
- **Thin client boundary for filters.** The filter fieldsets are server
  components inside a small client `FilterForm`; the pending state re-renders
  only the form element, not every checkbox.

Already in place before this work, and kept: static shells for every page
(Cache Components and Partial Prerendering) served from the CDN, cached
catalog and promotion queries, streaming of request-specific parts through
`<Suspense>`, a proxy limited to `/plans` and `/admin`, and self-hosted fonts.

## Regression: streamed results painted late

After the move to the design system, CI measured LCP at about 2.0 s on
`/phones` and the filtered listing in every run (1.07 s before), and the
phone page flipped between 1.07 s and 1.9 s. CI only printed the numbers, so
nothing failed.

The cause was older than the design system; its larger phone tile only made
it show every time. On these pages the results are request-specific, so they
stream inside a `<Suspense>` boundary after the static shell. React reveals a
boundary that arrives after the first paint in batches, at most every 300 ms,
so the first phone image painted about 500 ms after it had loaded. Lighthouse
then counts the JavaScript, hydration and link prefetches that finished
before that late paint, and its simulated LCP jumps by about 0.9 s. It was a
race: whenever the results arrived before the first paint, LCP matched FCP.
Before the design system, a paragraph painted with the shell was often the
LCP element on a phone screen (about 22,000 px², against 19,900 px² for the
first phone image); the new tile's image is larger, so LCP waited for the
results. The late swap from skeleton to results could also shift the page:
some CI runs measured CLS 0.497 on the filtered listing.

**Fix:** the listing and phone pages render
`<link rel="expect" href="#…" blocking="render">` (React hoists it into
`<head>`), pointing at a marker at the end of the streamed content
(`src/components/layout/first-paint.tsx`). The first paint waits until the
content is parsed (the server sends it within about 100 ms of the shell), so
React reveals it in the first frame and the skeleton no longer flashes.
Supported in Chrome and Edge 124+, Safari 18.2+ and Firefox 162+; other
browsers ignore it and behave as before.

| Page (local, median of 5) | LCP before fix | LCP after fix |
| --- | ---: | ---: |
| Phone listing | 2.09 s | **1.14 s** |
| Filtered listing | 2.10 s | **1.09 s** |
| Phone detail | 1.08 s | 1.07 s |
| Home | 1.09 s | 1.10 s |
| Plans | 0.94 s | 0.92 s |

CI now fails the perf job when any page's LCP is over 1.5 s, CLS over 0.1 or
the slowest interaction over 200 ms (`scripts/perf-budget.mjs`).

## Tried and reverted

- **`experimental.inlineCss`.** It removes the stylesheet request, but Next.js
  also copies the 40 KB stylesheet into the inline RSC payload, so every HTML
  response grew and FCP got worse on all five pages in a test run. Left off.

## Field data

Lab numbers say what a page can do on one machine; field numbers say what
visitors actually get. Two sources:

- **`/admin`, Real-user Core Web Vitals.** The site's own recorder
  (`src/components/vitals/vitals-reporter.tsx`) sends every page load's LCP,
  INP, CLS, FCP and TTFB to `/api/vitals`. The dashboard shows the 75th
  percentile per route and per device class over 28 days, with sample counts.
  Treat cells with fewer than about 50 samples as noisy.
- **Vercel Speed Insights.** On the free tier it shows one overall Real
  Experience Score rather than each metric.

Both count real browsers only. Generating traffic with scripts or headless
browsers would only turn lab data into fake field data, so the recorder and
the endpoint drop automated browsers and crawlers.
