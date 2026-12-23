import "server-only";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEVICES, VITALS, type DeviceClass, type VitalName } from "./metrics";
import type { VitalReport } from "./schema";

export async function recordVital(report: VitalReport, route: string) {
  await db()
    .insert(schema.webVitals)
    .values({
      reportId: report.id,
      name: report.name,
      value: report.value,
      route,
      device: report.device,
      navigationType: report.navigationType ?? null,
    })
    .onConflictDoNothing();
}

export type VitalStat = { p75: number; samples: number };

export type VitalsRow = {
  /** "all", a device class, or a route pattern. */
  key: string;
  kind: "all" | "device" | "route";
  stats: Partial<Record<VitalName, VitalStat>>;
};

/**
 * 75th percentile of each metric over the last `days` days, the way Google
 * scores Core Web Vitals: for all pages, per device class and per route.
 */
export async function getVitalsSummary(days = 28): Promise<VitalsRow[]> {
  const rows = await db().execute<{
    route: string | null;
    device: string | null;
    name: string;
    samples: number;
    p75: number;
  }>(sql`
    select route, device, name,
      count(*)::int as samples,
      percentile_cont(0.75) within group (order by value)::float8 as p75
    from web_vitals
    where created_at > now() - ${days}::int * interval '1 day'
    group by grouping sets ((name), (device, name), (route, name))
  `);

  const byKey = new Map<string, VitalsRow>();
  for (const row of rows) {
    if (!(VITALS as readonly string[]).includes(row.name)) continue;
    const kind = row.route ? "route" : row.device ? "device" : "all";
    const key = row.route ?? row.device ?? "all";
    const entry = byKey.get(`${kind}:${key}`) ?? { key, kind, stats: {} };
    entry.stats[row.name as VitalName] = { p75: row.p75, samples: row.samples };
    byKey.set(`${kind}:${key}`, entry);
  }

  const all = byKey.get("all:all");
  if (!all) return [];
  const devices = DEVICES.flatMap((d: DeviceClass) => byKey.get(`device:${d}`) ?? []);
  const routes = [...byKey.values()]
    .filter((r) => r.kind === "route")
    .sort((a, b) => (b.stats.LCP?.samples ?? 0) - (a.stats.LCP?.samples ?? 0) || a.key.localeCompare(b.key));
  return [all, ...devices, ...routes];
}
