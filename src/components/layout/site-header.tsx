import Link from "next/link";
import { Suspense } from "react";
import { CartButton, CartLink } from "@/components/cart/cart-button";
import { Logo } from "./logo";

const NAV = [
  { href: "/phones", label: "Phones" },
  { href: "/plans", label: "Plans" },
  { href: "/deals", label: "Deals" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-6">
        <Link href="/" aria-label="Aster Mobile home" className="text-lg">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex flex-1 items-center gap-1 overflow-x-auto text-sm font-medium">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-2 text-muted transition-colors hover:bg-surface hover:text-ink"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={<CartLink count={null} />}>
          <CartButton />
        </Suspense>
      </div>
    </header>
  );
}
