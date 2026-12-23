import { describe, expect, it } from "vitest";
import { formatVital, isAutomatedUserAgent, rate, routeFor } from "./metrics";
import { vitalReportSchema } from "./schema";

describe("routeFor", () => {
  it("groups dynamic pages under their route", () => {
    expect(routeFor("/phones/samsung-galaxy-s21-ultra-5g")).toBe("/phones/[slug]");
    expect(routeFor("/orders/0b6f3c1e-8a52-4c1b-9d6e-2f7a1c3b5d9e")).toBe("/orders/[id]");
  });

  it("keeps static pages as they are and ignores a trailing slash", () => {
    expect(routeFor("/")).toBe("/");
    expect(routeFor("/phones")).toBe("/phones");
    expect(routeFor("/plans/")).toBe("/plans");
  });

  it("drops pages that are not tracked", () => {
    expect(routeFor("/admin")).toBeNull();
    expect(routeFor("/plans/v/table")).toBeNull();
    expect(routeFor("/does-not-exist")).toBeNull();
    expect(routeFor("/orders/not-a-uuid")).toBeNull();
  });
});

describe("rate", () => {
  it("uses Google's thresholds, inclusive of the good limit", () => {
    expect(rate("LCP", 2500)).toBe("good");
    expect(rate("LCP", 2501)).toBe("needs-improvement");
    expect(rate("LCP", 4001)).toBe("poor");
    expect(rate("INP", 200)).toBe("good");
    expect(rate("INP", 350)).toBe("needs-improvement");
    expect(rate("CLS", 0.1)).toBe("good");
    expect(rate("CLS", 0.3)).toBe("poor");
  });
});

describe("isAutomatedUserAgent", () => {
  it("flags crawlers, headless browsers and missing agents", () => {
    expect(isAutomatedUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(isAutomatedUserAgent("Mozilla/5.0 HeadlessChrome/131.0.0.0 Safari/537.36")).toBe(true);
    expect(isAutomatedUserAgent("Mozilla/5.0 Chrome-Lighthouse")).toBe(true);
    expect(isAutomatedUserAgent(null)).toBe(true);
  });

  it("lets ordinary browsers through", () => {
    expect(
      isAutomatedUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);
  });
});

describe("formatVital", () => {
  it("shows seconds above one second, milliseconds below, and CLS unitless", () => {
    expect(formatVital("LCP", 1068)).toBe("1.07 s");
    expect(formatVital("INP", 127.6)).toBe("128 ms");
    expect(formatVital("CLS", 0.004)).toBe("0.00");
  });
});

describe("vitalReportSchema", () => {
  const valid = { id: "v6-1-2", name: "LCP", value: 1234.5, path: "/phones", device: "mobile", navigationType: "navigate" };

  it("accepts a report from the browser", () => {
    expect(vitalReportSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects unknown metrics, negative or absurd values and bad paths", () => {
    expect(vitalReportSchema.safeParse({ ...valid, name: "FID" }).success).toBe(false);
    expect(vitalReportSchema.safeParse({ ...valid, value: -1 }).success).toBe(false);
    expect(vitalReportSchema.safeParse({ ...valid, value: 1e9 }).success).toBe(false);
    expect(vitalReportSchema.safeParse({ ...valid, path: "https://example.com/" }).success).toBe(false);
    expect(vitalReportSchema.safeParse({ ...valid, device: "watch" }).success).toBe(false);
  });
});
