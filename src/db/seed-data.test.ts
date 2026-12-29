import { describe, expect, it } from "vitest";
import { promotionSeed, renewedPromotionWindows } from "./seed-data";

const DAY = 24 * 60 * 60 * 1000;
const seededAt = new Date("2026-12-19T12:00:00Z");
const seeded = promotionSeed(seededAt);
const windowOf = (slug: string) => {
  const promo = seeded.find((p) => p.slug === slug)!;
  return { slug, startsAt: promo.startsAt, endsAt: promo.endsAt };
};

describe("renewedPromotionWindows", () => {
  it("restarts an expired demo deal from now, with its original length", () => {
    const now = new Date(seededAt.getTime() + 12 * DAY);
    const [renewed] = renewedPromotionWindows([windowOf("samsung-flash-sale")], now);
    expect(renewed.slug).toBe("samsung-flash-sale");
    expect(renewed.startsAt).toEqual(new Date(now.getTime() - 1 * DAY));
    expect(renewed.endsAt).toEqual(new Date(now.getTime() + 10 * DAY));
  });

  it("renews a deal the moment it ends, as isLive stops showing it then", () => {
    const flash = windowOf("samsung-flash-sale");
    expect(renewedPromotionWindows([flash], flash.endsAt!)).toHaveLength(1);
    expect(renewedPromotionWindows([flash], new Date(flash.endsAt!.getTime() - 1))).toEqual([]);
  });

  it("leaves running deals, open-ended deals and deals added later alone", () => {
    const now = new Date(seededAt.getTime() + 12 * DAY);
    const rows = [
      windowOf("holiday-5g-bundle"), // runs for 30 days, so still live
      windowOf("byop-credit"), // no end date
      { slug: "added-in-admin", startsAt: seededAt, endsAt: new Date(seededAt.getTime() + DAY) },
    ];
    expect(renewedPromotionWindows(rows, now)).toEqual([]);
  });
});
