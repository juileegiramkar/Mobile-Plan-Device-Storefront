import { formatData } from "@/lib/format";

type PlanLike = {
  highSpeedDataGb: number | null;
  premiumDataGb: number | null;
  hotspotGb: number;
  videoQuality: string;
  has5g: boolean;
  internationalTexting: boolean;
  internationalDataCountries: number;
  isUnlimited: boolean;
};

export type FeatureRow = { label: string; value: string; included: boolean };

/** The rows both plan layouts compare, in display order. */
export function planFeatures(plan: PlanLike): FeatureRow[] {
  return [
    { label: "Data", value: formatData(plan.highSpeedDataGb), included: true },
    {
      label: "Premium data",
      value: plan.isUnlimited && plan.premiumDataGb === null ? "Unlimited" : formatData(plan.premiumDataGb),
      included: true,
    },
    { label: "Mobile hotspot", value: `${plan.hotspotGb} GB`, included: plan.hotspotGb > 0 },
    { label: "Video streaming", value: plan.videoQuality, included: true },
    { label: "5G access", value: plan.has5g ? "Included" : "Not included", included: plan.has5g },
    {
      label: "International texting",
      value: plan.internationalTexting ? "Included" : "Not included",
      included: plan.internationalTexting,
    },
    {
      label: "Data abroad",
      value:
        plan.internationalDataCountries === 0
          ? "Not included"
          : plan.internationalDataCountries <= 2
            ? "Mexico and Canada"
            : `${plan.internationalDataCountries} countries`,
      included: plan.internationalDataCountries > 0,
    },
  ];
}
