import { describe, expect, it } from "vitest";
import { activeFilterCount, parseFilters, phonesHref, toSearchParams } from "./filters";

describe("parseFilters", () => {
  it("returns defaults for an empty query", () => {
    expect(parseFilters({})).toEqual({
      q: "",
      brands: [],
      os: null,
      minPrice: null,
      maxPrice: null,
      storage: [],
      minRam: null,
      fiveG: false,
      screen: null,
      minBattery: null,
      years: [],
      sort: "featured",
      page: 1,
    });
  });

  it("reads repeated and comma-separated values", () => {
    const filters = parseFilters({ brand: ["Samsung", "apple,google"], storage: "256,128", year: "2020" });
    expect(filters.brands).toEqual(["apple", "google", "samsung"]);
    expect(filters.storage).toEqual([128, 256]);
    expect(filters.years).toEqual([2020]);
  });

  it("drops values outside the allowed options", () => {
    const filters = parseFilters({
      os: "windows",
      storage: ["100", "64"],
      ram: "7",
      battery: "4500",
      screen: "huge",
      sort: "random",
      page: "-2",
      brand: "bad brand!",
    });
    expect(filters).toMatchObject({
      os: null,
      storage: [64],
      minRam: null,
      minBattery: 4500,
      screen: null,
      sort: "featured",
      page: 1,
      brands: [],
    });
  });

  it("swaps an inverted price range", () => {
    expect(parseFilters({ min: "900", max: "300" })).toMatchObject({ minPrice: 300, maxPrice: 900 });
  });
});

describe("toSearchParams", () => {
  it("round-trips through parseFilters", () => {
    const filters = parseFilters({
      q: "galaxy",
      brand: ["samsung"],
      os: "android",
      max: "800",
      storage: ["128", "256"],
      "5g": "1",
      sort: "price-asc",
      page: "3",
    });
    const params = Object.fromEntries(
      [...new Set(toSearchParams(filters).keys())].map((k) => [k, toSearchParams(filters).getAll(k)]),
    );
    expect(parseFilters(params)).toEqual(filters);
  });

  it("omits defaults so the canonical URL stays short", () => {
    expect(phonesHref(parseFilters({ sort: "featured", page: "1" }))).toBe("/phones");
    expect(phonesHref({ brands: ["apple"], fiveG: true })).toBe("/phones?brand=apple&5g=1");
  });
});

describe("activeFilterCount", () => {
  it("counts each selected value", () => {
    expect(activeFilterCount(parseFilters({ brand: ["a", "b"], "5g": "1", min: "100" }))).toBe(4);
  });
});
