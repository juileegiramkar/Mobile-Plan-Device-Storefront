import { PALETTE, paletteFor } from "./colors";

/** One record of devices.json in the source dataset. */
export type RawDevice = {
  id: string;
  brand_id: string;
  name: string;
  released_at: string;
  os: string;
  display_size: string;
  display_resolution: string;
  camera_pixels: string;
  ram: string;
  chipset: string;
  battery_size: string;
  specifications: string;
};

export type DeviceForm = "bar" | "notch" | "fold" | "flip";

export type ParsedVariant = { storageGb: number; ramGb: number; priceCents: number };

export type ParsedPhone = {
  slug: string;
  brand: string;
  name: string;
  model: string;
  sourceId: string;
  releaseYear: number;
  releaseDate: string | null;
  os: "android" | "ios";
  osVersion: string;
  form: DeviceForm;
  displayInches: number;
  resolution: string | null;
  chipset: string | null;
  ramGb: number;
  maxRamGb: number;
  batteryMah: number;
  mainCameraMp: number | null;
  selfieCameraMp: number | null;
  weightGrams: number | null;
  has5g: boolean;
  hasNfc: boolean;
  hasWirelessCharging: boolean;
  hasHeadphoneJack: boolean;
  basePriceCents: number;
  /** The price as listed in the dataset, before conversion to USD. */
  listedPrice: string;
  variants: ParsedVariant[];
  colors: { name: string; swatch: string; imageKey: string }[];
  specs: { title: string; rows: [string, string][] }[];
  featuredScore: number;
};

export type ParseResult = { ok: true; phone: ParsedPhone } | { ok: false; reason: string };

const MIN_YEAR = 2018;
const MAX_YEAR = 2021;

// Approximate 2021 exchange rates, matching when the dataset was collected.
const TO_USD = { USD: 1, EUR: 1.18, GBP: 1.37, INR: 0.0135 } as const;

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

const CAMERA_KEYS = ["Single", "Dual", "Triple", "Quad", "Five", "Penta", "Dual or Triple"];

const BRAND_BOOST: Record<string, number> = {
  Apple: 40, Samsung: 35, Google: 30, OnePlus: 25, Motorola: 15, Xiaomi: 15, Sony: 10, Nokia: 10,
};

