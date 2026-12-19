/**
 * Phone listing filters live in the URL so every filtered view is a shareable,
 * server-rendered page. This module is the only place that reads or writes
 * those search params.
 */

export const PAGE_SIZE = 24;

export const SORTS = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  newest: "Newest",
  battery: "Biggest battery",
} as const;
export type Sort = keyof typeof SORTS;

export const SCREEN_SIZES = {
  compact: { label: "Compact (under 6.2\")", min: 0, max: 6.2 },
  standard: { label: "Standard (6.2\"–6.6\")", min: 6.2, max: 6.6 },
  large: { label: "Large (over 6.6\")", min: 6.6, max: 99 },
} as const;
export type ScreenSize = keyof typeof SCREEN_SIZES;

export const STORAGE_OPTIONS = [32, 64, 128, 256, 512, 1024] as const;
export const RAM_OPTIONS = [4, 6, 8, 12] as const;
export const BATTERY_OPTIONS = [4000, 4500, 5000, 6000] as const;
export const YEAR_OPTIONS = [2021, 2020, 2019, 2018] as const;

export type PhoneFilters = {
  q: string;
  brands: string[];
  os: "android" | "ios" | null;
  minPrice: number | null;
  maxPrice: number | null;
  storage: number[];
  minRam: number | null;
  fiveG: boolean;
  screen: ScreenSize | null;
  minBattery: number | null;
  years: number[];
  sort: Sort;
  page: number;
};

export type SearchParams = Record<string, string | string[] | undefined>;

function all(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return (Array.isArray(value) ? value : [value]).flatMap((v) => v.split(",")).filter(Boolean);
}

function one(value: string | string[] | undefined): string | undefined {
  return all(value)[0];
}

function positiveInt(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n > 0 ? n : null;
}

function allowed<T extends number>(values: string[], options: readonly T[]): T[] {
  return [...new Set(values.map(Number))].filter((n): n is T =>
    options.includes(n as T),
  ).sort((a, b) => a - b);
}

export function parseFilters(params: SearchParams): PhoneFilters {
  const sort = one(params.sort);
  const os = one(params.os);
  const screen = one(params.screen);
  const minRam = positiveInt(one(params.ram));
  const minBattery = positiveInt(one(params.battery));
  let minPrice = positiveInt(one(params.min));
  let maxPrice = positiveInt(one(params.max));
  if (minPrice && maxPrice && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];

  return {
    q: (one(params.q) ?? "").trim().slice(0, 60),
    brands: [...new Set(all(params.brand).map((b) => b.toLowerCase()))]
      .filter((b) => /^[a-z0-9-]{1,40}$/.test(b))
      .sort(),
    os: os === "android" || os === "ios" ? os : null,
    minPrice,
    maxPrice,
    storage: allowed(all(params.storage), STORAGE_OPTIONS),
    minRam: minRam && (RAM_OPTIONS as readonly number[]).includes(minRam) ? minRam : null,
    fiveG: one(params["5g"]) === "1",
    screen: screen && screen in SCREEN_SIZES ? (screen as ScreenSize) : null,
    minBattery:
      minBattery && (BATTERY_OPTIONS as readonly number[]).includes(minBattery) ? minBattery : null,
    years: allowed(all(params.year), YEAR_OPTIONS),
    sort: sort && sort in SORTS ? (sort as Sort) : "featured",
    page: positiveInt(one(params.page)) ?? 1,
  };
}

/** Serializes filters back to a query string, omitting defaults. */
export function toSearchParams(filters: Partial<PhoneFilters>): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  for (const b of filters.brands ?? []) params.append("brand", b);
  if (filters.os) params.set("os", filters.os);
  if (filters.minPrice) params.set("min", String(filters.minPrice));
  if (filters.maxPrice) params.set("max", String(filters.maxPrice));
  for (const s of filters.storage ?? []) params.append("storage", String(s));
  if (filters.minRam) params.set("ram", String(filters.minRam));
  if (filters.fiveG) params.set("5g", "1");
  if (filters.screen) params.set("screen", filters.screen);
  if (filters.minBattery) params.set("battery", String(filters.minBattery));
  for (const y of filters.years ?? []) params.append("year", String(y));
  if (filters.sort && filters.sort !== "featured") params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  return params;
}

export function phonesHref(filters: Partial<PhoneFilters>): string {
  const query = toSearchParams(filters).toString();
  return query ? `/phones?${query}` : "/phones";
}

export function activeFilterCount(filters: PhoneFilters): number {
  return (
    (filters.q ? 1 : 0) +
    filters.brands.length +
    (filters.os ? 1 : 0) +
    (filters.minPrice || filters.maxPrice ? 1 : 0) +
    filters.storage.length +
    (filters.minRam ? 1 : 0) +
    (filters.fiveG ? 1 : 0) +
    (filters.screen ? 1 : 0) +
    (filters.minBattery ? 1 : 0) +
    filters.years.length
  );
}
