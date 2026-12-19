/**
 * Promotions engine: pure functions that price a cart against a list of
 * promotion rules. No database or framework imports, so it is unit tested
 * directly and the cart, checkout and badges all share one source of truth.
 */
import { INSTALLMENT_MONTHS } from "@/lib/format";
import type { PromotionConditions, PromotionReward } from "./schema";

export const ACTIVATION_FEE_CENTS = 3500;
/** Horizon used to total up monthly credits that have no end date. */
export const SAVINGS_HORIZON_MONTHS = 24;

export type PromotionType = "bundle" | "limited_time" | "byop" | "multi_line" | "activation";

export type PromotionRule = {
  slug: string;
  type: PromotionType;
  title: string;
  badge: string;
  conditions: PromotionConditions;
  reward: PromotionReward;
  startsAt: Date | null;
  endsAt: Date | null;
  flagKey: string | null;
  priority: number;
  stackable: boolean;
  active: boolean;
};

export type LineDevice = { brandSlug: string; has5g: boolean; priceCents: number };
export type LinePlan = { slug: string; monthlyPriceCents: number };

export type CartLineInput = {
  id: number;
  device: LineDevice | null;
  payment: "full" | "monthly";
  plan: LinePlan | null;
};

export type EngineContext = {
  now: Date;
  isFlagOn: (key: string) => boolean;
};

export type Adjustment = {
  slug: string;
  title: string;
  target: PromotionReward["target"];
  amountCents: number;
  /** For plan credits: how many months the credit lasts (null = ongoing). */
  months: number | null;
};

export type PricedLine = {
  id: number;
  devicePriceCents: number;
  deviceDiscountCents: number;
  deviceDueTodayCents: number;
  deviceMonthlyCents: number;
  planMonthlyCents: number;
  planCreditCents: number;
  activationFeeCents: number;
  activationDiscountCents: number;
  adjustments: Adjustment[];
  dueTodayCents: number;
  monthlyCents: number;
};

export type CartPricing = {
  lines: PricedLine[];
  dueTodayCents: number;
  monthlyCents: number;
  savings: {
    /** One-time savings on devices and activation. */
    oneTimeCents: number;
    /** Plan credits on the first bill. */
    monthlyCents: number;
    /** One-time savings plus plan credits over their duration (24 months if ongoing). */
    totalCents: number;
  };
  applied: { slug: string; title: string; amountCents: number; target: PromotionReward["target"] }[];
};

export function isLive(rule: PromotionRule, ctx: EngineContext): boolean {
  if (!rule.active) return false;
  if (rule.startsAt && ctx.now < rule.startsAt) return false;
  if (rule.endsAt && ctx.now >= rule.endsAt) return false;
  if (rule.flagKey && !ctx.isFlagOn(rule.flagKey)) return false;
  return true;
}

function deviceMatches(c: PromotionConditions, device: LineDevice | null): boolean {
  const needsDevice =
    c.requiresDevice || c.deviceBrands || c.deviceMinPriceCents !== undefined ||
    c.deviceMaxPriceCents !== undefined || c.requires5g || c.requiresPayment;
  if (!device) return !needsDevice;
  if (c.requiresNoDevice) return false;
  if (c.deviceBrands && !c.deviceBrands.includes(device.brandSlug)) return false;
  if (c.deviceMinPriceCents !== undefined && device.priceCents < c.deviceMinPriceCents) return false;
  if (c.deviceMaxPriceCents !== undefined && device.priceCents > c.deviceMaxPriceCents) return false;
  if (c.requires5g && !device.has5g) return false;
  return true;
}

function lineMatches(rule: PromotionRule, line: CartLineInput, planLines: number): boolean {
  const c = rule.conditions;
  if (!deviceMatches(c, line.device)) return false;
  if (c.requiresPayment && line.payment !== c.requiresPayment) return false;
  if (c.planSlugs && (!line.plan || !c.planSlugs.includes(line.plan.slug))) return false;
  if (c.minLines && planLines < c.minLines) return false;
  // The reward needs something on the line to discount.
  if (rule.reward.target === "device" && !line.device) return false;
  if ((rule.reward.target === "plan" || rule.reward.target === "activation") && !line.plan) return false;
  return true;
}

function rewardAmount(reward: PromotionReward, line: CartLineInput): number {
  switch (reward.target) {
    case "device": {
      const price = line.device?.priceCents ?? 0;
      const raw = reward.kind === "percent" ? Math.floor((price * reward.value) / 100) : reward.value;
      return reward.maxCents ? Math.min(raw, reward.maxCents) : raw;
    }
    case "plan": {
      const price = line.plan?.monthlyPriceCents ?? 0;
      return reward.kind === "percent" ? Math.floor((price * reward.value) / 100) : reward.value;
    }
    case "activation":
      return ACTIVATION_FEE_CENTS;
  }
}

function byPriority(a: PromotionRule, b: PromotionRule) {
  return b.priority - a.priority || a.slug.localeCompare(b.slug);
}

/**
 * For one target on one line: the best non-stackable promotion applies, then
 * every stackable one, each capped by what is left to discount.
 */
