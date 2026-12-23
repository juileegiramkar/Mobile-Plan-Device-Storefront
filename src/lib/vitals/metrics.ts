/**
 * Shared by the browser reporter, the /api/vitals endpoint and the admin
 * dashboard. Keep this file free of server-only and heavy imports: it ships
 * to the client.
 */

export const VITALS = ["LCP", "INP", "CLS", "FCP", "TTFB"] as const;
export type VitalName = (typeof VITALS)[number];

export const DEVICES = ["mobile", "desktop"] as const;
export type DeviceClass = (typeof DEVICES)[number];

/**
 * Google's Core Web Vitals thresholds (web.dev/articles/vitals). At or below
 * `good` is good, above `poor` is poor. Milliseconds, except CLS.
 */
export const THRESHOLDS: Record<VitalName, { good: number; poor: number }> = {
  LCP: { good: 2500, poor: 4000 },
  INP: { good: 200, poor: 500 },
  CLS: { good: 0.1, poor: 0.25 },
  FCP: { good: 1800, poor: 3000 },
  TTFB: { good: 800, poor: 1800 },
};

export type Rating = "good" | "needs-improvement" | "poor";

export function rate(name: VitalName, value: number): Rating {
  const { good, poor } = THRESHOLDS[name];
  if (value <= good) return "good";
  return value <= poor ? "needs-improvement" : "poor";
}

/** Pages that are tracked, as route patterns. Anything else (admin, 404s) is dropped. */
const ROUTES: [pattern: RegExp, route: string][] = [
  [/^\/$/, "/"],
  [/^\/phones$/, "/phones"],
  [/^\/phones\/[a-z0-9-]+$/, "/phones/[slug]"],
  [/^\/plans$/, "/plans"],
  [/^\/deals$/, "/deals"],
  [/^\/cart$/, "/cart"],
  [/^\/checkout$/, "/checkout"],
  [/^\/orders\/[0-9a-f-]{36}$/i, "/orders/[id]"],
];

/** Groups a pathname under its route, so each phone page is not its own row. */
export function routeFor(pathname: string): string | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return ROUTES.find(([pattern]) => pattern.test(path))?.[1] ?? null;
}

const AUTOMATED_AGENT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|playwright|puppeteer|phantomjs/i;

/** Crawlers and automated browsers are not real visitors, so they are not counted. */
export function isAutomatedUserAgent(userAgent: string | null | undefined): boolean {
  return !userAgent || AUTOMATED_AGENT.test(userAgent);
}

export function formatVital(name: VitalName, value: number): string {
  if (name === "CLS") return value.toFixed(2);
  return value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${Math.round(value)} ms`;
}
