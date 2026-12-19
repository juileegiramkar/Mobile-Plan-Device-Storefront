import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlansView } from "@/components/plans/plans-view";
import { experimentMode, isPlanLayout, PLAN_LAYOUTS } from "@/lib/experiments/plan-layout";

/** Both layouts are prerendered; the proxy picks one per visitor. */
export function generateStaticParams() {
  return PLAN_LAYOUTS.map((layout) => ({ layout }));
}

export const metadata: Metadata = {
  title: "Compare plans",
  description: "Compare Aster Mobile plans side by side: data, hotspot, streaming quality and international use.",
  alternates: { canonical: "/plans" },
};

export default async function PlanLayoutPage({ params }: PageProps<"/plans/v/[layout]">) {
  const { layout } = await params;
  if (!isPlanLayout(layout)) notFound();
  return <PlansView layout={layout} logExposure={experimentMode() === "on"} />;
}
