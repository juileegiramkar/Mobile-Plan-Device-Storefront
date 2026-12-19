"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { priceCartForVisitor } from "@/lib/cart/pricing";
import { CART_COOKIE, getCartId, getCartLines } from "@/lib/cart/queries";
import { recordConversion } from "@/lib/experiments/events";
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

  const [order] = await db()
    .insert(schema.orders)
    .values({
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
    })
    .returning({ id: schema.orders.id });

  await db().delete(schema.carts).where(eq(schema.carts.id, cartId));
  (await cookies()).delete(CART_COOKIE);
  if (lines.some((line) => line.plan)) await recordConversion("checkout");

  redirect(`/orders/${order.id}`);
}
