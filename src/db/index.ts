import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Db = PostgresJsDatabase<typeof schema>;

// Reuse one pool across hot reloads in development and across invocations of
// a warm serverless function in production.
const globalForDb = globalThis as unknown as { __storefrontDb?: Db };

export function db(): Db {
  if (globalForDb.__storefrontDb) return globalForDb.__storefrontDb;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and run `npm run db:up`.",
    );
  }

  const client = postgres(url, {
    // Serverless functions get one connection each; poolers such as Neon's
    // PgBouncer endpoint do not support prepared statements.
    max: process.env.VERCEL ? 1 : 10,
    prepare: !url.includes("-pooler"),
    onnotice: () => {},
  });

  globalForDb.__storefrontDb = drizzle(client, { schema });
  return globalForDb.__storefrontDb;
}

export { schema };
