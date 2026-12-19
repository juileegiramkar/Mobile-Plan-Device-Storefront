import { describe, expect, it } from "vitest";
import { bucket, createFlagChecker, flagOverridesAllowed, isFlagOn, parseOverrides } from "./evaluate";

const flag = (enabled: boolean, rolloutPercent: number) => ({ key: "new-checkout", enabled, rolloutPercent });

describe("bucket", () => {
  it("is stable and between 0 and 99", () => {
    expect(bucket("a:visitor-1")).toBe(bucket("a:visitor-1"));
    for (let i = 0; i < 500; i++) {
      const b = bucket(`flag:${i}`);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThan(100);
    }
  });

  it("spreads visitors roughly evenly", () => {
    const under50 = Array.from({ length: 10_000 }, (_, i) => bucket(`flag:visitor-${i}`)).filter((b) => b < 50);
    expect(under50.length / 10_000).toBeGreaterThan(0.47);
    expect(under50.length / 10_000).toBeLessThan(0.53);
  });
});

describe("isFlagOn", () => {
  it("is off when disabled, whatever the rollout", () => {
    expect(isFlagOn(flag(false, 100), "v1")).toBe(false);
  });

  it("is on for everyone at 100%", () => {
    expect(isFlagOn(flag(true, 100))).toBe(true);
  });

  it("is off for unknown flags and at 0%", () => {
    expect(isFlagOn(undefined, "v1")).toBe(false);
    expect(isFlagOn(flag(true, 0), "v1")).toBe(false);
  });

  it("keeps partial rollouts off without a visitor id", () => {
    expect(isFlagOn(flag(true, 99))).toBe(false);
  });

  it("buckets visitors for partial rollouts and keeps them as it grows", () => {
    const visitors = Array.from({ length: 1000 }, (_, i) => `visitor-${i}`);
    const at20 = visitors.filter((v) => isFlagOn(flag(true, 20), v));
    const at60 = visitors.filter((v) => isFlagOn(flag(true, 60), v));
    expect(at20.length).toBeGreaterThan(150);
    expect(at20.length).toBeLessThan(250);
    expect(at20.every((v) => at60.includes(v))).toBe(true);
  });
});

describe("overrides", () => {
  it("parses valid entries and ignores the rest", () => {
    expect(parseOverrides("promo-byop:0, promo-google-launch:1,bad entry,x:2")).toEqual({
      "promo-byop": false,
      "promo-google-launch": true,
    });
    expect(parseOverrides(undefined)).toEqual({});
  });

  it("are allowed in development and previews, not production", () => {
    expect(flagOverridesAllowed({ NODE_ENV: "development" })).toBe(true);
    expect(flagOverridesAllowed({ VERCEL_ENV: "preview", NODE_ENV: "production" })).toBe(true);
    expect(flagOverridesAllowed({ VERCEL_ENV: "production", NODE_ENV: "production" })).toBe(false);
    expect(flagOverridesAllowed({ NODE_ENV: "production", ALLOW_FLAG_OVERRIDES: "1" })).toBe(true);
  });

  it("win over stored state in the checker", () => {
    const isOn = createFlagChecker([flag(true, 100)], { overrides: { "new-checkout": false } });
    expect(isOn("new-checkout")).toBe(false);
    expect(createFlagChecker([flag(true, 100)])("new-checkout")).toBe(true);
  });
});
