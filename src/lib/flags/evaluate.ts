/**
 * Feature flag evaluation. Flags live in Postgres (key, enabled, rollout %).
 * A visitor's bucket is a stable hash of flag key + visitor id, so the same
 * visitor keeps seeing the same thing as a rollout grows.
 */

export type FlagState = { key: string; enabled: boolean; rolloutPercent: number };

/** FNV-1a 32-bit hash, mapped to a bucket from 0 to 99. */
export function bucket(seed: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) % 100;
}

/**
 * Without a visitor id (static, shared pages) only flags rolled out to 100%
 * are on, so cached pages never show a partially rolled-out feature.
 */
export function isFlagOn(flag: FlagState | undefined, visitorId?: string | null): boolean {
  if (!flag || !flag.enabled) return false;
  if (flag.rolloutPercent >= 100) return true;
  if (flag.rolloutPercent <= 0 || !visitorId) return false;
  return bucket(`${flag.key}:${visitorId}`) < flag.rolloutPercent;
}

/**
 * Parses the QA override cookie, e.g. "promo-google-launch:1,promo-byop:0".
 * Only honored outside production (see flagOverridesAllowed).
 */
export function parseOverrides(value: string | undefined): Record<string, boolean> {
  const overrides: Record<string, boolean> = {};
  for (const part of (value ?? "").split(",")) {
    const match = /^([a-z0-9-]{1,64}):([01])$/.exec(part.trim());
    if (match) overrides[match[1]] = match[2] === "1";
  }
  return overrides;
}

export function flagOverridesAllowed(env: Record<string, string | undefined> = process.env): boolean {
  return env.ALLOW_FLAG_OVERRIDES === "1" || (env.VERCEL_ENV ?? env.NODE_ENV) !== "production";
}

export function createFlagChecker(
  flags: FlagState[],
  options: { visitorId?: string | null; overrides?: Record<string, boolean> } = {},
): (key: string) => boolean {
  const byKey = new Map(flags.map((f) => [f.key, f]));
  return (key) => options.overrides?.[key] ?? isFlagOn(byKey.get(key), options.visitorId);
}
