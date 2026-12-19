/**
 * Builds data/phones.json from the open GSMArena-derived dataset at
 * https://github.com/ilyasozkurt/mobilephone-brands-and-models (GPL-3.0).
 *
 *   npm run data:import            # downloads the pinned dataset into .cache/
 *   npm run data:import -- <dir>   # or reads devices.json + brands.json from <dir>
 *
 * Keeps Android and iOS smartphones released 2018-2021 that have a price,
 * memory configurations and a battery rating, and normalizes their specs.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parsePhone, type RawDevice } from "../src/lib/catalog/parse-phone";

const SOURCE_REPO = "ilyasozkurt/mobilephone-brands-and-models";
const SOURCE_COMMIT = "4ba61b214a244ec1c4bafa6c6471d6ae07a2aa92";
const CACHE_DIR = path.join(process.cwd(), ".cache", "phone-dataset");
const OUT_FILE = path.join(process.cwd(), "data", "phones.json");

async function ensureSource(dir: string) {
  mkdirSync(dir, { recursive: true });
  for (const file of ["devices.json", "brands.json"]) {
    const target = path.join(dir, file);
    if (existsSync(target)) continue;
    const url = `https://raw.githubusercontent.com/${SOURCE_REPO}/${SOURCE_COMMIT}/${file}`;
    console.log(`Downloading ${url}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} returned ${res.status}`);
    writeFileSync(target, Buffer.from(await res.arrayBuffer()));
  }
}

async function main() {
  const dir = process.argv[2] ? path.resolve(process.argv[2]) : CACHE_DIR;
  if (!process.argv[2]) await ensureSource(dir);

  const devices: RawDevice[] = JSON.parse(
    readFileSync(path.join(dir, "devices.json"), "utf8"),
  ).RECORDS;
  const brandRows: { id: string; name: string }[] = JSON.parse(
    readFileSync(path.join(dir, "brands.json"), "utf8"),
  ).RECORDS;
  const brandNames = new Map(brandRows.map((b) => [b.id, b.name]));

  const reasons = new Map<string, number>();
  const phones = [];
  const slugs = new Set<string>();

  for (const raw of devices) {
    const brand = brandNames.get(raw.brand_id);
    if (!brand) continue;
    const result = parsePhone(raw, brand);
    if (!result.ok) {
      reasons.set(result.reason, (reasons.get(result.reason) ?? 0) + 1);
      continue;
    }
    let slug = result.phone.slug;
    for (let n = 2; slugs.has(slug); n++) slug = `${result.phone.slug}-${n}`;
    slugs.add(slug);
    phones.push({ ...result.phone, slug });
  }

  phones.sort((a, b) => b.featuredScore - a.featuredScore || a.name.localeCompare(b.name));

  mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  // One phone per line keeps the file small and its diffs readable.
  const header = {
    source: `https://github.com/${SOURCE_REPO}/tree/${SOURCE_COMMIT}`,
    license: "GPL-3.0",
    count: phones.length,
  };
  const body = phones.map((p) => JSON.stringify(p)).join(",\n");
  writeFileSync(
    OUT_FILE,
    `${JSON.stringify(header).slice(0, -1)},\n"phones": [\n${body}\n]}\n`,
  );

  const brands = new Set(phones.map((p) => p.brand));
  console.log(`Wrote ${phones.length} phones from ${brands.size} brands to ${OUT_FILE}`);
  console.log("Skipped:", Object.fromEntries([...reasons].sort((a, b) => b[1] - a[1])));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
