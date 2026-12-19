import "server-only";
import { cookies } from "next/headers";
import { createFlagChecker, flagOverridesAllowed, parseOverrides } from "@/lib/flags/evaluate";
import { getFlags, toFlagStates } from "@/lib/flags/queries";
import { priceCart, type CartPricing } from "@/lib/promotions/engine";
import { getPromotionRules } from "@/lib/promotions/queries";
import { VISITOR_COOKIE } from "@/lib/visitor";
import { toEngineLines, type CartLine } from "./queries";

export const FLAG_OVERRIDE_COOKIE = "flag_overrides";

/**
 * Prices a cart for the current visitor: flags are evaluated with their
 * visitor id (so partial rollouts apply) and QA overrides outside production.
 */
export async function priceCartForVisitor(lines: CartLine[]): Promise<CartPricing> {
  const jar = await cookies();
  const [rules, flags] = await Promise.all([getPromotionRules(), getFlags()]);
  const isFlagOn = createFlagChecker(toFlagStates(flags), {
    visitorId: jar.get(VISITOR_COOKIE)?.value ?? null,
    overrides: flagOverridesAllowed() ? parseOverrides(jar.get(FLAG_OVERRIDE_COOKIE)?.value) : {},
  });
  return priceCart(toEngineLines(lines), rules, { now: new Date(), isFlagOn });
}
