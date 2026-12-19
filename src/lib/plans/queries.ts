import "server-only";
import { asc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";

export type Plan = typeof schema.plans.$inferSelect;

export async function getPlans(): Promise<Plan[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("plans");
  return db().select().from(schema.plans).orderBy(asc(schema.plans.sortOrder));
}
