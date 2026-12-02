import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Analytics } from "@vercel/analytics/next";
import "../globals.css";

import { NavigationEvents } from "@/components/providers/NavigationEvents";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationJsonLd, SITE_URL } from "@/lib/seo";
import { rootFontVars } from "@/lib/rootFonts";
import { routing, dirFor, OG_LOCALES, type Locale } from "@/i18n/routing";

/*
  Root layout of the public site. The [locale] segment sets <html lang/dir>,
  so Persian and Arabic render right-to-left. The admin CMS has its own root
  layout (src/app/admin/layout.tsx).
*/

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("title"),
    description: t("description"),
    metadataBase: new URL(SITE_URL),
    openGraph: {
      siteName: "Kagu",
      type: "website",
      locale: OG_LOCALES[locale as Locale],
    },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#14161d",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      style={{ scrollbarGutter: "stable" }}
      className={rootFontVars}
    >
      <body className="min-h-svh antialiased">
        <JsonLd data={organizationJsonLd()} />
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
        <Suspense fallback={null}>
          <NavigationEvents />
        </Suspense>
        <Analytics />
      </body>
    </html>
  );
}
