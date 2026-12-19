import "server-only";
import { cookies } from "next/headers";
import { after } from "next/server";
import { db, schema } from "@/db";
import { isUuid, VISITOR_COOKIE, visitorCookieOptions } from "@/lib/visitor";
import { assignPlanLayout, PLAN_LAYOUT_EXPERIMENT, type PlanLayout } from "./plan-layout";

export type ExperimentEvent = "exposure" | "add_plan" | "checkout";

export async function recordEvent(visitorId: string, variant: PlanLayout, event: ExperimentEvent) {
  await db()
    .insert(schema.experimentEvents)
    .values({ experimentKey: PLAN_LAYOUT_EXPERIMENT, variant, visitorId, event })
    .onConflictDoNothing();
}

/**
 * Returns the visitor id, creating the cookie if the proxy has not set one
 * yet. Only callable where cookies can be written (server actions).
 */
export async function ensureVisitorId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(VISITOR_COOKIE)?.value;
  if (isUuid(existing)) return existing;
  const id = crypto.randomUUID();
  jar.set(VISITOR_COOKIE, id, visitorCookieOptions);
  return id;
}

/**
 * Logs a conversion for the plan layout experiment after the response is
 * sent, so a logging failure never blocks adding to cart or checkout. The
 * results query only counts conversions from visitors who saw a layout.
 */
export async function recordConversion(event: Exclude<ExperimentEvent, "exposure">) {
  const visitorId = (await cookies()).get(VISITOR_COOKIE)?.value;
  if (!isUuid(visitorId)) return;
  after(async () => {
    try {
      await recordEvent(visitorId, assignPlanLayout(visitorId), event);
    } catch (error) {
      console.error("Failed to record experiment event", error);
    }
  });
}
