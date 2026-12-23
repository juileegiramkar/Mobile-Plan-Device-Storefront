import { formatVital, rate, THRESHOLDS, VITALS, type Rating, type VitalName } from "@/lib/vitals/metrics";
import type { VitalsRow } from "@/lib/vitals/queries";

const ratingStyle: Record<Rating, { className: string; label: string }> = {
  good: { className: "text-success", label: "good" },
  "needs-improvement": { className: "text-amber-700", label: "needs improvement" },
  poor: { className: "text-red-700", label: "poor" },
};

const rowLabel = (row: VitalsRow) =>
  row.kind === "all" ? "All pages" : row.kind === "device" ? (row.key === "mobile" ? "Mobile" : "Desktop") : row.key;

/** Below this many samples a 75th percentile moves a lot from day to day. */
const FEW_SAMPLES = 50;

export function VitalsTable({ rows, days }: { rows: VitalsRow[]; days: number }) {
  if (rows.length === 0) {
    return (
      <p className="mt-4 rounded-3xl border border-line p-6 text-sm text-muted" data-testid="vitals-results">
        No real-user data yet. Numbers appear here as people browse the store; automated browsers and crawlers
        are not counted.
      </p>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[44rem] text-left text-sm" data-testid="vitals-results">
        <caption className="sr-only">75th percentile of each metric over the last {days} days</caption>
        <thead className="text-muted">
          <tr className="border-b border-line">
            <th className="py-2 font-medium">Page</th>
            {VITALS.map((name) => (
              <th key={name} className="py-2 font-medium" title={thresholdHint(name)}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.kind}:${row.key}`} className="border-b border-line" data-route={row.kind === "route" ? row.key : undefined}>
              <th scope="row" className={`py-3 ${row.kind === "route" ? "font-mono text-xs" : "font-medium"}`}>
                {rowLabel(row)}
              </th>
              {VITALS.map((name) => {
                const stat = row.stats[name];
                if (!stat) return <td key={name} className="py-3 text-muted">–</td>;
                const style = ratingStyle[rate(name, stat.p75)];
                return (
                  <td key={name} className="py-3">
                    <span className={`font-medium ${style.className}`}>{formatVital(name, stat.p75)}</span>
                    <span className="sr-only"> ({style.label})</span>{" "}
                    <span className={stat.samples < FEW_SAMPLES ? "text-amber-700" : "text-muted"}>
                      n={stat.samples.toLocaleString("en-US")}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function thresholdHint(name: VitalName) {
  const { good, poor } = THRESHOLDS[name];
  return `Good at or below ${formatVital(name, good)}, poor above ${formatVital(name, poor)}`;
}
