/**
 * Lab performance check against a running production build.
 *
 *   npm run build && npm run start   # in another terminal
 *   npm run perf -- before            # writes perf/before.json
 *
 * Lighthouse (mobile preset: emulated mid-range phone on slow 4G) measures
 * LCP, CLS, TBT and the performance score. Each page runs RUNS times and the
 * median is kept. Lighthouse cannot measure INP during a page load, so a
 * Playwright pass with the same CPU slowdown clicks through real interactions
 * (opening and applying filters, picking color and storage) and records the
 * slowest one, which is how INP is defined for a short session. That pass
 * repeats three times and keeps the median.
 *
 * CPU_SLOWDOWN (default 4, Lighthouse's own default) is calibrated for a fast
 * desktop (Lighthouse benchmarkIndex around 1,500+). On a slower machine 4x
 * overstates main-thread costs, so the script prints the host's
 * benchmarkIndex; scale the multiplier down accordingly (benchmarkIndex/375).
 *
 * Env: BASE_URL (default http://localhost:3000), RUNS (default 5),
 * CPU_SLOWDOWN, SAVE_REPORTS=1 (keep full Lighthouse JSON in
 * .cache/lighthouse), PW_CHANNEL (e.g. "msedge" to use an installed browser
 * instead of Playwright's Chromium).
 */
import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { promisify } from "node:util";
import { chromium, type Page } from "@playwright/test";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const RUNS = Number(process.env.RUNS ?? 5);
const CPU_SLOWDOWN = Number(process.env.CPU_SLOWDOWN ?? 4);
const CHANNEL = process.env.PW_CHANNEL || undefined;
const label = process.argv[2] ?? "latest";
// Lighthouse runs through its CLI: bundling it into this script breaks the
// functions it serializes into the page.
const LIGHTHOUSE_CLI = createRequire(import.meta.url).resolve("lighthouse/cli/index.js");
const run = promisify(execFile);

const PAGES = [
  { name: "Home", path: "/" },
  { name: "Phone listing", path: "/phones" },
  { name: "Filtered listing", path: "/phones?brand=samsung&5g=1" },
  { name: "Phone detail", path: "/phones/samsung-galaxy-s21-ultra-5g" },
  { name: "Plans", path: "/plans" },
];

type LabResult = { score: number; lcpMs: number; fcpMs: number; cls: number; tbtMs: number; benchmarkIndex: number };

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

async function runLighthouse(url: string, port: number, reportName: string): Promise<LabResult> {
  const { stdout } = await run(
    process.execPath,
    [
      LIGHTHOUSE_CLI,
      url,
      `--port=${port}`,
      "--only-categories=performance",
      `--throttling.cpuSlowdownMultiplier=${CPU_SLOWDOWN}`,
      "--output=json",
      "--output-path=stdout",
      "--quiet",
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  if (process.env.SAVE_REPORTS) {
    mkdirSync(".cache/lighthouse", { recursive: true });
    writeFileSync(`.cache/lighthouse/${reportName}.json`, stdout);
  }
  const lhr = JSON.parse(stdout) as {
    categories: { performance: { score: number | null } };
    audits: Record<string, { numericValue?: number }>;
    environment: { benchmarkIndex: number };
  };
  const audit = (id: string) => lhr.audits[id]?.numericValue ?? NaN;
  return {
    score: Math.round((lhr.categories.performance.score ?? 0) * 100),
    lcpMs: Math.round(audit("largest-contentful-paint")),
    fcpMs: Math.round(audit("first-contentful-paint")),
    cls: Number(audit("cumulative-layout-shift").toFixed(3)),
    tbtMs: Math.round(audit("total-blocking-time")),
    benchmarkIndex: Math.round(lhr.environment.benchmarkIndex),
  };
}

/** Load each page once so server and image caches are warm (steady state). */
async function warmUp() {
  const browser = await chromium.launch({ channel: CHANNEL });
  const context = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75 });
  const page = await context.newPage();
  for (const { path } of PAGES) await page.goto(BASE_URL + path, { waitUntil: "networkidle" });
  await browser.close();
}

