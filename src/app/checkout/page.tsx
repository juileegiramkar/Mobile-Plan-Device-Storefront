import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CartSummary } from "@/components/cart/cart-summary";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { priceCartForVisitor } from "@/lib/cart/pricing";
import { getCartId, getCartLines } from "@/lib/cart/queries";
import { formatStorage } from "@/lib/format";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Checkout</h1>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-surface" aria-label="Loading checkout" />}>
        <CheckoutContents />
      </Suspense>
    </div>
  );
}

async function CheckoutContents() {
  const cartId = await getCartId();
  const lines = cartId ? await getCartLines(cartId) : [];
  if (lines.length === 0) {
    return (
      <p className="mt-8 text-muted">
        Your cart is empty.{" "}
        <Link href="/phones" className="font-semibold text-brand-600 hover:underline">
          Shop phones
        </Link>
      </p>
    );
  }
  const pricing = await priceCartForVisitor(lines);

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
      <CheckoutForm />
      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <CartSummary pricing={pricing} />
        <ul className="space-y-2 rounded-3xl border border-line p-5 text-sm" aria-label="Lines in this order">
          {lines.map((line, i) => (
            <li key={line.id}>
              <span className="font-medium">Line {i + 1}: </span>
              {line.device
                ? `${line.device.name}, ${formatStorage(line.variant!.storageGb)}, ${line.color}`
                : "Bring your own phone"}
              {line.plan ? ` on ${line.plan.name}` : " (phone only)"}
            </li>
          ))}
        </ul>
        <Link href="/cart" className="block text-center text-sm font-medium text-brand-600 hover:underline">
          Edit cart
        </Link>
      </div>
    </div>
  );
}
