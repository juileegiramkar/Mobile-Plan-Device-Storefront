import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="container-page grid gap-8 py-10 text-sm text-muted sm:grid-cols-[1.5fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo className="text-base text-ink" />
          <p className="max-w-md">
            Aster Mobile is a fictional carrier. This storefront is a portfolio demo: no real
            orders are placed and no real payment is taken.
          </p>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-ink">Shop</p>
          <ul className="space-y-1">
            <li><Link href="/phones" className="hover:text-ink">All phones</Link></li>
            <li><Link href="/plans" className="hover:text-ink">Compare plans</Link></li>
            <li><Link href="/deals" className="hover:text-ink">Deals</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <p className="font-medium text-ink">Data</p>
          <p>
            Phone specifications come from an{" "}
            <a
              className="underline hover:text-ink"
              href="https://github.com/ilyasozkurt/mobilephone-brands-and-models"
            >
              open GSMArena dataset
            </a>{" "}
            (GPL-3.0). Product images are generated renders.
          </p>
        </div>
      </div>
    </footer>
  );
}
