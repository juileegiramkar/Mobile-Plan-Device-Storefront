import Link from "next/link";
import { getStorefrontPromotions } from "@/lib/promotions/queries";
import { dealHref, formatEnds } from "@/lib/promotions/links";

/** Thin sitewide banner with the top live promotion. Gated by the sitewide-banner flag. */
export async function PromoStrip() {
  const { banners, showSitewideBanner } = await getStorefrontPromotions();
  const top = banners[0];
  if (!showSitewideBanner || !top) return null;
  const ends = formatEnds(top.endsAt);
  return (
    <div className="bg-ink text-white">
      <div className="container-page flex min-h-10 items-center justify-center gap-2 py-2 text-center text-sm">
        <span className="font-medium">{top.title}</span>
        {ends && <span className="hidden text-white/70 sm:inline">· {ends}</span>}
        <Link href={dealHref(top)} className="font-semibold underline underline-offset-2 hover:text-accent-100">
          Shop the deal
        </Link>
      </div>
    </div>
  );
}