export function decodeEntities(value: string): string {
  return value
    .replace(/&#36;/g, "$")
    .replace(/&#8364;/g, "€")
    .replace(/&#163;/g, "£")
    .replace(/&#8377;/g, "₹")
    .replace(/&thinsp;/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"');
}

export function clean(value: string | undefined): string {
  if (!value) return "";
  return decodeEntities(value)
    .replace(/\r?\n\s*/g, "; ")
    .replace(/\s+/g, " ")
    .replace(/^[;\s]+|[;\s]+$/g, "")
    .trim();
}

function num(value: string | undefined): number | null {
  if (!value) return null;
  const match = /(\d+(?:\.\d+)?)/.exec(value.replace(/,/g, ""));
  return match ? Number(match[1]) : null;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Converts "$826.00 / €1,018.37" or "About 300 EUR" to US dollars. */
export function parsePriceUsd(listed: string): number | null {
  const s = decodeEntities(listed);
  const amount = (pattern: RegExp) => {
    const m = pattern.exec(s);
    return m ? Number(m[1].replace(/,/g, "")) : null;
  };
  const candidates: [number | null, keyof typeof TO_USD][] = [
    [amount(/\$\s*([\d,]+(?:\.\d+)?)/), "USD"],
    [amount(/About\s+([\d,.]+)\s+USD/i), "USD"],
    [amount(/€\s*([\d,]+(?:\.\d+)?)/), "EUR"],
    [amount(/About\s+([\d,.]+)\s+EUR/i), "EUR"],
    [amount(/£\s*([\d,]+(?:\.\d+)?)/), "GBP"],
    [amount(/About\s+([\d,.]+)\s+GBP/i), "GBP"],
    [amount(/₹\s*([\d,]+(?:\.\d+)?)/), "INR"],
    [amount(/About\s+([\d,.]+)\s+INR/i), "INR"],
  ];
  for (const [value, currency] of candidates) {
    if (value && value > 0) return value * TO_USD[currency];
  }
  return null;
}

/** Rounds up to a retail price ending in .99, in cents. */
export function retailCents(usd: number): number {
  return Math.ceil(usd / 10) * 1000 - 1;
}

/** "128GB 8GB RAM, 256GB 12GB RAM" -> [{128, 8}, {256, 12}] */
export function parseMemoryConfigs(internal: string): { storageGb: number; ramGb: number }[] {
  const configs: { storageGb: number; ramGb: number }[] = [];
  const pattern = /(\d+(?:\.\d+)?)\s*(GB|TB)\s+(\d+(?:\.\d+)?)\s*(GB|MB)\s+RAM/gi;
  for (const m of internal.matchAll(pattern)) {
    const storageGb = Number(m[1]) * (m[2].toUpperCase() === "TB" ? 1024 : 1);
    const ramGb = Number(m[3]) / (m[4].toUpperCase() === "MB" ? 1024 : 1);
    if (storageGb < 16) continue;
    if (!configs.some((c) => c.storageGb === storageGb && c.ramGb === ramGb)) {
      configs.push({ storageGb, ramGb: Math.round(ramGb * 10) / 10 });
    }
  }
  return configs.sort((a, b) => a.storageGb - b.storageGb || a.ramGb - b.ramGb).slice(0, 6);
}

/**
 * The dataset lists one price per model. Larger configurations are priced with
 * typical carrier step-ups: more for each storage doubling, less for extra RAM.
 */
export function priceVariants(
  baseCents: number,
  configs: { storageGb: number; ramGb: number }[],
): ParsedVariant[] {
  const base = configs[0];
  const baseUsd = baseCents / 100;
  const storageStep = baseUsd < 300 ? 30 : baseUsd < 700 ? 60 : 100;
  const ramStep = baseUsd < 300 ? 20 : 40;
  return configs.map((c, i) => {
    if (i === 0) return { ...c, priceCents: baseCents };
    const storageSteps = Math.log2(c.storageGb / base.storageGb);
    const ramSteps = Math.max(0, c.ramGb - base.ramGb) / 2;
    const usd = baseUsd + storageSteps * storageStep + ramSteps * ramStep;
    return { ...c, priceCents: retailCents(usd) };
  });
}

export function parseRelease(releasedAt: string): { year: number; date: string | null } | null {
  const m = /^Released\s+(\d{4})(?:,\s*([A-Za-z]+)(?:\s+(\d{1,2}))?)?/.exec(releasedAt.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = m[2] ? MONTHS.indexOf(m[2].toLowerCase()) : -1;
  if (month < 0) return { year, date: null };
  const day = m[3] ? Number(m[3]) : 1;
  return {
    year,
    date: `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
  };
}

export function formFor(name: string): DeviceForm {
  if (/fold/i.test(name)) return "fold";
  if (/flip|razr/i.test(name)) return "flip";
  if (/iphone\s+(x|1[1-9])/i.test(name)) return "notch";
  return "bar";
}

export function parseColors(value: string, form: DeviceForm) {
  const seen = new Set<string>();
  const colors: ParsedPhone["colors"] = [];
  for (const part of clean(value).split(/[,/;]/)) {
    const name = part
      .trim()
      .replace(/\s+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    if (!name || name.length > 28 || seen.has(name.toLowerCase())) continue;
    if (/cover|exchangeable|\d/.test(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const palette = paletteFor(name);
    colors.push({ name, swatch: PALETTE[palette], imageKey: `${form}-${palette}` });
    if (colors.length === 6) break;
  }
  if (colors.length === 0) {
    colors.push({ name: "Black", swatch: PALETTE.black, imageKey: `${form}-black` });
  }
  return colors;
}

function firstLine(value: string | undefined): string {
  return decodeEntities(value ?? "").split(/\r?\n/)[0].trim();
}

function cleanChipset(raw: RawDevice, specs: Record<string, string>): string | null {
  const value = clean(raw.chipset) || firstLine(specs.Chipset);
  const chip = value
    .replace(/\s*\(\d+\s*nm\)/gi, "")
    .replace(/\s+-\s+.*$/, "")
    .trim();
  return chip || null;
}

function selfieMp(specs: Record<string, string>): number | null {
  // Camera sections were flattened into one object, so the main and selfie
  // cameras share keys such as "Single". The selfie section comes last.
  const keys = Object.keys(specs).filter((k) => CAMERA_KEYS.includes(k));
  const last = keys.at(-1);
  return last ? num(specs[last]) : null;
}

function hasWirelessCharging(charging: string | undefined): boolean {
  return decodeEntities(charging ?? "")
    .split(/\r?\n/)
    .some((line) => /wireless/i.test(line) && !/reverse/i.test(line));
}

function specSections(raw: RawDevice, specs: Record<string, string>, selfie: number | null) {
  const sections: { title: string; rows: [string, string | undefined][] }[] = [
    {
      title: "Display",
      rows: [["Size", specs.Size], ["Resolution", specs.Resolution], ["Protection", specs.Protection]],
    },
    {
      title: "Platform",
      rows: [["OS", specs.OS], ["Chipset", specs.Chipset], ["CPU", specs.CPU], ["GPU", specs.GPU]],
    },
    { title: "Memory", rows: [["Internal", specs.Internal], ["Card slot", specs["Card slot"]]] },
    {
      title: "Camera",
      rows: [
        ["Main", raw.camera_pixels.trim() ? `${clean(raw.camera_pixels)}` : ""],
        ["Video", specs.Video],
        ["Selfie", selfie ? `${selfie} MP` : ""],
      ],
    },
    { title: "Battery", rows: [["Type", specs.Type], ["Charging", specs.Charging]] },
    {
      title: "Body",
      rows: [
        ["Dimensions", specs.Dimensions],
        ["Weight", specs.Weight],
        ["Build", specs.Build],
        ["SIM", specs.SIM],
      ],
    },
    {
      title: "Connectivity",
      rows: [
        ["Network", specs.Technology],
        ["Wi-Fi", specs.WLAN],
        ["Bluetooth", specs.Bluetooth],
        ["NFC", specs.NFC],
        ["USB", specs.USB],
        ["Headphone jack", specs["3.5mm jack "]],
      ],
    },
    { title: "Features", rows: [["Sensors", specs.Sensors]] },
  ];

  return sections
    .map((section) => ({
      title: section.title,
      rows: section.rows
        .map(([label, value]) => [label, clean(value)] as [string, string])
        .filter(([, value]) => value.length > 0),
    }))
    .filter((section) => section.rows.length > 0);
}

export function parsePhone(raw: RawDevice, brand: string): ParseResult {
  const name = raw.name.trim();
  if (/\b(tab|pad|mediapad|watch|band)\b/i.test(name)) return { ok: false, reason: "not a phone" };

  const release = parseRelease(raw.released_at);
  if (!release) return { ok: false, reason: "not released" };
  if (release.year < MIN_YEAR || release.year > MAX_YEAR) return { ok: false, reason: "out of year range" };

  const os = /\biOS\b/.test(raw.os) ? "ios" : /android/i.test(raw.os) ? "android" : null;
  if (!os) return { ok: false, reason: "not android or ios" };

  let specs: Record<string, string>;
  try {
    specs = JSON.parse(raw.specifications || "{}");
  } catch {
    return { ok: false, reason: "bad specifications" };
  }

  const form = formFor(name);
  const displayInches = num(raw.display_size);
  if (!displayInches || displayInches < 4 || displayInches > 8.5) return { ok: false, reason: "no display size" };
  if (displayInches >= 7.5 && form !== "fold") return { ok: false, reason: "not a phone" };

  const batteryMah = num(raw.battery_size);
  if (!batteryMah || batteryMah < 1000 || batteryMah > 7500) return { ok: false, reason: "no battery" };

  const configs = parseMemoryConfigs(specs.Internal ?? "");
  if (configs.length === 0) return { ok: false, reason: "no memory configurations" };

  const usd = specs.Price ? parsePriceUsd(specs.Price) : null;
  if (!usd || usd < 50 || usd > 2500) return { ok: false, reason: "no price" };

  const basePriceCents = retailCents(usd);
  const variants = priceVariants(basePriceCents, configs);
  const selfie = selfieMp(specs);
  const has5g = /\b5G\b/.test(specs.Technology ?? "");
  const resolution = /(\d+\s*x\s*\d+)/.exec(raw.display_resolution)?.[1]?.replace(/\s+/g, "") ?? null;
  const model = name.toLowerCase().startsWith(brand.toLowerCase())
    ? name.slice(brand.length).trim()
    : name;
  const usdPrice = basePriceCents / 100;

  const featuredScore =
    (release.year - 2017) * 20 +
    (BRAND_BOOST[brand] ?? 0) +
    (has5g ? 15 : 0) +
    (usdPrice >= 700 ? 10 : usdPrice >= 300 ? 5 : 0) +
    (release.date ? Number(release.date.slice(5, 7)) / 2 : 0);

  return {
    ok: true,
    phone: {
      slug: slugify(name),
      brand,
      name,
      model,
      sourceId: raw.id,
      releaseYear: release.year,
      releaseDate: release.date,
      os,
      osVersion: firstLine(raw.os).replace(/,?\s*upgradable.*$/i, "").trim(),
      form,
      displayInches,
      resolution,
      chipset: cleanChipset(raw, specs),
      ramGb: Math.min(...configs.map((c) => c.ramGb)),
      maxRamGb: Math.max(...configs.map((c) => c.ramGb)),
      batteryMah,
      mainCameraMp: num(raw.camera_pixels),
      selfieCameraMp: selfie,
      weightGrams: num(specs.Weight),
      has5g,
      hasNfc: /^yes/i.test(clean(specs.NFC)),
      hasWirelessCharging: hasWirelessCharging(specs.Charging),
      hasHeadphoneJack: /^yes/i.test(clean(specs["3.5mm jack "])),
      basePriceCents,
      listedPrice: clean(specs.Price),
      variants,
      colors: parseColors(specs.Colors ?? "", form),
      specs: specSections(raw, specs, selfie),
      featuredScore: Math.round(featuredScore * 10) / 10,
    },
  };
}
