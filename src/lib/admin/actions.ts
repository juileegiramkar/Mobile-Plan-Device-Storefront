"use server";

import { eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "./queries";

const flagSchema = z.object({
  key: z.string().min(1).max(80),
  enabled: z.literal("on").optional(),
  rolloutPercent: z.coerce.number().int().min(0).max(100),
});

/** Turns a flag on or off and sets its rollout; storefront pages update at once. */
export async function saveFlag(formData: FormData) {
  await requireAdmin();
  const parsed = flagSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { key, enabled, rolloutPercent } = parsed.data;
  await db()
    .update(schema.featureFlags)
    .set({ enabled: enabled === "on", rolloutPercent, updatedAt: sql`now()` })
    .where(eq(schema.featureFlags.key, key));
  updateTag("flags");
}

const promotionSchema = z.object({
  id: z.coerce.number().int().positive(),
  active: z.enum(["true", "false"]),
});

export async function setPromotionActive(formData: FormData) {
  await requireAdmin();
  const parsed = promotionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  await db()
    .update(schema.promotions)
    .set({ active: parsed.data.active === "true" })
    .where(eq(schema.promotions.id, parsed.data.id));
  updateTag("promotions");
}
