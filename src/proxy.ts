import { NextResponse, type NextRequest } from "next/server";
import { checkAdminAccess } from "@/lib/admin/auth";
import { assignPlanLayout, isPlanLayout } from "@/lib/experiments/plan-layout";
import { isUuid, VISITOR_COOKIE, visitorCookieOptions } from "@/lib/visitor";

/**
 * Runs before /plans and /admin only, so every other page is served straight
 * from the static cache.
 *
 * /plans: gives the visitor an id if they have none, picks their layout for
 * the A/B test (sticky, from a hash of the id) and rewrites to the matching
 * prerendered page. `?variant=table` previews a layout for QA.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) return adminGate(request);

  // Layout pages are only reachable through /plans, so exposures stay clean.
  if (pathname.startsWith("/plans/v/")) {
    return NextResponse.redirect(new URL("/plans", request.url));
  }

  const existing = request.cookies.get(VISITOR_COOKIE)?.value;
  const visitorId = isUuid(existing) ? existing : crypto.randomUUID();
  const preview = request.nextUrl.searchParams.get("variant");
  const layout = isPlanLayout(preview) ? preview : assignPlanLayout(visitorId);

  const url = request.nextUrl.clone();
  url.pathname = `/plans/v/${layout}`;
  const response = NextResponse.rewrite(url);
  if (visitorId !== existing) response.cookies.set(VISITOR_COOKIE, visitorId, visitorCookieOptions);
  response.headers.set("x-plan-layout", layout);
  return response;
}

function adminGate(request: NextRequest) {
  const access = checkAdminAccess(request.headers.get("authorization"));
  if (access === "ok") return NextResponse.next();
  if (access === "disabled") return new NextResponse("Not found", { status: 404 });
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": `Basic realm="Aster Mobile admin", charset="UTF-8"` },
  });
}

export const config = {
  matcher: ["/plans", "/plans/v/:layout", "/admin", "/admin/:path*"],
};
