"use server";

import { eq, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type Stripe from "stripe";
import { db, schema } from "@/db";
import { priceCartForVisitor } from "@/lib/cart/pricing";
import { CART_COOKIE, getCartId, getCartLines } from "@/lib/cart/queries";
import { recordConversion } from "@/lib/experiments/events";
import { completeOrder, getPendingOrder, leaveCart } from "@/lib/payments/orders";
import { sessionParams } from "@/lib/payments/session";
import { getStripe } from "@/lib/payments/stripe";
import { siteUrl } from "@/lib/site";
import { checkoutSchema, type CheckoutField, type CheckoutState } from "./schema";

export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const values = Object.fromEntries(
    Object.entries(raw).filter(([key]) => key !== "agree"),
  ) as Partial<Record<CheckoutField, string>>;

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: NonNullable<CheckoutState>["errors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as CheckoutField;
      errors[field] ??= issue.message;
    }
    return { errors, values };
  }

  const cartId = await getCartId();
  const lines = cartId ? await getCartLines(cartId) : [];
  if (!cartId || lines.length === 0) {
    return { errors: { form: "Your cart is empty." }, values };
  }

  // Price again on the server; never trust totals from the page.
  const pricing = await priceCartForVisitor(lines);
  const input = parsed.data;

  const details = {
    email: input.email.toLowerCase(),
    fullName: input.fullName,
    shippingAddress: {
      line1: input.line1,
      line2: input.line2,
      city: input.city,
      state: input.state,
      zip: input.zip,
    },
    summary: {
      number: input.number,
      lines: lines.map((line) => ({
        device: line.device?.name ?? null,
        storageGb: line.variant?.storageGb ?? null,
        color: line.color,
        payment: line.device ? line.payment : null,
        plan: line.plan?.name ?? null,
        priced: pricing.lines.find((p) => p.id === line.id),
      })),
      applied: pricing.applied,
      savings: pricing.savings,
    },
    dueTodayCents: pricing.dueTodayCents,
    monthlyCents: pricing.monthlyCents,
    savingsCents: pricing.savings.totalCents,
  };

  const stripe = getStripe();
  if (stripe) {
    let next: string;
    try {
      next = await startPayment(stripe, cartId, details);
    } catch (error) {
      console.error("Could not start a payment", error);
      return { errors: { form: "We couldn't open the payment page. Please try again." }, values };
    }
    // The cart stays until the payment is done, in case the shopper comes back.
    redirect(next);
  }

  const [order] = await db().insert(schema.orders).values(details).returning({ id: schema.orders.id });
  await db().delete(schema.carts).where(eq(schema.carts.id, cartId));
  (await cookies()).delete(CART_COOKIE);
  if (lines.some((line) => line.plan)) await recordConversion("checkout");

  redirect(`/orders/${order.id}`);
}

type OrderDetails = Omit<typeof schema.orders.$inferInsert, "summary"> & {
  summary: { lines: { device: string | null; plan: string | null }[] };
};

/** Saves the order as pending and returns where to go next: its payment page, or the order if it is already paid. */
async function startPayment(stripe: Stripe, cartId: string, details: OrderDetails): Promise<string> {
  // Close the page from an earlier try, so one cart cannot be paid for twice.
  const earlier = (await getPendingOrder(cartId))?.stripeSessionId;
  if (earlier) {
    const session = await stripe.checkout.sessions.retrieve(earlier);
    const paid = session.status === "complete" ? await completeOrder(stripe, earlier) : null;
    if (paid) {
      await leaveCart(paid);
      return `/orders/${paid.id}`;
    }
    if (session.status === "open") await stripe.checkout.sessions.expire(earlier);
  }

  const pending = { ...details, cartId, paymentStatus: "pending" as const, stripeSessionId: null };
  const [order] = await db()
    .insert(schema.orders)
    .values(pending)
    .onConflictDoUpdate({
      target: schema.orders.cartId,
      targetWhere: sql`${schema.orders.paymentStatus} = 'pending'`,
      set: pending,
    })
    .returning({ id: schema.orders.id });

  // Come back to the address the shopper is on, where their cart cookie is.
  const origin = (await headers()).get("origin");
  const session = await stripe.checkout.sessions.create(
    sessionParams(
      {
        id: order.id,
        email: details.email,
        dueTodayCents: details.dueTodayCents,
        items: details.summary.lines.map((line) =>
          [line.device ?? "Your own phone", line.plan].filter(Boolean).join(" on "),
        ),
      },
      origin?.startsWith("http") ? origin : siteUrl().origin,
    ),
  );
  if (!session.url) throw new Error("Stripe returned no payment page");
  await db().update(schema.orders).set({ stripeSessionId: session.id }).where(eq(schema.orders.id, order.id));
  return session.url;
}