function applyTarget(
  rules: PromotionRule[],
  line: CartLineInput,
  target: PromotionReward["target"],
  baseCents: number,
): Adjustment[] {
  const candidates = rules.filter((r) => r.reward.target === target);
  const exclusive = candidates
    .filter((r) => !r.stackable)
    .map((rule) => ({ rule, amount: rewardAmount(rule.reward, line) }))
    .sort((a, b) => b.amount - a.amount || byPriority(a.rule, b.rule))[0];
  const ordered = [
    ...(exclusive ? [exclusive.rule] : []),
    ...candidates.filter((r) => r.stackable).sort(byPriority),
  ];

  let remaining = baseCents;
  const adjustments: Adjustment[] = [];
  for (const rule of ordered) {
    const amountCents = Math.min(rewardAmount(rule.reward, line), remaining);
    if (amountCents <= 0) continue;
    remaining -= amountCents;
    adjustments.push({
      slug: rule.slug,
      title: rule.title,
      target,
      amountCents,
      months: rule.reward.target === "plan" ? (rule.reward.months ?? null) : null,
    });
  }
  return adjustments;
}

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

export function priceCart(lines: CartLineInput[], rules: PromotionRule[], ctx: EngineContext): CartPricing {
  const live = rules.filter((r) => isLive(r, ctx));
  const planLines = lines.filter((l) => l.plan).length;

  const priced = lines.map((line): PricedLine => {
    const eligible = live.filter((r) => lineMatches(r, line, planLines));
    const devicePriceCents = line.device?.priceCents ?? 0;
    const planMonthlyCents = line.plan?.monthlyPriceCents ?? 0;
    const activationFeeCents = line.plan ? ACTIVATION_FEE_CENTS : 0;

    const adjustments = [
      ...applyTarget(eligible, line, "device", devicePriceCents),
      ...applyTarget(eligible, line, "plan", planMonthlyCents),
      ...applyTarget(eligible, line, "activation", activationFeeCents),
    ];
    const total = (target: Adjustment["target"]) =>
      sum(adjustments.filter((a) => a.target === target).map((a) => a.amountCents));

    const deviceDiscountCents = total("device");
    const planCreditCents = total("plan");
    const activationDiscountCents = total("activation");
    const deviceNet = devicePriceCents - deviceDiscountCents;

    // Monthly payments spread the device discount as bill credits.
    const deviceDueTodayCents = line.device && line.payment === "full" ? deviceNet : 0;
    const deviceMonthlyCents =
      line.device && line.payment === "monthly" ? Math.ceil(deviceNet / INSTALLMENT_MONTHS) : 0;

    return {
      id: line.id,
      devicePriceCents,
      deviceDiscountCents,
      deviceDueTodayCents,
      deviceMonthlyCents,
      planMonthlyCents,
      planCreditCents,
      activationFeeCents,
      activationDiscountCents,
      adjustments,
      dueTodayCents: deviceDueTodayCents + activationFeeCents - activationDiscountCents,
      monthlyCents: deviceMonthlyCents + planMonthlyCents - planCreditCents,
    };
  });

  const allAdjustments = priced.flatMap((l) => l.adjustments);
  const applied = new Map<string, CartPricing["applied"][number]>();
  for (const a of allAdjustments) {
    const entry = applied.get(a.slug) ?? { slug: a.slug, title: a.title, amountCents: 0, target: a.target };
    entry.amountCents += a.amountCents;
    applied.set(a.slug, entry);
  }

  const oneTimeCents = sum(allAdjustments.filter((a) => a.target !== "plan").map((a) => a.amountCents));
  const planAdjustments = allAdjustments.filter((a) => a.target === "plan");

  return {
    lines: priced,
    dueTodayCents: sum(priced.map((l) => l.dueTodayCents)),
    monthlyCents: sum(priced.map((l) => l.monthlyCents)),
    savings: {
      oneTimeCents,
      monthlyCents: sum(planAdjustments.map((a) => a.amountCents)),
      totalCents:
        oneTimeCents +
        sum(planAdjustments.map((a) => a.amountCents * (a.months ?? SAVINGS_HORIZON_MONTHS))),
    },
    applied: [...applied.values()],
  };
}

/**
 * Device promotions a phone could get, best first, ignoring plan and payment
 * conditions. Expects rules that are already live; used for badges.
 */
export function matchDeviceDeals(device: LineDevice, liveRules: PromotionRule[]) {
  return liveRules
    .filter((r) => r.reward.target === "device" && deviceMatches(r.conditions, device))
    .map((rule) => ({ rule, amountCents: rewardAmount(rule.reward, { id: 0, device, payment: "full", plan: null }) }))
    .sort((a, b) => b.amountCents - a.amountCents || byPriority(a.rule, b.rule));
}

/** Plan credits (bring-your-own-phone, multi-line) a plan could get. Expects live rules. */
export function matchPlanDeals(planSlug: string, liveRules: PromotionRule[]) {
  return liveRules
    .filter((r) => r.reward.target === "plan")
    .filter((r) => !r.conditions.planSlugs || r.conditions.planSlugs.includes(planSlug))
    .sort(byPriority);
}

export function dealsForDevice(device: LineDevice, rules: PromotionRule[], ctx: EngineContext) {
  return matchDeviceDeals(device, rules.filter((r) => isLive(r, ctx)));
}

export function dealsForPlan(planSlug: string, rules: PromotionRule[], ctx: EngineContext) {
  return matchPlanDeals(planSlug, rules.filter((r) => isLive(r, ctx)));
}
