// Prints a perf/*.json result (from scripts/perf.ts) as a Markdown table.
import { readFileSync } from "node:fs";

const file = process.argv[2] ?? "perf/latest.json";
const result = JSON.parse(readFileSync(file, "utf8"));

const lines = [
  `### Lab performance (${result.cpuSlowdown}x CPU, host benchmarkIndex ${result.benchmarkIndex}, median of ${result.runs})`,
  "",
  "| Page | Score | LCP | FCP | CLS | TBT |",
  "| --- | ---: | ---: | ---: | ---: | ---: |",
  ...Object.entries(result.pages).map(
    ([name, p]) => `| ${name} | ${p.score} | ${(p.lcpMs / 1000).toFixed(2)} s | ${(p.fcpMs / 1000).toFixed(2)} s | ${p.cls} | ${p.tbtMs} ms |`,
  ),
  "",
  "| Interaction | Slowest (INP-like) |",
  "| --- | ---: |",
  ...Object.entries(result.interactions).map(([name, ms]) => `| ${name} | ${ms} ms |`),
];
console.log(lines.join("\n"));
