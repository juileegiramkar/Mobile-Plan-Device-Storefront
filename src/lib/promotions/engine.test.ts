import { describe, expect, it } from "vitest";
import { promotionSeed } from "@/db/seed-data";
import {
  ACTIVATION_FEE_CENTS,
  dealsForDevice,
  dealsForPlan,
  isLive,
  priceCart,
  type CartLineInput,
  type EngineContext,
  type PromotionRule,
} from "./engine";

const NOW = new Date("2026-12-18T12:00:00Z");
const rules: PromotionRule[] = promotionSeed(NOW).map((p) => ({ ...p, active: true }));

function ctx(flagsOff: string[] = [], now = NOW): EngineContext {
  // Mirrors the seeded flags: everything on except the Google launch.
  const off = new Set(["promo-google-launch", ...flagsOff]);
  return { now, isFlagOn: (key) => !off.has(key) };
}

const galaxy5g = { brandSlug: "samsung", has5g: true, priceCents: 82999 };
const pixel5g = { brandSlug: "google", has5g: true, priceCents: 62999 };
const budget4g = { brandSlug: "nokia", has5g: false, priceCents: 19999 };
const plus = { slug: "unlimited-plus", monthlyPriceCents: 7000 };
const starter = { slug: "unlimited-starter", monthlyPriceCents: 5500 };
const essentials = { slug: "essentials", monthlyPriceCents: 3500 };

function line(id: number, partial: Partial<CartLineInput>): CartLineInput {
  return { id, device: null, payment: "full", plan: null, ...partial };
}

describe("isLive", () => {
  const holiday = rules.find((r) => r.slug === "holiday-5g-bundle")!;

  it("respects the start and end dates", () => {
    expect(isLive(holiday, ctx())).toBe(true);
    expect(isLive(holiday, ctx([], new Date(holiday.endsAt!.getTime())))).toBe(false);
    expect(isLive(holiday, ctx([], new Date(holiday.startsAt!.getTime() - 1)))).toBe(false);
  });

  it("is off when its feature flag is off", () => {
    expect(isLive(holiday, ctx(["promo-holiday-bundle"]))).toBe(false);
  });

  it("is off when the promotion is deactivated", () => {
    expect(isLive({ ...holiday, active: false }, ctx())).toBe(false);
  });
});

describe("priceCart: device promotions", () => {
  it("applies the 5G bundle only with an eligible plan", () => {
    const withPlus = priceCart([line(1, { device: pixel5g, plan: plus })], rules, ctx());
    expect(withPlus.lines[0].deviceDiscountCents).toBe(20000);

    const withStarter = priceCart([line(1, { device: pixel5g, plan: starter })], rules, ctx());
    expect(withStarter.lines[0].deviceDiscountCents).toBe(0);
  });

  it("picks the single best non-stackable device discount", () => {
    // Samsung flash sale is 15% capped at $150; the bundle is $200.
    const pricing = priceCart([line(1, { device: galaxy5g, plan: plus })], rules, ctx());
    expect(pricing.lines[0].adjustments.filter((a) => a.target === "device")).toEqual([
      expect.objectContaining({ slug: "holiday-5g-bundle", amountCents: 20000 }),
    ]);
  });

  it("falls back to the next best deal when a flag turns the best one off", () => {
    const pricing = priceCart([line(1, { device: galaxy5g, plan: plus })], rules, ctx(["promo-holiday-bundle"]));
    expect(pricing.lines[0].deviceDiscountCents).toBe(12449); // 15% of $829.99
  });

  it("caps percentage discounts at maxCents", () => {
    const pricey = { ...galaxy5g, priceCents: 129999 };
    const pricing = priceCart([line(1, { device: pricey })], rules, ctx(["promo-holiday-bundle"]));
    expect(pricing.lines[0].deviceDiscountCents).toBe(15000);
  });

  it("applies pay-in-full deals only to full payments", () => {
    const full = priceCart([line(1, { device: budget4g, payment: "full" })], rules, ctx());
    const monthly = priceCart([line(1, { device: budget4g, payment: "monthly" })], rules, ctx());
    expect(full.lines[0].deviceDiscountCents).toBe(5000);
    expect(monthly.lines[0].deviceDiscountCents).toBe(0);
  });

  it("never discounts below zero", () => {
    const cheap = { brandSlug: "nokia", has5g: false, priceCents: 3000 };
    const pricing = priceCart([line(1, { device: cheap, payment: "full" })], rules, ctx());
    expect(pricing.lines[0].deviceDiscountCents).toBe(3000);
    expect(pricing.lines[0].deviceDueTodayCents).toBe(0);
  });

  it("spreads the device discount over 24 months on monthly payments", () => {
    const pricing = priceCart([line(1, { device: pixel5g, plan: plus, payment: "monthly" })], rules, ctx());
    const priced = pricing.lines[0];
    expect(priced.deviceDueTodayCents).toBe(0);
    expect(priced.deviceMonthlyCents).toBe(Math.ceil((62999 - 20000) / 24));
    expect(priced.monthlyCents).toBe(priced.deviceMonthlyCents + 7000);
  });
});

