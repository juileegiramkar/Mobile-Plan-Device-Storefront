import Link from "next/link";
import { SCREEN_SIZES, activeFilterCount, phonesHref, type PhoneFilters } from "@/lib/catalog/filters";
import { formatStorage } from "@/lib/format";

type Chip = { label: string; without: Partial<PhoneFilters> };

function chips(filters: PhoneFilters, brandNames: Map<string, string>): Chip[] {
  const out: Chip[] = [];
  if (filters.q) out.push({ label: `“${filters.q}”`, without: { q: "" } });
  for (const b of filters.brands) {
    out.push({ label: brandNames.get(b) ?? b, without: { brands: filters.brands.filter((x) => x !== b) } });
  }
  if (filters.os) out.push({ label: filters.os === "ios" ? "iOS" : "Android", without: { os: null } });
  if (filters.minPrice || filters.maxPrice) {
    out.push({
      label: `$${filters.minPrice ?? 0} to ${filters.maxPrice ? `$${filters.maxPrice}` : "any"}`,
      without: { minPrice: null, maxPrice: null },
    });
  }
  if (filters.fiveG) out.push({ label: "5G", without: { fiveG: false } });
  for (const s of filters.storage) {
    out.push({ label: formatStorage(s), without: { storage: filters.storage.filter((x) => x !== s) } });
  }
  if (filters.minRam) out.push({ label: `${filters.minRam}+ GB RAM`, without: { minRam: null } });
  if (filters.screen) out.push({ label: SCREEN_SIZES[filters.screen].label, without: { screen: null } });
  if (filters.minBattery) {
    out.push({ label: `${filters.minBattery.toLocaleString("en-US")}+ mAh`, without: { minBattery: null } });
  }
  for (const y of filters.years) {
    out.push({ label: String(y), without: { years: filters.years.filter((x) => x !== y) } });
  }
  return out;
}

type Props = { filters: PhoneFilters; brandNames: Map<string, string> };

export function ActiveFilters({ filters, brandNames }: Props) {
  if (activeFilterCount(filters) === 0) return null;
  return (
    <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
      {chips(filters, brandNames).map((chip) => (
        <li key={chip.label}>
          <Link
            href={phonesHref({ ...filters, ...chip.without, page: 1 })}
            scroll={false}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-sm hover:border-ink"
          >
            {chip.label}
            <span aria-hidden="true" className="text-muted">
              ×
            </span>
            <span className="sr-only">Remove filter</span>
          </Link>
        </li>
      ))}
      <li>
        <Link
          href={phonesHref({ sort: filters.sort })}
          scroll={false}
          className="text-sm font-medium text-brand-600 hover:underline"
        >
          Clear all
        </Link>
      </li>
    </ul>
  );
}
