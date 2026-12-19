/**
 * Anonymous visitor id. The proxy sets it on pages that need one (the plan
 * layout experiment); cart actions set it too. It keys experiment
 * assignment and percentage rollouts of feature flags, nothing else.
 */
export const VISITOR_COOKIE = "vid";
export const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | null | undefined): value is string {
  return !!value && UUID.test(value);
}

export const visitorCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: VISITOR_COOKIE_MAX_AGE,
} as const;
