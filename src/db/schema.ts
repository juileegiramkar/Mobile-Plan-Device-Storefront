import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const deviceOs = pgEnum("device_os", ["android", "ios"]);

/** Rendered silhouettes used by the generated product images. */
export const deviceForm = pgEnum("device_form", [
  "bar",
  "notch",
  "fold",
  "flip",
]);

export type DeviceColor = { name: string; swatch: string; imageKey: string };

export type SpecSection = { title: string; rows: [label: string, value: string][] };

export const devices = pgTable(
  "devices",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    brandId: integer("brand_id")
      .notNull()
      .references(() => brands.id),
    name: text("name").notNull(),
    /** Model name without the brand prefix, e.g. "Galaxy S21 Ultra 5G". */
    model: text("model").notNull(),
    releaseYear: integer("release_year").notNull(),
    releaseDate: text("release_date"),
    os: deviceOs("os").notNull(),
    osVersion: text("os_version").notNull(),
    form: deviceForm("form").notNull(),
    displayInches: real("display_inches").notNull(),
    resolution: text("resolution"),
    chipset: text("chipset"),
    /** Smallest configuration, in GB. */
    ramGb: real("ram_gb").notNull(),
    maxRamGb: real("max_ram_gb").notNull(),
    batteryMah: integer("battery_mah").notNull(),
    mainCameraMp: real("main_camera_mp"),
    selfieCameraMp: real("selfie_camera_mp"),
    weightGrams: real("weight_grams"),
    has5g: boolean("has_5g").notNull(),
    hasNfc: boolean("has_nfc").notNull(),
    hasWirelessCharging: boolean("has_wireless_charging").notNull(),
    hasHeadphoneJack: boolean("has_headphone_jack").notNull(),
    /** Price of the base configuration, in cents. */
    basePriceCents: integer("base_price_cents").notNull(),
    colors: jsonb("colors").$type<DeviceColor[]>().notNull(),
    specs: jsonb("specs").$type<SpecSection[]>().notNull(),
    /** Higher sorts first in the "Featured" order. */
    popularity: integer("popularity").notNull().default(0),
    sourceId: text("source_id").notNull(),
  },
  (t) => [
    index("devices_brand_idx").on(t.brandId),
    index("devices_price_idx").on(t.basePriceCents),
    index("devices_release_idx").on(t.releaseYear),
    index("devices_popularity_idx").on(t.popularity),
    index("devices_name_trgm_idx").using("gin", sql`${t.name} gin_trgm_ops`),
  ],
);

export const deviceVariants = pgTable(
  "device_variants",
  {
    id: serial("id").primaryKey(),
    deviceId: integer("device_id")
      .notNull()
      .references(() => devices.id, { onDelete: "cascade" }),
    storageGb: integer("storage_gb").notNull(),
    ramGb: real("ram_gb").notNull(),
    priceCents: integer("price_cents").notNull(),
    sku: text("sku").notNull().unique(),
  },
  (t) => [
    index("variants_device_idx").on(t.deviceId),
    index("variants_storage_idx").on(t.storageGb),
  ],
);

// ---------------------------------------------------------------------------
// Plans
// ---------------------------------------------------------------------------

export const plans = pgTable("plans", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull(),
  monthlyPriceCents: integer("monthly_price_cents").notNull(),
  /** null means unlimited. */
  highSpeedDataGb: integer("high_speed_data_gb"),
  premiumDataGb: integer("premium_data_gb"),
  hotspotGb: integer("hotspot_gb").notNull(),
  videoQuality: text("video_quality").notNull(),
  has5g: boolean("has_5g").notNull(),
  internationalTexting: boolean("international_texting").notNull(),
  internationalDataCountries: integer("international_data_countries").notNull(),
  perks: jsonb("perks").$type<string[]>().notNull(),
  isUnlimited: boolean("is_unlimited").notNull(),
  isPopular: boolean("is_popular").notNull().default(false),
  sortOrder: integer("sort_order").notNull(),
});

// ---------------------------------------------------------------------------
// Promotions and feature flags
// ---------------------------------------------------------------------------

export const promotionType = pgEnum("promotion_type", [
  "bundle",
  "limited_time",
  "byop",
  "multi_line",
  "activation",
]);

