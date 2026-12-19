import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // SOURCEMAPS=1 npm run build: browser source maps for profiling production.
  productionBrowserSourceMaps: process.env.SOURCEMAPS === "1",
  images: {
    // AVIF first (roughly 20-30% smaller than WebP for these renders), WebP fallback.
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75],
    // Phone-first breakpoints; the defaults go up to 3840px, which no page here needs.
    deviceSizes: [390, 640, 828, 1080, 1280, 1600],
    imageSizes: [96, 160, 256, 320],
    // Product renders only change when regenerated, so let the CDN keep them.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  // experimental.inlineCss was measured and left off: it also copies the 40 KB
  // stylesheet into the inline RSC payload, and FCP got worse on every page.
  async headers() {
    return [
      {
        source: "/generated/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
