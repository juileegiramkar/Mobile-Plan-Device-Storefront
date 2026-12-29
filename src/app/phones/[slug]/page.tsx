import { formatPrice } from "@aster/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToCartForm } from "@/components/cart/add-to-cart-form";
import { PlanPicker } from "@/components/cart/plan-picker";
import { SubmitButton } from "@/components/cart/submit-button";
import { PhoneConfigurator } from "@/components/catalog/phone-configurator";
import { PhoneGrid } from "@/components/catalog/phone-grid";
import { FirstPaintReady, HoldFirstPaintUntil } from "@/components/layout/first-paint";
import { getPhone, getSimilarPhones, getTopPhoneSlugs, type PhoneDetail } from "@/lib/catalog/queries";
import { formatRam, monthlyInstallment } from "@/lib/format";
import { getPlans } from "@/lib/plans/queries";
import { matchDeviceDeals } from "@/lib/promotions/engine";
import { formatEnds } from "@/lib/promotions/links";
import { getStorefrontPromotions, type StorefrontPromotion } from "@/lib/promotions/queries";

const DETAILS_READY = "phone-details-ready";

/** The most popular phones are prerendered; the rest render on first visit. */
export async function generateStaticParams() {
  const slugs = await getTopPhoneSlugs(60);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/phones/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const phone = await getPhone(slug);
  if (!phone) return { title: "Phone not found" };
  return {
    title: phone.name,
    description: `${phone.name}: ${phone.displayInches}" display, ${phone.batteryMah} mAh battery${
      phone.has5g ? ", 5G" : ""
    }. From ${formatPrice(phone.basePriceCents)} or pay monthly.`,
  };
}

export default function PhonePage({ params }: PageProps<"/phones/[slug]">) {
  return (
    <div className="container-page py-8">
      {/* Paint the phone with the page, not after React's batched reveal. */}
      <HoldFirstPaintUntil id={DETAILS_READY} />
      <Suspense fallback={<DetailFallback />}>
        <PhoneDetails params={params} />
      </Suspense>
    </div>
  );
}

function Highlights({ phone }: { phone: PhoneDetail }) {
  const items = [
    { label: "Display", value: `${phone.displayInches}"${phone.resolution ? ` · ${phone.resolution}` : ""}` },
    { label: "Chipset", value: phone.chipset ?? "n/a" },
    {
      label: "Memory",
      value: phone.ramGb === phone.maxRamGb ? `${formatRam(phone.ramGb)} RAM` : `${formatRam(phone.ramGb)}–${formatRam(phone.maxRamGb)} RAM`,
    },
    { label: "Camera", value: phone.mainCameraMp ? `Up to ${phone.mainCameraMp} MP` : "n/a" },
    { label: "Battery", value: `${phone.batteryMah.toLocaleString("en-US")} mAh` },
    { label: "Network", value: phone.has5g ? "5G" : "4G LTE" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl bg-surface p-3">
          <dt className="text-xs text-muted">{item.label}</dt>
          <dd className="mt-0.5 text-sm font-semibold">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function DealsBox({ deals }: { deals: StorefrontPromotion[] }) {
  if (deals.length === 0) return null;
  return (
    <section aria-label="Deals on this phone" className="rounded-2xl border border-deal/30 bg-deal-soft/50 p-4">
      <h2 className="text-sm font-semibold">Deals on this phone</h2>
      <ul className="mt-2 space-y-2 text-sm">
        {deals.map((deal) => (
          <li key={deal.slug}>
            <span className="font-medium">{deal.title}</span>
            {deal.endsAt && <span className="text-muted"> · {formatEnds(deal.endsAt)}</span>}
            <p className="text-xs text-muted">{deal.terms}</p>
          </li>
        ))}
      </ul>
      {deals.length > 1 && (
        <p className="mt-2 text-xs text-muted">Phone discounts don&apos;t combine; your cart applies the best one.</p>
      )}
    </section>
  );
}

async function PhoneDetails({ params }: Pick<PageProps<"/phones/[slug]">, "params">) {
  const { slug } = await params;
  const phone = await getPhone(slug);
  if (!phone) notFound();

  const [similar, { live }, plans] = await Promise.all([
    getSimilarPhones(phone.id, phone.brandId, phone.basePriceCents),
    getStorefrontPromotions(),
    getPlans(),
  ]);
  const deals = matchDeviceDeals(
    { brandSlug: phone.brandSlug, has5g: phone.has5g, priceCents: phone.basePriceCents },
    live,
  ).map((d) => d.rule as StorefrontPromotion);
  const released = phone.releaseDate
    ? new Date(`${phone.releaseDate}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
    : String(phone.releaseYear);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/phones" className="hover:text-ink">Phones</Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href={`/phones?brand=${phone.brandSlug}`} className="hover:text-ink">
              {phone.brandName}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">{phone.model}</li>
        </ol>
      </nav>

      <AddToCartForm>
      <PhoneConfigurator
        name={phone.name}
        colors={phone.colors}
        variants={phone.variants.map((v) => ({ id: v.id, storageGb: v.storageGb, ramGb: v.ramGb, priceCents: v.priceCents }))}
        header={
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-muted">{phone.brandName}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{phone.model}</h1>
            <p className="mt-3 text-lg">
              From <span className="font-semibold">{formatPrice(phone.basePriceCents)}</span>
              <span className="text-muted"> or {formatPrice(monthlyInstallment(phone.basePriceCents))}/mo for 24 months</span>
            </p>
          </div>
        }
      >
        <PlanPicker plans={plans} />
        <SubmitButton pendingLabel="Adding…" block>
          Add to cart
        </SubmitButton>
        <div className="space-y-4 border-t border-line pt-6">
          <DealsBox deals={deals} />
          <Highlights phone={phone} />
        </div>
      </PhoneConfigurator>
      </AddToCartForm>

      <section aria-labelledby="specs" className="mt-16">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="specs" className="text-2xl font-semibold tracking-tight">Full specifications</h2>
          <p className="text-sm text-muted">
            Released {released} · {phone.osVersion}
          </p>
        </div>
        <div className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2">
          {phone.specs.map((section) => (
            <div key={section.title}>
              <h3 className="mb-2 font-semibold">{section.title}</h3>
              <dl className="divide-y divide-line border-y border-line text-sm">
                {section.rows.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[8rem_1fr] gap-3 py-2">
                    <dt className="text-muted">{label}</dt>
                    <dd className="break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </section>

      {similar.length > 0 && (
        <section aria-labelledby="similar" className="mt-16">
          <h2 id="similar" className="mb-6 text-2xl font-semibold tracking-tight">
            More from {phone.brandName}
          </h2>
          <PhoneGrid phones={similar} />
        </section>
      )}
      <FirstPaintReady id={DETAILS_READY} />
    </>
  );
}

function DetailFallback() {
  return (
    <div className="grid gap-8 md:grid-cols-2 md:gap-12" aria-label="Loading phone">
      <div className="aspect-[4/5] animate-pulse rounded-3xl bg-surface" />
      <div className="space-y-4">
        <div className="h-4 w-24 animate-pulse rounded bg-surface" />
        <div className="h-9 w-3/4 animate-pulse rounded bg-surface" />
        <div className="h-24 animate-pulse rounded-xl bg-surface" />
        <div className="h-24 animate-pulse rounded-xl bg-surface" />
      </div>
    </div>
  );
}
