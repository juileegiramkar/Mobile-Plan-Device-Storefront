import Link from "next/link";
import { getCartId, getCartLineCount } from "@/lib/cart/queries";

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="20" r="1.3" />
      <circle cx="17" cy="20" r="1.3" />
    </svg>
  );
}

export function CartLink({ count }: { count: number | null }) {
  return (
    <Link
      href="/cart"
      className="relative inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium hover:bg-surface"
      aria-label={count ? `Cart, ${count} ${count === 1 ? "line" : "lines"}` : "Cart"}
    >
      <CartIcon />
      <span className="hidden sm:inline">Cart</span>
      {count ? (
        <span
          data-testid="cart-count"
          className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-accent-500 text-[11px] font-bold text-white"
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}

/** Reads the cart cookie, so it streams in behind a Suspense boundary. */
export async function CartButton() {
  const cartId = await getCartId();
  const count = cartId ? await getCartLineCount(cartId) : 0;
  return <CartLink count={count} />;
}
