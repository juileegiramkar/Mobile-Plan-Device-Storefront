import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CartSummary } from "@/components/cart/cart-summary";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { priceCartForVisitor } from "@/lib/cart/pricing";
import { getCartId, getCartLines } from "@/lib/cart/queries";
import { savedDetails } from "@/lib/checkout/schema";
import { formatStorage } from "@/lib/format";
import { getPendingOrder } from "@/lib/payments/orders";
import { getStripe } from "@/lib/payments/stripe";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Checkout</h1>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-3xl bg-surface" aria-label="Loading checkout" />}>
        <CheckoutContents searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CheckoutContents({ searchParams }: Pick<PageProps<"/checkout">, "searchParams">) {
  const cartId = await getCartId();
  const lines = cartId ? await getCartLines(cartId) : [];
  if (lines.length === 0) {
    return (
      <p className="mt-8 text-muted">
        Your cart is empty.{" "}
        <Link href="/phones" className="font-semibold text-link hover:underline">
          Shop phones
        </Link>
      </p>
    );
  }
  const [pricing, pending, { payment }] = await Promise.all([
    priceCartForVisitor(lines),
    getPendingOrder(cartId!),
    searchParams,
  ]);

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="grid content-start gap-8">
        {payment === "canceled" && (
          <p role="status" className="rounded-2xl bg-surface p-4 text-sm">
            <span className="font-semibold">Payment canceled.</span> Nothing was charged and your cart is still here.
          </p>
        )}
        <CheckoutForm cardStep={getStripe() !== null} saved={pending ? savedDetails(pending) : undefined} />
      </div>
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
        <Link href="/cart" className="block text-center text-sm font-medium text-link hover:underline">
          Edit cart
        </Link>
      </div>
    </div>
  );
}
