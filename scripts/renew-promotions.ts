/**
 * Moves the dates of expired demo deals forward, so the storefront always has
 * its limited-time deals running (see renewedPromotionWindows). Runs on every
 * Vercel build, after migrations and the first-time seed.
 *
 *   npm run db:renew-promotions
 *
 * Only seeded deals whose end date has passed change; everything else,
 * including edits made in /admin, is kept.
 */
import { loadEnvConfig } from "@next/env";
import { eq, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { renewedPromotionWindows } from "../src/db/seed-data";

loadEnvConfig(process.cwd());

async function main() {
  // Prefer the direct connection for scripts when a pooler URL is the default.
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");

  const client = postgres(url, { max: 1, onnotice: () => {} });
  const db = drizzle(client, { schema });
  const now = new Date();

  const expired = await db
    .select({ slug: schema.promotions.slug, startsAt: schema.promotions.startsAt, endsAt: schema.promotions.endsAt })
    .from(schema.promotions)
    .where(lte(schema.promotions.endsAt, now));

  const renewed = renewedPromotionWindows(expired, now);
  for (const { slug, startsAt, endsAt } of renewed) {
    await db.update(schema.promotions).set({ startsAt, endsAt }).where(eq(schema.promotions.slug, slug));
    console.log(`Renewed ${slug}: now ends ${endsAt?.toISOString().slice(0, 10)}`);
  }
  if (renewed.length === 0) console.log("No expired demo deals to renew");
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
