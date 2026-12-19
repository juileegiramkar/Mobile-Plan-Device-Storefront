import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CartLineItem } from "@/components/cart/cart-line-item";
import { CartSummary } from "@/components/cart/cart-summary";
import { priceCartForVisitor } from "@/lib/cart/pricing";
import { MAX_LINES, getCartId, getCartLines } from "@/lib/cart/queries";
import { getPlans } from "@/lib/plans/queries";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Your cart</h1>
      <Suspense fallback={<CartFallback />}>
        <CartContents />
      </Suspense>
    </div>
  );
}

async function CartContents() {
  const cartId = await getCartId();
  const lines = cartId ? await getCartLines(cartId) : [];

  if (lines.length === 0) {
    return (
      <div className="mt-8 rounded-3xl border border-dashed border-line p-12 text-center">
        <p className="text-lg font-semibold">Your cart is empty</p>
        <p className="mt-1 text-muted">Pick a phone, or bring your own and choose a plan.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/phones" className="rounded-full bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700">
            Shop phones
          </Link>
          <Link href="/plans" className="rounded-full border border-ink/20 px-5 py-3 font-semibold hover:border-ink">
            See plans
          </Link>
        </div>
      </div>
    );
  }

  const [pricing, plans] = await Promise.all([priceCartForVisitor(lines), getPlans()]);
  const pricedById = new Map(pricing.lines.map((l) => [l.id, l]));

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div>
        <ul className="space-y-4">
          {lines.map((line, i) => (
            <CartLineItem key={line.id} index={i} line={line} priced={pricedById.get(line.id)!} plans={plans} />
          ))}
        </ul>
        {lines.length < MAX_LINES && (
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link href="/phones" className="font-semibold text-brand-600 hover:underline">+ Add a phone</Link>
            <Link href="/plans" className="font-semibold text-brand-600 hover:underline">+ Add a line with your own phone</Link>
          </div>
        )}
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <CartSummary pricing={pricing}>
          <Link
            href="/checkout"
            className="block rounded-full bg-brand-600 px-5 py-3 text-center font-semibold text-white hover:bg-brand-700"
          >
            Continue to checkout
          </Link>
        </CartSummary>
      </div>
    </div>
  );
}

function CartFallback() {
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]" aria-label="Loading cart">
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-3xl bg-surface" />
        <div className="h-36 animate-pulse rounded-3xl bg-surface" />
      </div>
      <div className="h-64 animate-pulse rounded-3xl bg-surface" />
    </div>
  );
}
