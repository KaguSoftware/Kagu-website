import { defineRouting } from "next-intl/routing";

/*
  Public-site locales. English is served at the root ("/work"); the others are
  prefixed ("/tr/work", "/fa/work", "/ar/work"). The admin CMS is not localized.
*/
export const routing = defineRouting({
  locales: ["en", "tr", "fa", "ar"],
  defaultLocale: "en",
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];

export const RTL_LOCALES: readonly Locale[] = ["fa", "ar"];

export function dirFor(locale: string): "rtl" | "ltr" {
  return (RTL_LOCALES as readonly string[]).includes(locale) ? "rtl" : "ltr";
}

/** Each language named in itself, for the language switcher. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  tr: "Türkçe",
  fa: "فارسی",
  ar: "العربية",
};

/** Open Graph locale codes. */
export const OG_LOCALES: Record<Locale, string> = {
  en: "en_US",
  tr: "tr_TR",
  fa: "fa_IR",
  ar: "ar_AR",
};

/** Narrow a route param to a Locale (the [locale] layout already 404s unknown ones). */
export function asLocale(locale: string): Locale {
  return (routing.locales as readonly string[]).includes(locale)
    ? (locale as Locale)
    : routing.defaultLocale;
}

/** Pages that exist in one language only, at root URLs (see (site)/(single)). */
export const SINGLE_LANGUAGE_PATHS = [
  "/admin-sistemleri",
  "/admin-systems",
  "/butik-operatoler-dijital-arac",
  "/butik-operator-yazilimi",
  "/custom-website-fiyati",
  "/custom-website-pricing",
  "/digital-tools-for-boutique-operators",
  "/full-stack-platform-cost",
  "/full-stack-platform-maliyeti",
  "/gizlilik",
  "/mesafeli-satis",
  "/multilingual-support-fiyat",
  "/multilingual-support-pricing",
  "/teslimat-iade",
] as const;
