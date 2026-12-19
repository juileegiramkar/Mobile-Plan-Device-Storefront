import type { Metadata } from "next";
import { PlansView } from "@/components/plans/plans-view";
import { CONTROL_LAYOUT } from "@/lib/experiments/plan-layout";

export const metadata: Metadata = {
  title: "Compare plans",
  description: "Compare Aster Mobile plans side by side: data, hotspot, streaming quality and international use.",
};

/**
 * The proxy rewrites /plans to /plans/v/<layout> for the A/B test. This page
 * only renders if the proxy is skipped, and shows the control layout.
 */
export default function PlansPage() {
  return <PlansView layout={CONTROL_LAYOUT} logExposure={false} />;
}
