// Fails when a perf/*.json result (from scripts/perf.ts) is over budget.
//
//   node scripts/perf-budget.mjs perf/ci.json
//
// LCP has a tighter budget than Google's 2.5 s "good" line: every page
// measures about 1.1 s on CI, and a regression to 2 s once went unnoticed
// because nothing checked the numbers. Each value is the median of the runs.
import { readFileSync } from "node:fs";

const BUDGET = {
  lcpMs: 1500,
  cls: 0.1,
  // Slowest interaction in a session, the INP-like figure; 200 ms is "good" INP.
  interactionMs: 200,
};

const file = process.argv[2] ?? "perf/latest.json";
const result = JSON.parse(readFileSync(file, "utf8"));

const failures = [];
for (const [name, page] of Object.entries(result.pages)) {
  if (page.lcpMs > BUDGET.lcpMs) failures.push(`${name}: LCP ${Math.round(page.lcpMs)} ms is over ${BUDGET.lcpMs} ms`);
  if (page.cls > BUDGET.cls) failures.push(`${name}: CLS ${page.cls} is over ${BUDGET.cls}`);
}
for (const [name, ms] of Object.entries(result.interactions)) {
  if (ms > BUDGET.interactionMs) failures.push(`${name}: slowest interaction ${ms} ms is over ${BUDGET.interactionMs} ms`);
}

const limits = `LCP ${BUDGET.lcpMs} ms, CLS ${BUDGET.cls}, interaction ${BUDGET.interactionMs} ms`;
if (failures.length > 0) {
  console.log(`### Over budget (${limits})\n\n${failures.map((f) => `- ${f}`).join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`### Within budget (${limits})`);
}
