import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, lte, ne, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { PAGE_SIZE, SCREEN_SIZES, type PhoneFilters } from "./filters";

const { brands, devices, deviceVariants } = schema;

const minStorage = sql<number>`(select min(${deviceVariants.storageGb}) from ${deviceVariants} where ${deviceVariants.deviceId} = ${devices.id})`;
const maxStorage = sql<number>`(select max(${deviceVariants.storageGb}) from ${deviceVariants} where ${deviceVariants.deviceId} = ${devices.id})`;

const summaryColumns = {
  id: devices.id,
  slug: devices.slug,
  name: devices.name,
  model: devices.model,
  brandName: brands.name,
  brandSlug: brands.slug,
  basePriceCents: devices.basePriceCents,
  has5g: devices.has5g,
  displayInches: devices.displayInches,
  batteryMah: devices.batteryMah,
  mainCameraMp: devices.mainCameraMp,
  ramGb: devices.ramGb,
  releaseYear: devices.releaseYear,
  colors: devices.colors,
  minStorageGb: minStorage,
  maxStorageGb: maxStorage,
};

export type PhoneSummary = {
  id: number;
  slug: string;
  name: string;
  model: string;
  brandName: string;
  brandSlug: string;
  basePriceCents: number;
  has5g: boolean;
  displayInches: number;
  batteryMah: number;
  mainCameraMp: number | null;
  ramGb: number;
  releaseYear: number;
  colors: schema.DeviceColor[];
  minStorageGb: number;
  maxStorageGb: number;
};

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}

function whereFor(filters: PhoneFilters): SQL | undefined {
  const conditions: (SQL | undefined)[] = [];
  if (filters.q) conditions.push(ilike(devices.name, `%${escapeLike(filters.q)}%`));
  if (filters.brands.length) conditions.push(inArray(brands.slug, filters.brands));
  if (filters.os) conditions.push(eq(devices.os, filters.os));
  if (filters.minPrice) conditions.push(gte(devices.basePriceCents, filters.minPrice * 100));
  if (filters.maxPrice) conditions.push(lte(devices.basePriceCents, filters.maxPrice * 100 + 99));
  if (filters.minRam) conditions.push(gte(devices.maxRamGb, filters.minRam));
  if (filters.fiveG) conditions.push(eq(devices.has5g, true));
  if (filters.minBattery) conditions.push(gte(devices.batteryMah, filters.minBattery));
  if (filters.years.length) conditions.push(inArray(devices.releaseYear, filters.years));
  if (filters.screen) {
    const { min, max } = SCREEN_SIZES[filters.screen];
    conditions.push(gte(devices.displayInches, min), sql`${devices.displayInches} < ${max}`);
  }
  if (filters.storage.length) {
    conditions.push(
      sql`exists (select 1 from ${deviceVariants} where ${deviceVariants.deviceId} = ${devices.id} and ${inArray(deviceVariants.storageGb, filters.storage)})`,
    );
  }
  return and(...conditions);
}

function orderFor(sort: PhoneFilters["sort"]) {
  switch (sort) {
    case "price-asc":
      return [asc(devices.basePriceCents), asc(devices.id)];
    case "price-desc":
      return [desc(devices.basePriceCents), asc(devices.id)];
    case "newest":
      return [desc(devices.releaseYear), sql`${devices.releaseDate} desc nulls last`, asc(devices.id)];
    case "battery":
      return [desc(devices.batteryMah), asc(devices.id)];
    default:
      return [desc(devices.popularity), asc(devices.id)];
  }
}

export async function searchPhones(filters: PhoneFilters) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const where = whereFor(filters);
  const [items, [{ total }]] = await Promise.all([
    db()
      .select(summaryColumns)
      .from(devices)
      .innerJoin(brands, eq(devices.brandId, brands.id))
      .where(where)
      .orderBy(...orderFor(filters.sort))
      .limit(PAGE_SIZE)
      .offset((filters.page - 1) * PAGE_SIZE),
    db()
      .select({ total: count() })
      .from(devices)
      .innerJoin(brands, eq(devices.brandId, brands.id))
      .where(where),
  ]);

  return {
    items: items as PhoneSummary[],
    total,
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getFacets() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const [brandRows, [range]] = await Promise.all([
    db()
      .select({ slug: brands.slug, name: brands.name, count: count(devices.id) })
      .from(brands)
      .innerJoin(devices, eq(devices.brandId, brands.id))
      .groupBy(brands.id)
      .orderBy(desc(count(devices.id)), asc(brands.name)),
    db()
      .select({
        total: count(),
        minPrice: sql<number>`min(${devices.basePriceCents})`,
        maxPrice: sql<number>`max(${devices.basePriceCents})`,
      })
      .from(devices),
  ]);

  return { brands: brandRows, total: range.total, minPriceCents: range.minPrice, maxPriceCents: range.maxPrice };
}

export async function getFeaturedPhones(limit = 8) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db()
    .select(summaryColumns)
    .from(devices)
    .innerJoin(brands, eq(devices.brandId, brands.id))
    .orderBy(desc(devices.popularity), asc(devices.id))
    .limit(limit);
  return rows as PhoneSummary[];
}

/** Slugs to prerender at build time; the rest render on first visit. */
export async function getTopPhoneSlugs(limit = 60) {
  const rows = await db()
    .select({ slug: devices.slug })
    .from(devices)
    .orderBy(desc(devices.popularity), asc(devices.id))
    .limit(limit);
  return rows.map((r) => r.slug);
}

export async function getPhone(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", `phone:${slug}`);

  const [device] = await db()
    .select({ device: devices, brandName: brands.name, brandSlug: brands.slug })
    .from(devices)
    .innerJoin(brands, eq(devices.brandId, brands.id))
    .where(eq(devices.slug, slug))
    .limit(1);
  if (!device) return null;

  const variants = await db()
    .select()
    .from(deviceVariants)
    .where(eq(deviceVariants.deviceId, device.device.id))
    .orderBy(asc(deviceVariants.storageGb), asc(deviceVariants.ramGb));

  return { ...device.device, brandName: device.brandName, brandSlug: device.brandSlug, variants };
}

export type PhoneDetail = NonNullable<Awaited<ReturnType<typeof getPhone>>>;

export async function getSimilarPhones(deviceId: number, brandId: number, priceCents: number) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db()
    .select(summaryColumns)
    .from(devices)
    .innerJoin(brands, eq(devices.brandId, brands.id))
    .where(and(eq(devices.brandId, brandId), ne(devices.id, deviceId)))
    .orderBy(sql`abs(${devices.basePriceCents} - ${priceCents})`, desc(devices.popularity))
    .limit(4);
  return rows as PhoneSummary[];
}
