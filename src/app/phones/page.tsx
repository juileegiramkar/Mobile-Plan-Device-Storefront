import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActiveFilters } from "@/components/catalog/active-filters";
import { FilterPanel } from "@/components/catalog/filter-panel";
import { Pagination } from "@/components/catalog/pagination";
import { PhoneGrid } from "@/components/catalog/phone-grid";
import { PhoneGridSkeleton } from "@/components/catalog/phone-grid-skeleton";
import { FirstPaintReady, HoldFirstPaintUntil } from "@/components/layout/first-paint";
import { SortSelect } from "@/components/catalog/sort-select";
import { phoneBadges } from "@/components/promotions/badges";
import { activeFilterCount, parseFilters, phonesHref } from "@/lib/catalog/filters";
import { getFacets, searchPhones } from "@/lib/catalog/queries";
import { getStorefrontPromotions } from "@/lib/promotions/queries";

export const metadata: Metadata = {
  title: "Phones",
  description: "Filter 1,200+ phones by brand, price, storage, 5G, screen size and battery.",
};

const FORM_ID = "phone-filters";
const RESULTS_READY = "phone-results-ready";

export default function PhonesPage({ searchParams }: PageProps<"/phones">) {
  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Phones</h1>
      {/* Paint the results with the page, not after React's batched reveal. */}
      <HoldFirstPaintUntil id={RESULTS_READY} />
      <Suspense fallback={<ListingFallback />}>
        <Listing searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Listing({ searchParams }: Pick<PageProps<"/phones">, "searchParams">) {
  const filters = parseFilters(await searchParams);
  const [result, facets, { live }] = await Promise.all([
    searchPhones(filters),
    getFacets(),
    getStorefrontPromotions(),
  ]);
  const brandNames = new Map(facets.brands.map((b) => [b.slug, b.name]));
  const filterCount = activeFilterCount(filters);
  // Remount uncontrolled inputs whenever the URL changes.
  const key = phonesHref(filters);

  // The filter column and the results are separate Suspense boundaries, so
  // React hydrates them independently: tapping a filter only waits for the
  // filter panel to hydrate, not all 24 product cards.
  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[15rem_1fr]">
      <Suspense>
        <div>
          <input type="checkbox" id="show-filters" className="peer sr-only" />
          <label
            htmlFor="show-filters"
            className="flex cursor-pointer items-center justify-between rounded-xl border border-line px-4 py-3 text-sm font-semibold peer-focus-visible:outline-2 lg:hidden"
          >
            Filters{filterCount > 0 ? ` (${filterCount})` : ""}
            <span aria-hidden="true">▾</span>
          </label>
          <aside aria-label="Filters" className="mt-3 hidden peer-checked:block lg:mt-0 lg:block">
            <FilterPanel key={key} filters={filters} brands={facets.brands} formId={FORM_ID} />
          </aside>
        </div>
      </Suspense>

      <Suspense>
        <section aria-label="Results" className="min-w-0">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="phone-search" className="sr-only">
                Search phones
              </label>
              <input
                key={key}
                id="phone-search"
                type="search"
                name="q"
                form={FORM_ID}
                defaultValue={filters.q}
                placeholder="Search by name, e.g. Galaxy S21"
                className="min-w-0 flex-1 rounded-full border border-line px-4 py-2.5 text-sm"
              />
              <SortSelect key={`sort-${key}`} formId={FORM_ID} value={filters.sort} />
            </div>
            <p className="text-sm text-muted" aria-live="polite">
              {result.total.toLocaleString("en-US")} of {facets.total.toLocaleString("en-US")} phones
            </p>
            <ActiveFilters filters={filters} brandNames={brandNames} />
          </div>

          <div className="mt-6">
            {result.items.length > 0 ? (
              <PhoneGrid phones={result.items} badgeFor={phoneBadges(live)} eagerImages={4} headingLevel={2} />
            ) : (
              <div className="rounded-2xl border border-dashed border-line p-10 text-center">
                <p className="font-semibold">No phones match these filters.</p>
                <Link href="/phones" className="mt-2 inline-block text-sm font-medium text-link hover:underline">
                  Clear all filters
                </Link>
              </div>
            )}
          </div>
          <Pagination filters={filters} pageCount={result.pageCount} />
          <FirstPaintReady id={RESULTS_READY} />
        </section>
      </Suspense>
    </div>
  );
}

function ListingFallback() {
  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[15rem_1fr]">
      <div className="hidden space-y-3 lg:block" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-5 animate-pulse rounded bg-surface" />
        ))}
      </div>
      <div>
        <div className="mb-10 h-11 animate-pulse rounded-full bg-surface" />
        <PhoneGridSkeleton count={12} />
      </div>
    </div>
  );
}
