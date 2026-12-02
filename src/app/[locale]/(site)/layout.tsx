import type { Viewport } from "next";
import "@/styles/site.css";

import { siteFontVars } from "@/lib/siteFonts";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooterServer } from "@/components/layout/SiteFooterServer";
import { PageTransition } from "@/components/site/PageTransition";
import { HeroField } from "@/components/ascii/HeroField";

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`site ${siteFontVars}`}>
      <SiteHeader />
      <PageTransition>
        <main id="main">
          {/* one faint field, fixed behind every page; the page content sits above it */}
          <HeroField className="hero-rain--soft hero-rain--fixed" />
          {children}
        </main>
        <SiteFooterServer />
      </PageTransition>
    </div>
  );
}
