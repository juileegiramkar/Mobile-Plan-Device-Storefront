import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { PromoStrip } from "@/components/promotions/promo-strip";
import { VitalsReporter } from "@/components/vitals/vitals-reporter";
import { SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const description =
  "Compare 1,200+ phones by real specs, pick a plan, and check out in minutes. A demo storefront for a fictional carrier.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: "Aster Mobile: phones and unlimited plans",
    template: "%s | Aster Mobile",
  },
  description,
  // Link previews (LinkedIn, Slack, iMessage, X). Pages inherit these and
  // Next.js fills og:title and og:description from each page's own metadata;
  // the image comes from opengraph-image.tsx files.
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#4b33e0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The design system also has a dark theme. The storefront stays light until every page supports it.
    <html lang="en" data-theme="light" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-raised focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <PromoStrip />
        <SiteHeader />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        {/* Real-user Core Web Vitals: Vercel Speed Insights, and our own per-metric store for /admin. */}
        <SpeedInsights />
        <VitalsReporter />
      </body>
    </html>
  );
}