export const featureFlags = pgTable(
  "feature_flags",
  {
    key: text("key").primaryKey(),
    description: text("description").notNull(),
    enabled: boolean("enabled").notNull().default(false),
    /** 0-100. Share of visitors who see the feature when enabled. */
    rolloutPercent: integer("rollout_percent").notNull().default(100),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("rollout_range", sql`${t.rolloutPercent} between 0 and 100`),
  ],
);

export const promotions = pgTable("promotions", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  type: promotionType("type").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  /** Short line used in banners and badges. */
  badge: text("badge").notNull(),
  terms: text("terms").notNull(),
  /** Shape is validated by src/lib/promotions/schema.ts */
  conditions: jsonb("conditions").notNull(),
  reward: jsonb("reward").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  flagKey: text("flag_key").references(() => featureFlags.key),
  priority: integer("priority").notNull().default(0),
  stackable: boolean("stackable").notNull().default(false),
  showInBanner: boolean("show_in_banner").notNull().default(false),
  active: boolean("active").notNull().default(true),
});

// ---------------------------------------------------------------------------
// Cart and orders
// ---------------------------------------------------------------------------

export const carts = pgTable("carts", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const paymentOption = pgEnum("payment_option", ["full", "monthly"]);

/**
 * A cart line is one phone line on the account: a device, a plan, or both.
 * A plan with no device is a "bring your own phone" line.
 */
export const cartLines = pgTable(
  "cart_lines",
  {
    id: serial("id").primaryKey(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: integer("variant_id").references(() => deviceVariants.id),
    color: text("color"),
    payment: paymentOption("payment").notNull().default("monthly"),
    planId: integer("plan_id").references(() => plans.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("cart_lines_cart_idx").on(t.cartId),
    check(
      "line_not_empty",
      sql`${t.variantId} is not null or ${t.planId} is not null`,
    ),
  ],
);

/** none: placed without a card step. pending: waiting for Stripe. complete: paid, or card saved when nothing is due. */
export const paymentStatus = pgEnum("payment_status", ["none", "pending", "complete"]);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    fullName: text("full_name").notNull(),
    shippingAddress: jsonb("shipping_address").notNull(),
    /** Priced snapshot of the cart at the moment of purchase. */
    summary: jsonb("summary").notNull(),
    dueTodayCents: integer("due_today_cents").notNull(),
    monthlyCents: integer("monthly_cents").notNull(),
    savingsCents: integer("savings_cents").notNull(),
    /** The cart it came from. Not a reference: the cart is deleted once the order is placed. */
    cartId: uuid("cart_id"),
    paymentStatus: paymentStatus("payment_status").notNull().default("none"),
    stripeSessionId: text("stripe_session_id"),
    cardBrand: text("card_brand"),
    cardLast4: text("card_last4"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Going back to checkout and trying again updates the same order.
    uniqueIndex("orders_pending_cart_unique").on(t.cartId).where(sql`${t.paymentStatus} = 'pending'`),
    index("orders_stripe_session_idx").on(t.stripeSessionId),
  ],
);

// ---------------------------------------------------------------------------
// Experiments
// ---------------------------------------------------------------------------

export const experimentEvents = pgTable(
  "experiment_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    experimentKey: text("experiment_key").notNull(),
    variant: text("variant").notNull(),
    visitorId: text("visitor_id").notNull(),
    /** exposure | add_plan | checkout */
    event: text("event").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // One row per visitor per event keeps the counts equal to unique visitors.
    uniqueIndex("experiment_events_unique").on(
      t.experimentKey,
      t.visitorId,
      t.event,
    ),
    index("experiment_events_variant_idx").on(t.experimentKey, t.variant, t.event),
  ],
);

// ---------------------------------------------------------------------------
// Real-user Core Web Vitals
// ---------------------------------------------------------------------------

/**
 * One metric from one real page load, sent by the browser. No visitor id,
 * IP address or user agent is stored.
 */
export const webVitals = pgTable(
  "web_vitals",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    /** web-vitals' id for this metric on this page load; drops repeat sends. */
    reportId: text("report_id").notNull(),
    /** LCP | INP | CLS | FCP | TTFB */
    name: text("name").notNull(),
    /** Milliseconds, except CLS, which is a unitless score. */
    value: real("value").notNull(),
    /** Route pattern, e.g. /phones/[slug]. */
    route: text("route").notNull(),
    /** mobile | desktop, from the viewport width. */
    device: text("device").notNull(),
    navigationType: text("navigation_type"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("web_vitals_report_unique").on(t.reportId),
    index("web_vitals_created_idx").on(t.createdAt),
  ],
);
