import Link from "next/link";
import { phonesHref, type PhoneFilters } from "@/lib/catalog/filters";

function pages(current: number, count: number): (number | "gap")[] {
  const set = new Set([1, count, current - 1, current, current + 1].filter((p) => p >= 1 && p <= count));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({ filters, pageCount }: { filters: PhoneFilters; pageCount: number }) {
  if (pageCount <= 1) return null;
  const current = Math.min(filters.page, pageCount);
  const link = "grid h-10 min-w-10 place-items-center rounded-full px-3 text-sm font-medium";
  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-1">
      {current > 1 && (
        <Link href={phonesHref({ ...filters, page: current - 1 })} className={`${link} hover:bg-surface`}>
          Previous
        </Link>
      )}
      {pages(current, pageCount).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={phonesHref({ ...filters, page: p })}
            aria-current={p === current ? "page" : undefined}
            className={`${link} ${p === current ? "bg-ink text-canvas" : "hover:bg-surface"}`}
          >
            {p}
          </Link>
        ),
      )}
      {current < pageCount && (
        <Link href={phonesHref({ ...filters, page: current + 1 })} className={`${link} hover:bg-surface`}>
          Next
        </Link>
      )}
    </nav>
  );
}
