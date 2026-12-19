/**
 * HTTP Basic auth for /admin (user "admin", password from ADMIN_PASSWORD).
 * Without a password the admin is open in development and hidden (404) in
 * production, so a deploy never exposes it by accident. Pure function so the
 * proxy and the server actions share it.
 */
export const ADMIN_USER = "admin";

export type AdminAccess = "ok" | "challenge" | "disabled";

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function checkAdminAccess(
  authorization: string | null | undefined,
  password = process.env.ADMIN_PASSWORD,
  production = process.env.NODE_ENV === "production",
): AdminAccess {
  if (!password) return production ? "disabled" : "ok";
  const [scheme, encoded] = (authorization ?? "").split(" ");
  if (scheme?.toLowerCase() !== "basic" || !encoded) return "challenge";
  let decoded: string;
  try {
    decoded = atob(encoded);
  } catch {
    return "challenge";
  }
  const separator = decoded.indexOf(":");
  const user = decoded.slice(0, separator);
  const given = decoded.slice(separator + 1);
  return separator > 0 && safeEqual(user, ADMIN_USER) && safeEqual(given, password) ? "ok" : "challenge";
}
