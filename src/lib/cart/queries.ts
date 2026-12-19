import "server-only";
import { asc, count, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db, schema } from "@/db";
import type { CartLineInput } from "@/lib/promotions/engine";

export const CART_COOKIE = "cart_id";
export const VISITOR_COOKIE = "vid";
export const MAX_LINES = 5;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | undefined): value is string {
  return !!value && UUID.test(value);
}

export async function getCartId(): Promise<string | null> {
  const id = (await cookies()).get(CART_COOKIE)?.value;
  return isUuid(id) ? id : null;
}

export type CartLine = {
  id: number;
  payment: "full" | "monthly";
  color: string | null;
  variant: { id: number; storageGb: number; ramGb: number; priceCents: number } | null;
  device: {
    slug: string;
    name: string;
    model: string;
    brandName: string;
    brandSlug: string;
    has5g: boolean;
    colors: schema.DeviceColor[];
  } | null;
  plan: { id: number; slug: string; name: string; monthlyPriceCents: number } | null;
};

export async function getCartLines(cartId: string): Promise<CartLine[]> {
  const { cartLines, deviceVariants, devices, brands, plans } = schema;
  const rows = await db()
    .select({
      id: cartLines.id,
      payment: cartLines.payment,
      color: cartLines.color,
      variantId: deviceVariants.id,
      storageGb: deviceVariants.storageGb,
      ramGb: deviceVariants.ramGb,
      priceCents: deviceVariants.priceCents,
      deviceSlug: devices.slug,
      deviceName: devices.name,
      deviceModel: devices.model,
      has5g: devices.has5g,
      colors: devices.colors,
      brandName: brands.name,
      brandSlug: brands.slug,
      planId: plans.id,
      planSlug: plans.slug,
      planName: plans.name,
      planPrice: plans.monthlyPriceCents,
    })
    .from(cartLines)
    .leftJoin(deviceVariants, eq(cartLines.variantId, deviceVariants.id))
    .leftJoin(devices, eq(deviceVariants.deviceId, devices.id))
    .leftJoin(brands, eq(devices.brandId, brands.id))
    .leftJoin(plans, eq(cartLines.planId, plans.id))
    .where(eq(cartLines.cartId, cartId))
    .orderBy(asc(cartLines.id));

  return rows.map((r) => ({
    id: r.id,
    payment: r.payment,
    color: r.color,
    variant:
      r.variantId !== null
        ? { id: r.variantId, storageGb: r.storageGb!, ramGb: r.ramGb!, priceCents: r.priceCents! }
        : null,
    device:
      r.deviceSlug !== null
        ? {
            slug: r.deviceSlug,
            name: r.deviceName!,
            model: r.deviceModel!,
            brandName: r.brandName!,
            brandSlug: r.brandSlug!,
            has5g: r.has5g!,
            colors: r.colors!,
          }
        : null,
    plan:
      r.planId !== null
        ? { id: r.planId, slug: r.planSlug!, name: r.planName!, monthlyPriceCents: r.planPrice! }
        : null,
  }));
}

export async function getCartLineCount(cartId: string): Promise<number> {
  const [row] = await db()
    .select({ n: count() })
    .from(schema.cartLines)
    .where(eq(schema.cartLines.cartId, cartId));
  return row?.n ?? 0;
}

/** Shapes cart lines for the promotions engine. */
export function toEngineLines(lines: CartLine[]): CartLineInput[] {
  return lines.map((line) => ({
    id: line.id,
    payment: line.payment,
    device:
      line.device && line.variant
        ? { brandSlug: line.device.brandSlug, has5g: line.device.has5g, priceCents: line.variant.priceCents }
        : null,
    plan: line.plan ? { slug: line.plan.slug, monthlyPriceCents: line.plan.monthlyPriceCents } : null,
  }));
}
