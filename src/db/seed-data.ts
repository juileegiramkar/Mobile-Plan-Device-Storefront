import type { PromotionConditions, PromotionReward } from "@/lib/promotions/schema";

const DAY = 24 * 60 * 60 * 1000;

export const PLAN_SEED = [
  {
    slug: "essentials",
    name: "Essentials",
    tagline: "The basics for light users",
    monthlyPriceCents: 3500,
    highSpeedDataGb: 15,
    premiumDataGb: 15,
    hotspotGb: 3,
    videoQuality: "SD 480p",
    has5g: true,
    internationalTexting: false,
    internationalDataCountries: 0,
    perks: ["Wi-Fi calling"],
    isUnlimited: false,
    isPopular: false,
    sortOrder: 1,
  },
  {
    slug: "unlimited-starter",
    name: "Unlimited Starter",
    tagline: "Unlimited data at the lowest price",
    monthlyPriceCents: 5500,
    highSpeedDataGb: null,
    premiumDataGb: 30,
    hotspotGb: 5,
    videoQuality: "SD 480p",
    has5g: true,
    internationalTexting: true,
    internationalDataCountries: 0,
    perks: ["Wi-Fi calling", "Spam call blocking"],
    isUnlimited: true,
    isPopular: false,
    sortOrder: 2,
  },
  {
    slug: "unlimited-plus",
    name: "Unlimited Plus",
    tagline: "More premium data, HD video and a streaming perk",
    monthlyPriceCents: 7000,
    highSpeedDataGb: null,
    premiumDataGb: 100,
    hotspotGb: 30,
    videoQuality: "HD 1080p",
    has5g: true,
    internationalTexting: true,
    internationalDataCountries: 2,
    perks: ["Wi-Fi calling", "Spam call blocking", "1 streaming subscription included"],
    isUnlimited: true,
    isPopular: true,
    sortOrder: 3,
  },
  {
    slug: "unlimited-premium",
    name: "Unlimited Premium",
    tagline: "No slowdowns, 4K video and data in 210 countries",
    monthlyPriceCents: 8500,
    highSpeedDataGb: null,
    premiumDataGb: null,
    hotspotGb: 60,
    videoQuality: "4K UHD",
    has5g: true,
    internationalTexting: true,
    internationalDataCountries: 210,
    perks: [
      "Wi-Fi calling",
      "Spam call blocking",
      "2 streaming subscriptions included",
      "Device protection at 50% off",
    ],
    isUnlimited: true,
    isPopular: false,
    sortOrder: 4,
  },
];

export const FLAG_SEED = [
  {
    key: "promo-holiday-bundle",
    description: "Holiday 5G bundle: $200 off a 5G phone with Unlimited Plus or Premium",
    enabled: true,
    rolloutPercent: 100,
  },
  {
    key: "promo-flash-sale",
    description: "Samsung flash sale: 15% off Samsung phones",
    enabled: true,
    rolloutPercent: 100,
  },
  {
    key: "promo-byop",
    description: "Bring-your-own-phone credit on Unlimited plans",
    enabled: true,
    rolloutPercent: 100,
  },
  {
    key: "promo-google-launch",
    description: "Google Pixel launch offer (not live yet)",
    enabled: false,
    rolloutPercent: 100,
  },
  {
    key: "sitewide-banner",
    description: "Promotion strip above the site header",
    enabled: true,
    rolloutPercent: 100,
  },
];

type PromotionSeed = {
  slug: string;
  type: "bundle" | "limited_time" | "byop" | "multi_line" | "activation";
  title: string;
  description: string;
  badge: string;
  terms: string;
  conditions: PromotionConditions;
  reward: PromotionReward;
  startsAt: Date | null;
  endsAt: Date | null;
  flagKey: string | null;
  priority: number;
  stackable: boolean;
  showInBanner: boolean;
};

const UNLIMITED = ["unlimited-starter", "unlimited-plus", "unlimited-premium"];

