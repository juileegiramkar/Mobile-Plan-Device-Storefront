import type { NextRequest } from "next/server";
import { isAutomatedUserAgent, routeFor } from "@/lib/vitals/metrics";
import { recordVital } from "@/lib/vitals/queries";
import { vitalReportSchema } from "@/lib/vitals/schema";

const MAX_BODY_BYTES = 1024;

const empty = (status: number) => new Response(null, { status });

/**
 * Receives one Core Web Vitals metric per request from the browser reporter.
 * Malformed reports are rejected; reports from crawlers, automated browsers
 * and untracked pages are accepted but not stored.
 */
export async function POST(request: NextRequest) {
  // Browsers mark cross-site requests; only this site's pages may report.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return empty(403);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return empty(413);

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return empty(413);
  const parsed = vitalReportSchema.safeParse(parseJson(body));
  if (!parsed.success) return empty(400);

  const route = routeFor(parsed.data.path);
  if (!route || isAutomatedUserAgent(request.headers.get("user-agent"))) return empty(204);

  await recordVital(parsed.data, route);
  return empty(204);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
