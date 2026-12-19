import Image from "next/image";
import Link from "next/link";
import { PhoneGrid } from "@/components/catalog/phone-grid";
import { phoneBadges } from "@/components/promotions/badges";
import { PromoCards } from "@/components/promotions/promo-cards";
import { getFeaturedPhones } from "@/lib/catalog/queries";
import { getStorefrontPromotions } from "@/lib/promotions/queries";
import heroImage from "../../public/generated/hero.png";

export default async function HomePage() {
  const [featured, { live, banners }] = await Promise.all([getFeaturedPhones(8), getStorefrontPromotions()]);

  return (
    <>
      <section className="relative isolate overflow-hidden bg-brand-700 text-white">
        <Image
          src={heroImage}
          alt=""
          fill
          sizes="100vw"
          quality={60}
          preload
          loading="eager"
          fetchPriority="high"
          className="-z-10 object-cover object-right"
          placeholder="blur"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900/80 via-brand-900/40 to-transparent"
        />
        <div className="container-page py-20 sm:py-28">
          <p className="text-sm font-medium uppercase tracking-widest text-white/80">Aster Mobile</p>
          <h1 className="mt-3 max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl">
            The right phone. The right plan. One checkout.
          </h1>
          <p className="mt-4 max-w-lg text-lg text-white/85">
            Compare 1,200+ phones by real specs and pair them with an unlimited plan that fits.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/phones"
              className="rounded-full bg-white px-5 py-3 font-semibold text-brand-700 hover:bg-brand-50"
            >
              Shop phones
            </Link>
            <Link
              href="/plans"
              className="rounded-full border border-white/50 px-5 py-3 font-semibold hover:bg-white/10"
            >
              Compare plans
            </Link>
          </div>
        </div>
      </section>

      {banners.length > 0 && (
        <section className="container-page pt-14" aria-labelledby="deals-heading">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 id="deals-heading" className="text-2xl font-semibold tracking-tight">This week&apos;s deals</h2>
            <Link href="/deals" className="text-sm font-semibold text-brand-600 hover:underline">
              All deals
            </Link>
          </div>
          <PromoCards promotions={banners.slice(0, 3)} />
        </section>
      )}

      <section className="container-page py-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Featured phones</h2>
            <p className="text-muted">Recent 5G flagships and best sellers.</p>
          </div>
          <Link href="/phones" className="text-sm font-semibold text-brand-600 hover:underline">
            See all phones
          </Link>
        </div>
        <PhoneGrid phones={featured} badgeFor={phoneBadges(live)} />
      </section>

      <section className="container-page">
        <div className="grid gap-6 rounded-3xl bg-surface p-8 sm:grid-cols-2 sm:p-12">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Keep your phone, switch your plan</h2>
            <p className="mt-2 text-muted">
              Bring your own phone to any Unlimited plan. Pick a plan, check out, and we ship a
              free SIM or set you up with an eSIM.
            </p>
          </div>
          <div className="flex items-center sm:justify-end">
            <Link
              href="/plans"
              className="rounded-full bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700"
            >
              Bring your own phone
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
