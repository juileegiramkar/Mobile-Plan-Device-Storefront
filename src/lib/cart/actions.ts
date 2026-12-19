"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { ensureVisitorId, recordConversion } from "@/lib/experiments/events";
import { isUuid } from "@/lib/visitor";
import { CART_COOKIE, MAX_LINES, getCartId, getCartLineCount } from "./queries";

const { carts, cartLines, deviceVariants, devices, plans } = schema;

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
} as const;

/** Returns the visitor's cart id, creating the cart (and cookie) on first add. */
async function ensureCart(): Promise<string> {
  await ensureVisitorId();
  const jar = await cookies();
  const existing = jar.get(CART_COOKIE)?.value;
  if (isUuid(existing)) {
    const [row] = await db().select({ id: carts.id }).from(carts).where(eq(carts.id, existing));
    if (row) return row.id;
  }
  const [cart] = await db().insert(carts).values({}).returning({ id: carts.id });
  jar.set(CART_COOKIE, cart.id, COOKIE_OPTIONS);
  return cart.id;
}

async function touch(cartId: string) {
  await db().update(carts).set({ updatedAt: sql`now()` }).where(eq(carts.id, cartId));
}

async function planExists(planId: number) {
  const [row] = await db().select({ id: plans.id }).from(plans).where(eq(plans.id, planId));
  return !!row;
}

const optionalId = z.preprocess((v) => (v === "" || v === undefined ? null : v), z.coerce.number().int().positive().nullable());

const deviceLineSchema = z.object({
  variantId: z.coerce.number().int().positive(),
  color: z.string().trim().min(1).max(40),
  payment: z.enum(["full", "monthly"]),
  planId: optionalId,
});

export type AddToCartState = { error: string } | null;

export async function addDeviceLine(_prev: AddToCartState, formData: FormData): Promise<AddToCartState> {
  const parsed = deviceLineSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Choose a storage option, color and payment." };
  const { variantId, color, payment, planId } = parsed.data;

  const [variant] = await db()
    .select({ id: deviceVariants.id, colors: devices.colors })
    .from(deviceVariants)
    .innerJoin(devices, eq(deviceVariants.deviceId, devices.id))
    .where(eq(deviceVariants.id, variantId));
  if (!variant || !variant.colors.some((c) => c.name === color)) {
    return { error: "That configuration is no longer available." };
  }
  if (planId !== null && !(await planExists(planId))) return { error: "That plan is no longer available." };

  const cartId = await ensureCart();
  if ((await getCartLineCount(cartId)) >= MAX_LINES) {
    return { error: `A cart can hold up to ${MAX_LINES} lines.` };
  }
  await db().insert(cartLines).values({ cartId, variantId, color, payment, planId });
  await touch(cartId);
  if (planId !== null) await recordConversion("add_plan");
  redirect("/cart");
}

/** Adds a plan with no device: a "bring your own phone" line. */
export async function addPlanLine(formData: FormData) {
  const planId = z.coerce.number().int().positive().safeParse(formData.get("planId"));
  if (!planId.success || !(await planExists(planId.data))) redirect("/plans");

  const cartId = await ensureCart();
  if ((await getCartLineCount(cartId)) < MAX_LINES) {
    await db().insert(cartLines).values({ cartId, planId: planId.data });
    await touch(cartId);
    await recordConversion("add_plan");
  }
  redirect("/cart");
}

const lineSchema = z.object({ lineId: z.coerce.number().int().positive() });

export async function removeLine(formData: FormData) {
  const cartId = await getCartId();
  const parsed = lineSchema.safeParse(Object.fromEntries(formData));
  if (!cartId || !parsed.success) return;
  await db().delete(cartLines).where(and(eq(cartLines.id, parsed.data.lineId), eq(cartLines.cartId, cartId)));
  await touch(cartId);
  refresh();
}

const changePlanSchema = lineSchema.extend({ planId: optionalId });

export async function changeLinePlan(formData: FormData) {
  const cartId = await getCartId();
  const parsed = changePlanSchema.safeParse(Object.fromEntries(formData));
  if (!cartId || !parsed.success) return;
  const { lineId, planId } = parsed.data;
  if (planId !== null && !(await planExists(planId))) return;

  // A line must keep a device or a plan (enforced by a check constraint too).
  await db()
    .update(cartLines)
    .set({ planId })
    .where(
      and(
        eq(cartLines.id, lineId),
        eq(cartLines.cartId, cartId),
        planId === null ? sql`${cartLines.variantId} is not null` : undefined,
      ),
    );
  await touch(cartId);
  refresh();
}

const changePaymentSchema = lineSchema.extend({ payment: z.enum(["full", "monthly"]) });

export async function changeLinePayment(formData: FormData) {
  const cartId = await getCartId();
  const parsed = changePaymentSchema.safeParse(Object.fromEntries(formData));
  if (!cartId || !parsed.success) return;
  await db()
    .update(cartLines)
    .set({ payment: parsed.data.payment })
    .where(and(eq(cartLines.id, parsed.data.lineId), eq(cartLines.cartId, cartId)));
  await touch(cartId);
  refresh();
}
