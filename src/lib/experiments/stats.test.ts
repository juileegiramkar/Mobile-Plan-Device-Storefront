import { describe, expect, it } from "vitest";
import { compareArms, normalCdf } from "./stats";

describe("normalCdf", () => {
  it("matches standard normal table values", () => {
    expect(normalCdf(0)).toBeCloseTo(0.5, 6);
    expect(normalCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normalCdf(-1.645)).toBeCloseTo(0.05, 3);
  });
});

describe("compareArms", () => {
  it("finds a significant difference with a large effect", () => {
    // 10% vs 13% conversion, 2,000 visitors each.
    const result = compareArms({ visitors: 2000, conversions: 200 }, { visitors: 2000, conversions: 260 });
    expect(result.rateA).toBeCloseTo(0.1);
    expect(result.rateB).toBeCloseTo(0.13);
    expect(result.lift).toBeCloseTo(0.3);
    expect(result.z).toBeCloseTo(2.97, 2);
    expect(result.pValue).toBeLessThan(0.01);
    expect(result.enoughData).toBe(true);
  });

  it("does not call a small sample significant", () => {
    const result = compareArms({ visitors: 40, conversions: 4 }, { visitors: 40, conversions: 6 });
    expect(result.pValue).toBeGreaterThan(0.05);
    expect(result.enoughData).toBe(false);
  });

  it("handles empty arms without dividing by zero", () => {
    const result = compareArms({ visitors: 0, conversions: 0 }, { visitors: 0, conversions: 0 });
    expect(result).toMatchObject({ rateA: 0, rateB: 0, lift: null, z: 0, pValue: 1 });
  });

  it("is symmetric in sign", () => {
    const ab = compareArms({ visitors: 500, conversions: 50 }, { visitors: 500, conversions: 70 });
    const ba = compareArms({ visitors: 500, conversions: 70 }, { visitors: 500, conversions: 50 });
    expect(ab.z).toBeCloseTo(-ba.z);
    expect(ab.pValue).toBeCloseTo(ba.pValue);
  });
});
