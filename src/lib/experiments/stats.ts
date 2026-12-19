/**
 * Two-proportion z-test for comparing conversion rates of two variants.
 * Good enough for a storefront dashboard; it assumes reasonably large samples
 * (at least ~5 conversions and ~5 non-conversions per arm).
 */

export type Arm = { visitors: number; conversions: number };

export type Comparison = {
  rateA: number;
  rateB: number;
  /** Relative change of B over A, e.g. 0.12 for +12%. Null when A has no conversions. */
  lift: number | null;
  z: number;
  /** Two-sided p-value. */
  pValue: number;
  /** True when both arms have enough data for the normal approximation. */
  enoughData: boolean;
};

/** Abramowitz-Stegun 7.1.26 approximation of erf; error below 1.5e-7. */
function erf(x: number): number {
  const sign = Math.sign(x);
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);
  return sign * y;
}

export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

export function compareArms(a: Arm, b: Arm): Comparison {
  const rateA = a.visitors ? a.conversions / a.visitors : 0;
  const rateB = b.visitors ? b.conversions / b.visitors : 0;
  const lift = rateA > 0 ? rateB / rateA - 1 : null;

  const pooled = a.visitors + b.visitors ? (a.conversions + b.conversions) / (a.visitors + b.visitors) : 0;
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / (a.visitors || 1) + 1 / (b.visitors || 1)));
  const z = se > 0 ? (rateB - rateA) / se : 0;
  const pValue = se > 0 ? 2 * (1 - normalCdf(Math.abs(z))) : 1;

  const enough = (arm: Arm) => arm.conversions >= 5 && arm.visitors - arm.conversions >= 5;
  return { rateA, rateB, lift, z, pValue, enoughData: enough(a) && enough(b) };
}
