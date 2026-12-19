import { describe, expect, it } from "vitest";
import { paletteFor } from "./colors";
import {
  formFor,
  parseColors,
  parseMemoryConfigs,
  parsePhone,
  parsePriceUsd,
  parseRelease,
  priceVariants,
  retailCents,
  slugify,
  type RawDevice,
} from "./parse-phone";

describe("parsePriceUsd", () => {
  it("prefers the US dollar price", () => {
    expect(parsePriceUsd("&#36;&thinsp;826.00 / &#8364;&thinsp;1,018.37")).toBe(826);
  });

  it("converts other currencies with 2021 rates", () => {
    expect(parsePriceUsd("About 300 EUR")).toBeCloseTo(354);
    expect(parsePriceUsd("&#163;&thinsp;100.00")).toBeCloseTo(137);
    expect(parsePriceUsd("About 10000 INR")).toBeCloseTo(135);
  });

  it("returns null for prices it cannot read", () => {
    expect(parsePriceUsd("About BTC 0.15/ETH 4.78(crypto curr)")).toBeNull();
  });
});

describe("retailCents", () => {
  it("rounds up to a price ending in .99", () => {
    expect(retailCents(826)).toBe(82999);
    expect(retailCents(830)).toBe(82999);
    expect(retailCents(105)).toBe(10999);
  });
});

describe("parseMemoryConfigs", () => {
  it("reads storage and RAM pairs, including TB and MB", () => {
    expect(parseMemoryConfigs("1TB 12GB RAM, 128GB 8GB RAM, 32GB 512MB RAM")).toEqual([
      { storageGb: 32, ramGb: 0.5 },
      { storageGb: 128, ramGb: 8 },
      { storageGb: 1024, ramGb: 12 },
    ]);
  });

  it("drops duplicates and storage below 16 GB", () => {
    expect(parseMemoryConfigs("8GB 1GB RAM, 64GB 4GB RAM, 64GB 4GB RAM, eMMC 5.1")).toEqual([
      { storageGb: 64, ramGb: 4 },
    ]);
  });
});

describe("priceVariants", () => {
  it("adds a step for each storage doubling and for extra RAM", () => {
    const configs = [
      { storageGb: 128, ramGb: 8 },
      { storageGb: 256, ramGb: 8 },
      { storageGb: 256, ramGb: 12 },
    ];
    expect(priceVariants(79999, configs).map((v) => v.priceCents)).toEqual([79999, 89999, 97999]);
  });
});

describe("parseRelease", () => {
  it("reads year, month and day", () => {
    expect(parseRelease("Released 2021, January 29")).toEqual({ year: 2021, date: "2021-01-29" });
    expect(parseRelease("Released 2019, March")).toEqual({ year: 2019, date: "2019-03-01" });
    expect(parseRelease("Released 2018")).toEqual({ year: 2018, date: null });
  });

  it("rejects phones that were not released", () => {
    expect(parseRelease("Exp. release 2021, November")).toBeNull();
    expect(parseRelease("Cancelled")).toBeNull();
  });
});

describe("colors and form", () => {
  it("maps marketing names to the palette", () => {
    expect(paletteFor("Phantom Navy")).toBe("navy");
    expect(paletteFor("Rose Gold")).toBe("rose");
    expect(paletteFor("Orchid grey")).toBe("gray");
    expect(paletteFor("Aurora")).toBe("gray");
  });

  it("splits, title-cases and dedupes color lists", () => {
    const colors = parseColors("Black, orchid grey, Black, User exchangeable covers", "bar");
    expect(colors.map((c) => c.name)).toEqual(["Black", "Orchid Grey"]);
    expect(colors[1].imageKey).toBe("bar-gray");
  });

  it("picks a silhouette from the model name", () => {
    expect(formFor("Samsung Galaxy Z Fold2 5G")).toBe("fold");
    expect(formFor("Motorola Razr 2019")).toBe("flip");
    expect(formFor("Apple iPhone 12 Pro")).toBe("notch");
    expect(formFor("Apple iPhone SE (2020)")).toBe("bar");
    expect(formFor("Google Pixel 5")).toBe("bar");
  });

  it("slugifies names", () => {
    expect(slugify("OnePlus 8T+ 5G")).toBe("oneplus-8t-plus-5g");
  });
});

describe("parsePhone", () => {
  const raw: RawDevice = {
    id: "1",
    brand_id: "4",
    name: "Samsung Galaxy Example 5G",
    released_at: "Released 2021, January 29",
    os: "Android 11, One UI 3.1",
    display_size: '6.8"',
    display_resolution: "1440x3200 pixels",
    camera_pixels: "108 MP ",
    ram: "12 GB RAM",
    chipset: "Exynos 2100",
    battery_size: "5000 mAh ",
    specifications: JSON.stringify({
      Technology: "GSM / LTE / 5G",
      Internal: "128GB 12GB RAM, 256GB 12GB RAM",
      Price: "&#36;&thinsp;826.00",
      Quad: "108 MP, f/1.8",
      Single: "40 MP, f/2.2",
      NFC: "Yes",
      "3.5mm jack ": "No",
      Charging: "Fast charging 25W\r\nReverse wireless charging 4.5W",
      Colors: "Phantom Black, Phantom Silver",
      Weight: "227 g (8.01 oz)",
    }),
  };

  it("normalizes a complete record", () => {
    const result = parsePhone(raw, "Samsung");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.phone).toMatchObject({
      slug: "samsung-galaxy-example-5g",
      model: "Galaxy Example 5G",
      releaseYear: 2021,
      os: "android",
      displayInches: 6.8,
      ramGb: 12,
      batteryMah: 5000,
      mainCameraMp: 108,
      selfieCameraMp: 40,
      weightGrams: 227,
      has5g: true,
      hasNfc: true,
      hasWirelessCharging: false,
      hasHeadphoneJack: false,
      basePriceCents: 82999,
    });
    expect(result.phone.variants).toHaveLength(2);
  });

  it("skips tablets and phones outside the year range", () => {
    expect(parsePhone({ ...raw, name: "Samsung Galaxy Tab S7" }, "Samsung")).toEqual({
      ok: false,
      reason: "not a phone",
    });
    expect(parsePhone({ ...raw, released_at: "Released 2016, May" }, "Samsung")).toEqual({
      ok: false,
      reason: "out of year range",
    });
  });
});
