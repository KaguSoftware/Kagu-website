import type { Metadata } from "next";
import "./globals.css";
import "@/styles/site.css";
import "./[locale]/not-found.css";
import { rootFontVars } from "@/lib/rootFonts";
import { siteFontVars } from "@/lib/siteFonts";
import { SITE_URL } from "@/lib/seo";

/*
  Fallback 404 for URLs outside both root layouts. Rarely reached: the proxy
  routes every public path into [locale], whose not-found.tsx renders instead.
*/
export const metadata: Metadata = {
  title: "Not found, Kagu",
  metadataBase: new URL(SITE_URL),
};

export default function GlobalNotFound() {
  return (
    <html lang="en" dir="ltr" className={rootFontVars}>
      <body className="min-h-svh antialiased">
        <div className={`site ${siteFontVars}`}>
          <main id="main" className="nf">
            <div className="nf__body">
              <h1 className="nf__h1">Page not found.</h1>
              <p className="nf__p">The page you are looking for has moved, or never existed.</p>
              {/* full page load on purpose: this page renders outside every layout */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/" className="site-btn">
                Back home
              </a>
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
