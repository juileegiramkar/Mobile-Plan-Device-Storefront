import "server-only";
import { desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { createFlagChecker } from "@/lib/flags/evaluate";
import { getFlags, toFlagStates } from "@/lib/flags/queries";
import { isLive, type PromotionRule } from "./engine";
import { conditionsSchema, rewardSchema } from "./schema";

export type StorefrontPromotion = PromotionRule & { description: string; terms: string; showInBanner: boolean };

/** Active promotion rows, validated. Invalid rows are skipped and logged. */
export async function getPromotionRules(): Promise<StorefrontPromotion[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("promotions");

  const rows = await db()
    .select()
    .from(schema.promotions)
    .where(eq(schema.promotions.active, true))
    .orderBy(desc(schema.promotions.priority));

  return rows.flatMap((row) => {
    const conditions = conditionsSchema.safeParse(row.conditions);
    const reward = rewardSchema.safeParse(row.reward);
    if (!conditions.success || !reward.success) {
      console.error(`Skipping promotion "${row.slug}": invalid conditions or reward`);
      return [];
    }
    return [{ ...row, conditions: conditions.data, reward: reward.data }];
  });
}

/**
 * What every visitor sees on shared, cached pages: promotions that are live
 * right now with their flags fully rolled out. Recomputed every minute or so,
 * and immediately when promotions or flags change.
 */
export async function getStorefrontPromotions() {
  "use cache";
  cacheLife("minutes");
  cacheTag("promotions", "flags");

  const [rules, flags] = await Promise.all([getPromotionRules(), getFlags()]);
  const isFlagOn = createFlagChecker(toFlagStates(flags));
  const live = rules.filter((rule) => isLive(rule, { now: new Date(), isFlagOn }));
  return {
    live,
    banners: live.filter((rule) => rule.showInBanner),
    showSitewideBanner: isFlagOn("sitewide-banner"),
  };
}
