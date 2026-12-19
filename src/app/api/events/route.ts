import type { NextRequest } from "next/server";
import { z } from "zod";
import { recordEvent } from "@/lib/experiments/events";
import { PLAN_LAYOUT_EXPERIMENT, PLAN_LAYOUTS } from "@/lib/experiments/plan-layout";
import { isUuid, VISITOR_COOKIE } from "@/lib/visitor";

// Only exposures come from the browser. Conversions are logged by the server
// actions that perform them, so they cannot be forged from the client.
const exposureSchema = z.object({
  experiment: z.literal(PLAN_LAYOUT_EXPERIMENT),
  variant: z.enum(PLAN_LAYOUTS),
  event: z.literal("exposure"),
});

export async function POST(request: NextRequest) {
  const visitorId = request.cookies.get(VISITOR_COOKIE)?.value;
  const parsed = exposureSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  if (!isUuid(visitorId)) return new Response(null, { status: 204 });

  await recordEvent(visitorId, parsed.data.variant, "exposure");
  return new Response(null, { status: 204 });
}
