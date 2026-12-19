import { bucket } from "@/lib/flags/evaluate";

/**
 * A/B test: does a side-by-side comparison table sell more plans than the
 * card layout? The proxy assigns each visitor a variant from a hash of their
 * visitor id and rewrites /plans to /plans/v/<variant>, so both layouts stay
 * static pages and a visitor keeps the same layout on every visit.
 */
export const PLAN_LAYOUT_EXPERIMENT = "plan-layout";
export const PLAN_LAYOUTS = ["cards", "table"] as const;
export type PlanLayout = (typeof PLAN_LAYOUTS)[number];
export const CONTROL_LAYOUT: PlanLayout = "cards";

export function isPlanLayout(value: unknown): value is PlanLayout {
  return typeof value === "string" && (PLAN_LAYOUTS as readonly string[]).includes(value);
}

/**
 * `PLAN_LAYOUT_EXPERIMENT` env var: unset or "on" runs the 50/50 test,
 * "off" shows everyone the control, a layout name ships that layout to all.
 */
export function experimentMode(value = process.env.PLAN_LAYOUT_EXPERIMENT): "on" | "off" | PlanLayout {
  if (!value || value === "on") return "on";
  if (isPlanLayout(value)) return value;
  return "off";
}

export function assignPlanLayout(visitorId: string, mode = experimentMode()): PlanLayout {
  if (mode === "off") return CONTROL_LAYOUT;
  if (mode !== "on") return mode;
  return bucket(`${PLAN_LAYOUT_EXPERIMENT}:${visitorId}`) < 50 ? "cards" : "table";
}
