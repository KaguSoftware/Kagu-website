import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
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
    // 404 for URLs outside both root layouts (public site and admin).
    globalNotFound: true,
    serverActions: {
      // Pasted screenshots in /admin/learnings upload through a Server Action;
      // the 1MB default rejects most PNGs.
      bodySizeLimit: "8mb",
    },
  },
};

export default withNextIntl(nextConfig);
