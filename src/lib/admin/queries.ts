import "server-only";
import { asc, desc, sql } from "drizzle-orm";
import { io } from "next/cache";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { PLAN_LAYOUT_EXPERIMENT, PLAN_LAYOUTS, type PlanLayout } from "@/lib/experiments/plan-layout";
import { checkAdminAccess } from "./auth";

/**
 * The proxy already guards /admin, but server actions and pages check again:
 * a matcher change must never open the admin by accident.
 */
export async function requireAdmin() {
  const access = checkAdminAccess((await headers()).get("authorization"));
  if (access !== "ok") notFound();
  // Everything after this is per-request database reads.
  await io();
}

export type VariantResult = { variant: PlanLayout; visitors: number; addPlan: number; checkout: number };

/** Unique exposed visitors per layout, and how many of them converted. */
export async function getExperimentResults(): Promise<VariantResult[]> {
  const rows = await db().execute<{ variant: string; visitors: number; add_plan: number; checkout: number }>(sql`
    select e.variant,
      count(*)::int as visitors,
      count(*) filter (where exists (
        select 1 from experiment_events c
        where c.experiment_key = e.experiment_key and c.visitor_id = e.visitor_id
          and c.event = 'add_plan' and c.created_at >= e.created_at
      ))::int as add_plan,
      count(*) filter (where exists (
        select 1 from experiment_events c
        where c.experiment_key = e.experiment_key and c.visitor_id = e.visitor_id
          and c.event = 'checkout' and c.created_at >= e.created_at
      ))::int as checkout
    from experiment_events e
    where e.experiment_key = ${PLAN_LAYOUT_EXPERIMENT} and e.event = 'exposure'
    group by e.variant
  `);
  return PLAN_LAYOUTS.map((variant) => {
    const row = rows.find((r) => r.variant === variant);
    return { variant, visitors: row?.visitors ?? 0, addPlan: row?.add_plan ?? 0, checkout: row?.checkout ?? 0 };
  });
}

export async function getAdminFlags() {
  return db().select().from(schema.featureFlags).orderBy(asc(schema.featureFlags.key));
}

export async function getAdminPromotions() {
  return db()
    .select({
      id: schema.promotions.id,
      slug: schema.promotions.slug,
      title: schema.promotions.title,
      type: schema.promotions.type,
      flagKey: schema.promotions.flagKey,
      active: schema.promotions.active,
      startsAt: schema.promotions.startsAt,
      endsAt: schema.promotions.endsAt,
      priority: schema.promotions.priority,
    })
    .from(schema.promotions)
    .orderBy(desc(schema.promotions.priority));
}