async function lab() {
  await warmUp();
  // Lighthouse gets a browser of its own to drive over the debugging port.
  const port = 9333;
  const browser = await chromium.launch({ channel: CHANNEL, args: [`--remote-debugging-port=${port}`] });
  const results: Record<string, LabResult & { scores: number[] }> = {};
  try {
    for (const page of PAGES) {
      const url = BASE_URL + page.path;
      const runs: LabResult[] = [];
      for (let i = 0; i < RUNS; i++) runs.push(await runLighthouse(url, port, page.name.toLowerCase().replaceAll(" ", "-")));
      const pick = (key: keyof LabResult) => median(runs.map((r) => r[key]));
      const result = {
        score: pick("score"),
        lcpMs: pick("lcpMs"),
        fcpMs: pick("fcpMs"),
        cls: pick("cls"),
        tbtMs: pick("tbtMs"),
        benchmarkIndex: pick("benchmarkIndex"),
        scores: runs.map((r) => r.score),
      };
      results[page.name] = result;
      console.log(
        `${page.name.padEnd(18)} score ${result.score}  LCP ${result.lcpMs} ms  FCP ${result.fcpMs} ms  CLS ${result.cls}  TBT ${result.tbtMs} ms  (runs ${result.scores.join(", ")})`,
      );
    }
  } finally {
    await browser.close();
  }
  return results;
}

/** Slowest interaction (event duration up to the next paint), like INP. */
async function slowestInteraction(page: Page, interact: () => Promise<void>) {
  await page.evaluate(() => {
    const w = window as unknown as { __slowest: number };
    w.__slowest = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEventTiming & { interactionId?: number })[]) {
        if (entry.interactionId) w.__slowest = Math.max(w.__slowest, entry.duration);
      }
    }).observe({ type: "event", durationThreshold: 16, buffered: true } as PerformanceObserverInit);
  });
  await interact();
  await page.waitForTimeout(1000);
  return page.evaluate(() => (window as unknown as { __slowest: number }).__slowest);
}

async function interactionSession() {
  const browser = await chromium.launch({ channel: CHANNEL });
  const context = await browser.newContext({ viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN });
  try {
    await page.goto(`${BASE_URL}/phones`, { waitUntil: "networkidle" });
    const filters = await slowestInteraction(page, async () => {
      await page.locator(`label[for="show-filters"]`).tap();
      await page.getByRole("checkbox", { name: /^Samsung/ }).check();
      await page.waitForURL(/brand=samsung/);
      await page.getByRole("checkbox", { name: "5G only" }).check();
      await page.waitForURL(/5g=1/);
    });

    await page.goto(`${BASE_URL}/phones/samsung-galaxy-s21-ultra-5g`, { waitUntil: "networkidle" });
    const configure = await slowestInteraction(page, async () => {
      for (const radio of await page.locator('input[type="radio"]').all()) {
        if (await radio.isVisible()) await radio.check({ force: true });
      }
    });
    return { filters, configure };
  } finally {
    await browser.close();
  }
}

async function interactions() {
  const sessions = [];
  for (let i = 0; i < 3; i++) sessions.push(await interactionSession());
  const out = {
    "Filter listing": Math.round(median(sessions.map((s) => s.filters))),
    "Configure phone": Math.round(median(sessions.map((s) => s.configure))),
  };
  for (const [name, ms] of Object.entries(out)) console.log(`${name.padEnd(18)} slowest interaction ${ms} ms`);
  return out;
}

async function main() {
  console.log(`Measuring ${BASE_URL}: ${RUNS} Lighthouse runs per page, mobile preset, ${CPU_SLOWDOWN}x CPU slowdown\n`);
  const pages = await lab();
  console.log();
  const inp = await interactions();
  const benchmarkIndex = median(Object.values(pages).map((p) => p.benchmarkIndex));
  console.log(`\nHost benchmarkIndex ${benchmarkIndex}`);
  mkdirSync("perf", { recursive: true });
  const file = `perf/${label}.json`;
  writeFileSync(
    file,
    JSON.stringify(
      { measuredAt: new Date().toISOString(), baseUrl: BASE_URL, runs: RUNS, cpuSlowdown: CPU_SLOWDOWN, benchmarkIndex, pages, interactions: inp },
      null,
      2,
    ) + "\n",
  );
  console.log(`Saved ${file}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
