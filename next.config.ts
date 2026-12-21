import type { NextConfig } from "next";

// Multi-tenant mode (v75, VibeClient shared gift-page host): features a gift
// page doesn't offer are switched off by routing them to a 404 route. Only a
// build with MULTI_TENANT=1 gets these rewrites; per-site builds are
// unchanged.
const DISABLED_IN_MULTI_TENANT = [
  "/api/booking/:path*",
  "/api/commerce/:path*",
  "/api/entries/:path*",
  "/api/forms/:path*",
  "/api/reviews/:path*",
  "/api/search/:path*",
  "/api/shopper-auth/:path*",
  "/api/staging-help/:path*",
  "/api/trips/:path*",
  "/blog/rss.xml",
  "/trip-app.webmanifest",
  "/demo-checkout/:path*",
  "/booking-confirmed",
  "/trip-booked",
];

const nextConfig: NextConfig =
  process.env.MULTI_TENANT === "1"
    ? {
        async rewrites() {
          return {
            beforeFiles: DISABLED_IN_MULTI_TENANT.map((source) => ({ source, destination: "/api/disabled" })),
            afterFiles: [],
            fallback: [],
          };
        },
      }
    : {};

export default nextConfig;
