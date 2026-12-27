import { formatPrice } from "@aster/react";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db, schema } from "@/db";
import { isUuid } from "@/lib/visitor";
import { formatStorage } from "@/lib/format";

export const metadata: Metadata = { title: "Order confirmed", robots: { index: false } };

type OrderSummary = {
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
  const summary = order.summary as OrderSummary;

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

      <dl className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-surface p-4">
          <dt className="text-xs text-muted">Paid today</dt>
          <dd className="text-xl font-semibold">{formatPrice(order.dueTodayCents)}</dd>
        </div>
        <div className="rounded-2xl bg-surface p-4">
          <dt className="text-xs text-muted">Monthly</dt>
          <dd className="text-xl font-semibold">{formatPrice(order.monthlyCents)}/mo</dd>
        </div>
        <div className="rounded-2xl bg-surface p-4">
          <dt className="text-xs text-muted">Savings</dt>
          <dd className="text-xl font-semibold text-success">{formatPrice(order.savingsCents)}</dd>
        </div>
      </dl>

      <Link href="/phones" className="mt-8 inline-block font-semibold text-link hover:underline">
        Keep shopping
      </Link>
    </div>
  );
}
