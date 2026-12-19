import "server-only";
import { asc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import type { FlagState } from "./evaluate";

export type Flag = typeof schema.featureFlags.$inferSelect;

export async function getFlags(): Promise<Flag[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("flags");
  return db().select().from(schema.featureFlags).orderBy(asc(schema.featureFlags.key));
}

export function toFlagStates(flags: Flag[]): FlagState[] {
  return flags.map(({ key, enabled, rolloutPercent }) => ({ key, enabled, rolloutPercent }));
}
