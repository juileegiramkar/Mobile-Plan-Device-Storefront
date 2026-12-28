import type { Metadata } from "next";
import { Suspense } from "react";
import { VitalsTable } from "@/components/admin/vitals-table";
import { SubmitButton } from "@/components/cart/submit-button";
import { saveFlag, setPromotionActive } from "@/lib/admin/actions";
import { getAdminFlags, getAdminPromotions, getExperimentResults, requireAdmin } from "@/lib/admin/queries";
import { experimentMode } from "@/lib/experiments/plan-layout";
import { compareArms } from "@/lib/experiments/stats";
import { getVitalsSummary } from "@/lib/vitals/queries";

const VITALS_DAYS = 28;

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const visitors = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "visitor" : "visitors"}`;
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default function AdminPage() {
  return (
    <div className="container-page space-y-12 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Store admin</h1>
        <p className="mt-1 text-muted">
          Real-user Core Web Vitals, the plan layout experiment, feature flags and promotions.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-surface" />}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

async function Dashboard() {
  await requireAdmin();
  const [vitals, results, flags, promotions] = await Promise.all([
    getVitalsSummary(VITALS_DAYS),
    getExperimentResults(),
    getAdminFlags(),
    getAdminPromotions(),
  ]);
  const [control, treatment] = results;
  const metrics = [
    { label: "Added a plan to cart", key: "addPlan" as const },
    { label: "Placed an order", key: "checkout" as const },
  ];
  const mode = experimentMode();

  return (
    <>
      <section aria-labelledby="vitals-heading">
        <h2 id="vitals-heading" className="text-xl font-semibold">
          Real-user Core Web Vitals
        </h2>
        <p className="mt-1 text-sm text-muted">
          75th percentile over the last {VITALS_DAYS} days, from visitors&apos; own browsers (the way Google scores
          Core Web Vitals). Green is good: LCP at or below 2.5 s, INP 200 ms, CLS 0.1. Mobile means a viewport under
          768 px; n is the number of page loads.
        </p>
        <VitalsTable rows={vitals} days={VITALS_DAYS} />
      </section>

      <section aria-labelledby="experiment-heading">
        <h2 id="experiment-heading" className="text-xl font-semibold">
          Experiment: plan comparison layout
        </h2>
        <p className="mt-1 text-sm text-muted">
          Cards (control) vs. comparison table, split 50/50 by visitor.{" "}
          {mode === "on" ? "Running." : `Not running: PLAN_LAYOUT_EXPERIMENT is "${mode}".`} Preview a layout with{" "}
          <a className="text-link underline" href="/plans?variant=cards">?variant=cards</a> or{" "}
          <a className="text-link underline" href="/plans?variant=table">?variant=table</a>.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm" data-testid="experiment-results">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-medium">Metric</th>
                <th className="py-2 font-medium">Cards ({visitors(control.visitors)})</th>
                <th className="py-2 font-medium">Table ({visitors(treatment.visitors)})</th>
                <th className="py-2 font-medium">Lift</th>
                <th className="py-2 font-medium">p-value</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map(({ label, key }) => {
                const result = compareArms(
                  { visitors: control.visitors, conversions: control[key] },
                  { visitors: treatment.visitors, conversions: treatment[key] },
                );
                const significant = result.enoughData && result.pValue < 0.05;
                return (
                  <tr key={key} className="border-b border-line">
                    <th scope="row" className="py-3 font-medium">{label}</th>
                    <td className="py-3">{pct(result.rateA)} <span className="text-muted">({control[key]})</span></td>
                    <td className="py-3">{pct(result.rateB)} <span className="text-muted">({treatment[key]})</span></td>
                    <td className="py-3">{result.lift === null ? "–" : `${result.lift >= 0 ? "+" : ""}${pct(result.lift)}`}</td>
                    <td className="py-3">
                      {result.pValue.toFixed(3)}{" "}
                      <span className={significant ? "font-semibold text-success" : "text-muted"}>
                        {result.enoughData ? (significant ? "significant" : "not significant") : "not enough data"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="flags-heading">
        <h2 id="flags-heading" className="text-xl font-semibold">Feature flags</h2>
        <p className="mt-1 text-sm text-muted">
          Changes apply to the storefront immediately. Partial rollouts only reach visitors with an id (cart pricing);
          cached pages show a flag once it is at 100%.
        </p>
        <ul className="mt-4 divide-y divide-line rounded-3xl border border-line">
          {flags.map((flag) => (
            <li key={flag.key}>
              <form action={saveFlag} className="flex flex-wrap items-center gap-4 p-4" data-flag={flag.key}>
                <input type="hidden" name="key" value={flag.key} />
                <div className="min-w-56 flex-1">
                  <p className="font-mono text-sm font-semibold">{flag.key}</p>
                  <p className="text-sm text-muted">{flag.description}</p>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="enabled" defaultChecked={flag.enabled} className="size-4 accent-brand" />
                  Enabled
                </label>
                <label className="flex items-center gap-2 text-sm">
                  Rollout
                  <input
                    type="number"
                    name="rolloutPercent"
                    min={0}
                    max={100}
                    defaultValue={flag.rolloutPercent}
                    className="w-20 rounded-lg border border-line px-2 py-1"
                  />
                  %
                </label>
                <SubmitButton variant="secondary" size="sm" pendingLabel="Saving…">Save</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="promotions-heading">
        <h2 id="promotions-heading" className="text-xl font-semibold">Promotions</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-medium">Promotion</th>
                <th className="py-2 font-medium">Type</th>
                <th className="py-2 font-medium">Flag</th>
                <th className="py-2 font-medium">Runs</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {promotions.map((promo) => (
                <tr key={promo.id} className="border-b border-line">
                  <td className="py-3">
                    <p className="font-medium">{promo.title}</p>
                    <p className="font-mono text-xs text-muted">{promo.slug}</p>
                  </td>
                  <td className="py-3">{promo.type.replace("_", " ")}</td>
                  <td className="py-3 font-mono text-xs">{promo.flagKey ?? "–"}</td>
                  <td className="py-3 text-muted">
                    {promo.startsAt ? dateFmt.format(promo.startsAt) : "Always"} to{" "}
                    {promo.endsAt ? dateFmt.format(promo.endsAt) : "no end"}
                  </td>
                  <td className="py-3">
                    <form action={setPromotionActive} className="flex items-center gap-3">
                      <input type="hidden" name="id" value={promo.id} />
                      <input type="hidden" name="active" value={String(!promo.active)} />
                      <span className={promo.active ? "text-success" : "text-muted"}>
                        {promo.active ? "Active" : "Paused"}
                      </span>
                      <SubmitButton variant="quiet" size="sm" pendingLabel="…">
                        {promo.active ? "Pause" : "Resume"}
                      </SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