/** Limited-time windows are relative to when the seed runs. */
export function promotionSeed(now = new Date()): PromotionSeed[] {
  return [
    {
      slug: "holiday-5g-bundle",
      type: "bundle",
      title: "$200 off a 5G phone with Unlimited Plus or Premium",
      description:
        "Pair any 5G phone over $400 with Unlimited Plus or Unlimited Premium and get $200 off the phone.",
      badge: "$200 off 5G bundle",
      terms:
        "New line required. Discount applied at checkout, or as bill credits over 24 months on monthly payments.",
      conditions: { requires5g: true, deviceMinPriceCents: 40000, planSlugs: ["unlimited-plus", "unlimited-premium"] },
      reward: { target: "device", kind: "amount", value: 20000 },
      startsAt: new Date(now.getTime() - 7 * DAY),
      endsAt: new Date(now.getTime() + 30 * DAY),
      flagKey: "promo-holiday-bundle",
      priority: 30,
      stackable: false,
      showInBanner: true,
    },
    {
      slug: "samsung-flash-sale",
      type: "limited_time",
      title: "Samsung flash sale: 15% off",
      description: "Save 15% on every Samsung phone, up to $150, for a limited time.",
      badge: "15% off Samsung",
      terms: "Up to $150 off per phone. Does not combine with other phone discounts.",
      conditions: { deviceBrands: ["samsung"] },
      reward: { target: "device", kind: "percent", value: 15, maxCents: 15000 },
      startsAt: new Date(now.getTime() - 1 * DAY),
      endsAt: new Date(now.getTime() + 10 * DAY),
      flagKey: "promo-flash-sale",
      priority: 20,
      stackable: false,
      showInBanner: true,
    },
    {
      slug: "pay-in-full-50",
      type: "limited_time",
      title: "$50 off phones under $300 when you pay in full",
      description: "Buy any phone under $300 outright and take $50 off.",
      badge: "$50 off, pay in full",
      terms: "Phone must be paid in full at checkout.",
      conditions: { deviceMaxPriceCents: 30000, requiresPayment: "full" },
      reward: { target: "device", kind: "amount", value: 5000 },
      startsAt: null,
      endsAt: null,
      flagKey: null,
      priority: 5,
      stackable: false,
      showInBanner: false,
    },
    {
      slug: "byop-credit",
      type: "byop",
      title: "Bring your own phone: $10/mo off for 12 months",
      description: "Keep the phone you love. Add an Unlimited line without a new device and save $10 a month for a year.",
      badge: "$10/mo off when you bring your phone",
      terms: "Unlimited Starter, Plus or Premium. Line must not include a new device. 12 monthly bill credits.",
      conditions: { requiresNoDevice: true, planSlugs: UNLIMITED },
      reward: { target: "plan", kind: "amount", value: 1000, months: 12 },
      startsAt: null,
      endsAt: null,
      flagKey: "promo-byop",
      priority: 10,
      stackable: false,
      showInBanner: true,
    },
    {
      slug: "multi-line-unlimited",
      type: "multi_line",
      title: "$10 off every line with 2+ Unlimited lines",
      description: "Put two or more lines on Unlimited plans and each line costs $10 less per month.",
      badge: "$10/line with 2+ lines",
      terms: "Applies to each Unlimited line while the account has two or more lines with a plan.",
      conditions: { minLines: 2, planSlugs: UNLIMITED },
      reward: { target: "plan", kind: "amount", value: 1000 },
      startsAt: null,
      endsAt: null,
      flagKey: null,
      priority: 5,
      stackable: true,
      showInBanner: false,
    },
    {
      slug: "online-activation",
      type: "activation",
      title: "Free activation online",
      description: "The $35 activation fee is waived on every line you order online.",
      badge: "Free activation",
      terms: "Online orders only.",
      conditions: {},
      reward: { target: "activation", kind: "waive" },
      startsAt: null,
      endsAt: null,
      flagKey: null,
      priority: 0,
      stackable: true,
      showInBanner: false,
    },
    {
      slug: "google-pixel-launch",
      type: "limited_time",
      title: "$100 off Google Pixel phones",
      description: "Launch offer on Google Pixel phones.",
      badge: "$100 off Pixel",
      terms: "While the launch offer lasts.",
      conditions: { deviceBrands: ["google"] },
      reward: { target: "device", kind: "amount", value: 10000 },
      startsAt: null,
      endsAt: null,
      flagKey: "promo-google-launch",
      priority: 15,
      stackable: false,
      showInBanner: true,
    },
  ];
}

export type PromotionWindow = { slug: string; startsAt: Date | null; endsAt: Date | null };

/**
 * Deploys seed a database only once, so the demo's limited-time deals would
 * otherwise end for good a few weeks after the first deploy. For each seeded
 * deal whose end date has passed, returns the dates it would get if the seed
 * ran now. Deals still running, deals with no end date and deals added after
 * seeding are left alone.
 */
export function renewedPromotionWindows(rows: PromotionWindow[], now = new Date()): PromotionWindow[] {
  const seeded = new Map(promotionSeed(now).map((promo) => [promo.slug, promo]));
  return rows.flatMap((row) => {
    const fresh = seeded.get(row.slug);
    if (!fresh?.endsAt || !row.endsAt || row.endsAt > now) return [];
    return [{ slug: row.slug, startsAt: fresh.startsAt, endsAt: fresh.endsAt }];
  });
}