describe("priceCart: plan promotions", () => {
  it("gives the bring-your-own-phone credit only to lines without a device", () => {
    const byop = priceCart([line(1, { plan: plus })], rules, ctx());
    expect(byop.lines[0].planCreditCents).toBe(1000);
    expect(byop.lines[0].adjustments.find((a) => a.slug === "byop-credit")?.months).toBe(12);

    const withPhone = priceCart([line(1, { plan: plus, device: pixel5g })], rules, ctx());
    expect(withPhone.lines[0].planCreditCents).toBe(0);
  });

  it("does not give the BYOP credit on Essentials", () => {
    expect(priceCart([line(1, { plan: essentials })], rules, ctx()).lines[0].planCreditCents).toBe(0);
  });

  it("stacks the multi-line discount on top of the BYOP credit", () => {
    const pricing = priceCart([line(1, { plan: plus }), line(2, { plan: starter, device: pixel5g })], rules, ctx());
    expect(pricing.lines[0].planCreditCents).toBe(2000); // BYOP + multi-line
    expect(pricing.lines[1].planCreditCents).toBe(1000); // multi-line only
    expect(pricing.monthlyCents).toBe(
      7000 - 2000 + (5500 - 1000) + 0, // device paid in full
    );
  });

  it("needs two lines with a plan for the multi-line discount", () => {
    const pricing = priceCart([line(1, { plan: plus, device: pixel5g }), line(2, { device: budget4g })], rules, ctx());
    expect(pricing.lines[0].adjustments.some((a) => a.slug === "multi-line-unlimited")).toBe(false);
  });
});

describe("priceCart: activation and totals", () => {
  it("waives activation on lines with a plan and charges nothing on device-only lines", () => {
    const pricing = priceCart([line(1, { plan: plus }), line(2, { device: budget4g, payment: "monthly" })], rules, ctx());
    expect(pricing.lines[0].activationFeeCents).toBe(ACTIVATION_FEE_CENTS);
    expect(pricing.lines[0].activationDiscountCents).toBe(ACTIVATION_FEE_CENTS);
    expect(pricing.lines[1].activationFeeCents).toBe(0);
  });

  it("charges activation when the waiver is not live", () => {
    const noWaiver = rules.filter((r) => r.slug !== "online-activation");
    const pricing = priceCart([line(1, { plan: essentials })], noWaiver, ctx());
    expect(pricing.dueTodayCents).toBe(ACTIVATION_FEE_CENTS);
  });

  it("totals due today, monthly and savings across lines", () => {
    const pricing = priceCart(
      [line(1, { device: galaxy5g, plan: plus, payment: "full" }), line(2, { plan: plus })],
      rules,
      ctx(),
    );
    expect(pricing.dueTodayCents).toBe(82999 - 20000);
    expect(pricing.monthlyCents).toBe(7000 - 1000 + (7000 - 1000 - 1000));
    expect(pricing.savings.oneTimeCents).toBe(20000 + 2 * ACTIVATION_FEE_CENTS);
    expect(pricing.savings.monthlyCents).toBe(3000);
    // BYOP lasts 12 months; multi-line has no end date and counts 24.
    expect(pricing.savings.totalCents).toBe(20000 + 7000 + 1000 * 12 + 2000 * 24);
    expect(pricing.applied.map((a) => a.slug).sort()).toEqual(
      ["byop-credit", "holiday-5g-bundle", "multi-line-unlimited", "online-activation"].sort(),
    );
  });

  it("prices an empty cart at zero", () => {
    expect(priceCart([], rules, ctx())).toMatchObject({ dueTodayCents: 0, monthlyCents: 0, lines: [] });
  });
});

describe("deals for badges", () => {
  it("lists device deals best first, ignoring plan conditions", () => {
    expect(dealsForDevice(galaxy5g, rules, ctx()).map((d) => d.rule.slug)).toEqual([
      "holiday-5g-bundle",
      "samsung-flash-sale",
    ]);
    expect(dealsForDevice(budget4g, rules, ctx()).map((d) => d.rule.slug)).toEqual(["pay-in-full-50"]);
  });

  it("hides deals behind a disabled flag", () => {
    expect(dealsForDevice(pixel5g, rules, ctx()).map((d) => d.rule.slug)).toEqual(["holiday-5g-bundle"]);
    const launch = { ...ctx(), isFlagOn: () => true };
    expect(dealsForDevice(pixel5g, rules, launch).map((d) => d.rule.slug)).toContain("google-pixel-launch");
  });

  it("lists plan credits per plan", () => {
    expect(dealsForPlan("unlimited-plus", rules, ctx()).map((r) => r.slug)).toEqual([
      "byop-credit",
      "multi-line-unlimited",
    ]);
    expect(dealsForPlan("essentials", rules, ctx())).toEqual([]);
  });
});
