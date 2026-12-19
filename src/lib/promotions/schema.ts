import { z } from "zod";

/**
 * Promotions are stored as rows with JSON `conditions` and `reward` columns so
 * marketing can add a deal without a code change. These schemas are the
 * contract for those columns; the seed and the engine both validate against them.
 */
export const conditionsSchema = z
  .object({
    /** Brand slugs, e.g. ["samsung"]. */
    deviceBrands: z.array(z.string()).optional(),
    deviceMinPriceCents: z.number().int().nonnegative().optional(),
    deviceMaxPriceCents: z.number().int().nonnegative().optional(),
    requires5g: z.boolean().optional(),
    /** The line must be on one of these plans. */
    planSlugs: z.array(z.string()).optional(),
    /** The line must include a new device. */
    requiresDevice: z.boolean().optional(),
    /** The line must be a plan with no device ("bring your own phone"). */
    requiresNoDevice: z.boolean().optional(),
    requiresPayment: z.enum(["full", "monthly"]).optional(),
    /** The cart must have at least this many lines with a plan. */
    minLines: z.number().int().positive().optional(),
  })
  .strict();

export const rewardSchema = z.discriminatedUnion("target", [
  z.object({
    target: z.literal("device"),
    kind: z.enum(["percent", "amount"]),
    /** Percent (0-100) or cents. */
    value: z.number().positive(),
    maxCents: z.number().int().positive().optional(),
  }),
  z.object({
    target: z.literal("plan"),
    kind: z.enum(["percent", "amount"]),
    /** Monthly credit: percent of the plan price, or cents per month. */
    value: z.number().positive(),
    /** How many months the credit lasts; omitted means while eligible. */
    months: z.number().int().positive().optional(),
  }),
  z.object({
    target: z.literal("activation"),
    kind: z.literal("waive"),
  }),
]);

export type PromotionConditions = z.infer<typeof conditionsSchema>;
export type PromotionReward = z.infer<typeof rewardSchema>;
