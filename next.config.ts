import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (.next/standalone).
  output: "standalone",
  images: {
    // AVIF first, WebP fallback — noticeably smaller case screenshots/portraits.
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      { source: "/start-project", destination: "/contact", permanent: true },
      { source: "/proje-baslat", destination: "/contact", permanent: true },
      {
        source: "/start-marketing",
        destination: "/contact?topic=marketing",
        permanent: true,
      },
    ];
  },
  experimental: {
    serverActions: {
      // Pasted screenshots in /admin/learnings upload through a Server Action;
      // the 1MB default rejects most PNGs.
      bodySizeLimit: "8mb",
    },
  },
};

// Source-map upload only happens when SENTRY_AUTH_TOKEN is set; otherwise the
// wrapper is silent and does nothing extra. SENTRY_ORG / SENTRY_PROJECT are
// read from the environment.
export default withSentryConfig(nextConfig, {
  silent: true,
  telemetry: false,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
});
