import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { PromoStrip } from "@/components/promotions/promo-strip";
import { VitalsReporter } from "@/components/vitals/vitals-reporter";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Aster Mobile: phones and unlimited plans",
    template: "%s | Aster Mobile",
  },
  description:
    "Compare 1,200+ phones by real specs, pick a plan, and check out in minutes. A demo storefront for a fictional carrier.",
};

export const viewport: Viewport = {
  themeColor: "#4b33e0",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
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
