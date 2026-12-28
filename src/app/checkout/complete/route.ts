import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { db, schema } from "@/db";
import { completeOrder, leaveCart } from "@/lib/payments/orders";
import { getStripe } from "@/lib/payments/stripe";

/** Where Stripe sends the shopper after paying. */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id") ?? "";
  const stripe = getStripe();
  if (!stripe || !/^cs_test_\w+$/.test(sessionId)) redirect("/cart");

  const order = await completeOrder(stripe, sessionId).catch((error) => {
    console.error("Could not confirm a payment", error);
    return null;
  });
  if (!order) {
    // Not paid yet, or Stripe did not answer: the order page offers to check again.
    const [pending] = await db()
      .select({ id: schema.orders.id })
      .from(schema.orders)
      .where(eq(schema.orders.stripeSessionId, sessionId));
    redirect(pending ? `/orders/${pending.id}` : "/cart");
  }

  await leaveCart(order);
  redirect(`/orders/${order.id}`);
}
