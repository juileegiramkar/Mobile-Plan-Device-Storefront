import { Button, OrderSummary } from "@aster/react";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db, schema } from "@/db";
import { isUuid } from "@/lib/visitor";
import { formatStorage } from "@/lib/format";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

type SavedSummary = {
  number: "new" | "transfer";
  lines: { device: string | null; storageGb: number | null; color: string | null; plan: string | null }[];
  applied: { slug: string; title: string; amountCents: number; target: string }[];
};

export default function OrderPage({ params }: PageProps<"/orders/[id]">) {
  return (
    <div className="container-page max-w-3xl py-12">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-3xl bg-surface" />}>
        <Order params={params} />
      </Suspense>
    </div>
  );
}

async function Order({ params }: Pick<PageProps<"/orders/[id]">, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  await io();
  const [order] = await db().select().from(schema.orders).where(eq(schema.orders.id, id));
  if (!order) notFound();
  if (order.paymentStatus === "pending") return <PaymentPending sessionId={order.stripeSessionId} />;
  const summary = order.summary as SavedSummary;

  return (
    <div className="rounded-3xl border border-line p-8" data-testid="order-confirmation">
      <p className="text-sm font-semibold text-success">Order confirmed</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Thanks, {order.fullName.split(" ")[0]}!</h1>
      <p className="mt-2 text-muted">
        Order <span className="font-mono text-ink">{order.id.slice(0, 8).toUpperCase()}</span> is saved. In a real store,
        a confirmation would go to {order.email}.
      </p>

      <ul className="mt-8 space-y-2 text-sm">
        {summary.lines.map((line, i) => (
          <li key={i} className="flex justify-between gap-4 border-b border-line pb-2">
            <span>
              <span className="font-medium">Line {i + 1}:</span>{" "}
              {line.device ? `${line.device}, ${formatStorage(line.storageGb!)}, ${line.color}` : "Bring your own phone"}
            </span>
            <span className="text-muted">{line.plan ?? "Phone only"}</span>
          </li>
        ))}
      </ul>

      <OrderSummary
        className="mt-6"
        rows={[
          { label: "Paid today", cents: order.dueTodayCents, total: true },
          { label: "Monthly", cents: order.monthlyCents, per: "month", total: true },
        ]}
        savingsCents={order.savingsCents}
      />

      {order.cardLast4 && (
        <p className="mt-4 text-sm text-muted" data-testid="order-card">
          {order.dueTodayCents > 0 ? "Paid with" : "Monthly bill goes to"}{" "}
          <span className="font-medium text-ink">
            <span className="capitalize">{order.cardBrand}</span> ending in {order.cardLast4}
          </span>
          . Test payment: no money moved.
        </p>
      )}

      <Button as={Link} href="/phones" variant="secondary" className="mt-8">
        Keep shopping
      </Button>
    </div>
  );
}

function PaymentPending({ sessionId }: { sessionId: string | null }) {
  return (
    <div className="rounded-3xl border border-line p-8" data-testid="order-pending">
      <h1 className="text-3xl font-semibold tracking-tight">Payment not finished</h1>
      <p className="mt-2 text-muted">
        We haven&rsquo;t received a payment for this order. If you just paid, check again in a moment. Otherwise, go
        back to checkout: your cart is still there.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button as={Link} href="/checkout">
          Back to checkout
        </Button>
        {sessionId && (
          <Button as="a" href={`/checkout/complete?session_id=${sessionId}`} variant="secondary">
            Check again
          </Button>
        )}
      </div>
    </div>
  );
}
