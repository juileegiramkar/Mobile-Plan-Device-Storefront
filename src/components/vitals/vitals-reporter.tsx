"use client";

import { useReportWebVitals } from "next/web-vitals";
import { VITALS, type DeviceClass, type VitalName } from "@/lib/vitals/metrics";

type Metric = {
  id: string;
  name: string;
  value: number;
  navigationType?: string;
  /** Set by web-vitals for both full page loads and soft navigations. */
  navigationURL?: string;
};

const TRACKED = new Set<string>(VITALS);

/**
 * Module scope, so the callback is stable and the hook subscribes once.
 * Automated browsers (end-to-end tests, Lighthouse) are not real visitors and
 * are skipped; the endpoint also filters crawler user agents.
 */
function report(metric: Metric) {
  if (navigator.webdriver || !TRACKED.has(metric.name)) return;
  const device: DeviceClass = matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
  const body = JSON.stringify({
    id: metric.id,
    name: metric.name as VitalName,
    value: metric.value,
    path: new URL(metric.navigationURL ?? location.href, location.href).pathname,
    device,
    navigationType: metric.navigationType,
  });
  if (!navigator.sendBeacon?.("/api/vitals", new Blob([body], { type: "application/json" }))) {
    void fetch("/api/vitals", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
  }
}

/** Sends this page load's Core Web Vitals to /api/vitals for the admin dashboard. */
export function VitalsReporter() {
  useReportWebVitals(report);
  return null;
}
