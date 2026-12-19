/**
 * Loads the catalog, plans, promotions and feature flags into Postgres.
 *
 *   npm run db:seed            # replace catalog, plans, promotions, flags; clears carts
 *   npm run db:seed -- --all   # also clears orders and experiment events
 *   npm run db:seed -- --if-empty   # only seed a fresh database (deploys)
 *
 * Safe to re-run: everything it owns is replaced in one transaction.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { FLAG_SEED, PLAN_SEED, promotionSeed } from "../src/db/seed-data";
import type { ParsedPhone } from "../src/lib/catalog/parse-phone";
import { slugify } from "../src/lib/catalog/parse-phone";
import { conditionsSchema, rewardSchema } from "../src/lib/promotions/schema";

loadEnvConfig(process.cwd());

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function main() {
  // Prefer the direct connection for scripts when a pooler URL is the default.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const clearAll = process.argv.includes("--all");
  const ifEmpty = process.argv.includes("--if-empty");

  const { phones } = JSON.parse(
    readFileSync(path.join(process.cwd(), "data", "phones.json"), "utf8"),
  ) as { phones: ParsedPhone[] };

  const promotions = promotionSeed();
  for (const promo of promotions) {
    conditionsSchema.parse(promo.conditions);
    rewardSchema.parse(promo.reward);
  }

  const client = postgres(url, { max: 1, onnotice: () => {} });
  const db = drizzle(client, { schema });

  if (ifEmpty) {
    const [{ devices }] = await client<{ devices: number }[]>`select count(*)::int as devices from devices`;
    if (devices > 0) {
      console.log(`Database already has ${devices} phones; skipping seed`);
      await client.end();
      return;
    }
  }

  await db.transaction(async (tx) => {
    await tx.execute(sql`
      truncate table cart_lines, carts, device_variants, devices, brands,
        promotions, feature_flags, plans restart identity cascade
    `);
    if (clearAll) {
      await tx.execute(sql`truncate table orders, experiment_events restart identity`);
    }

    const brandNames = [...new Set(phones.map((p) => p.brand))].sort();
    const brandRows = await tx
      .insert(schema.brands)
      .values(brandNames.map((name) => ({ name, slug: slugify(name) })))
      .returning();
    const brandIds = new Map(brandRows.map((b) => [b.name, b.id]));

    for (const batch of chunk(phones, 200)) {
      const inserted = await tx
        .insert(schema.devices)
        .values(
          batch.map((p) => ({
            slug: p.slug,
            brandId: brandIds.get(p.brand)!,
            name: p.name,
            model: p.model,
            releaseYear: p.releaseYear,
            releaseDate: p.releaseDate,
            os: p.os,
            osVersion: p.osVersion,
            form: p.form,
            displayInches: p.displayInches,
            resolution: p.resolution,
            chipset: p.chipset,
            ramGb: p.ramGb,
            maxRamGb: p.maxRamGb,
            batteryMah: p.batteryMah,
            mainCameraMp: p.mainCameraMp,
            selfieCameraMp: p.selfieCameraMp,
            weightGrams: p.weightGrams,
            has5g: p.has5g,
            hasNfc: p.hasNfc,
            hasWirelessCharging: p.hasWirelessCharging,
            hasHeadphoneJack: p.hasHeadphoneJack,
            basePriceCents: p.basePriceCents,
            colors: p.colors,
            specs: p.specs,
            popularity: Math.round(p.featuredScore * 10),
            sourceId: p.sourceId,
          })),
        )
        .returning({ id: schema.devices.id, slug: schema.devices.slug });

      const ids = new Map(inserted.map((d) => [d.slug, d.id]));
      await tx.insert(schema.deviceVariants).values(
        batch.flatMap((p) =>
          p.variants.map((v) => ({
            deviceId: ids.get(p.slug)!,
            storageGb: v.storageGb,
            ramGb: v.ramGb,
            priceCents: v.priceCents,
            sku: `${p.slug}-${v.storageGb}gb-${String(v.ramGb).replace(".", "_")}gb`,
          })),
        ),
      );
    }

    await tx.insert(schema.plans).values(PLAN_SEED);
    await tx.insert(schema.featureFlags).values(FLAG_SEED);
    await tx.insert(schema.promotions).values(promotions);
  });

  const [{ count }] = await db.execute<{ count: string }>(sql`select count(*) from devices`);
  console.log(
    `Seeded ${count} phones, ${PLAN_SEED.length} plans, ${promotions.length} promotions, ${FLAG_SEED.length} flags`,
  );
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
