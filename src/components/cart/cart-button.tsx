import { Icon } from "@aster/react";
import Link from "next/link";
import { getCartId, getCartLineCount } from "@/lib/cart/queries";

export function CartLink({ count }: { count: number | null }) {
  return (
    <Link
      href="/cart"
      className="relative inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium hover:bg-surface"
    >
      <Icon name="cart" className="size-5" />
      <span className="sr-only sm:not-sr-only">Cart</span>
      {count ? (
        <>
          <span
            data-testid="cart-count"
            className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-deal text-[11px] font-bold text-on-deal"
          >
            {count}
          </span>
          <span className="sr-only">{count === 1 ? "line" : "lines"}</span>
        </>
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
