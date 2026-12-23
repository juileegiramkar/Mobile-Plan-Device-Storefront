export const SITE_NAME = "Aster Mobile";

/**
 * Absolute origin for link previews and other absolute URLs: the production
 * domain in production, the deployment's own URL on Vercel previews, and
 * localhost elsewhere. Vercel sets these variables at build and run time.
 */
export function siteUrl(): URL {
  const { VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL } = process.env;
  if (VERCEL_ENV === "production" && VERCEL_PROJECT_PRODUCTION_URL) return new URL(`https://${VERCEL_PROJECT_PRODUCTION_URL}`);
  if (VERCEL_URL) return new URL(`https://${VERCEL_URL}`);
  return new URL(`http://localhost:${process.env.PORT ?? 3000}`);
}
