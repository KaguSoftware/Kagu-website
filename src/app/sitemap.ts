import type { MetadataRoute } from "next";
import { getCases } from "@/lib/content";
import { SITE_URL, CONTENT_UPDATED, localeAlternates, localePath, type PageLang } from "@/lib/seo";

const LOCALES: PageLang[] = ["en", "tr", "fa", "ar"];
type Entry = MetadataRoute.Sitemap[number];

/** One entry per locale for a page translated into every language, each
 *  carrying the full hreflang set. `path` is the unprefixed (English) path. */
function localized(path: string, rest: Omit<Entry, "url" | "alternates">): Entry[] {
  const abs = (p: string) => `${SITE_URL}${p === "/" ? "/" : p}`;
  const languages = Object.fromEntries(
    Object.entries(localeAlternates(path)).map(([l, p]) => [l, abs(p)]),
  );
  return LOCALES.map((l) => ({ url: abs(localePath(path, l)), alternates: { languages }, ...rest }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cases = await getCases();
  const lastModified = new Date();
  // The static marketing/SEO pages carry the date their copy was last reviewed.
  const contentDate = new Date(`${CONTENT_UPDATED}T00:00:00Z`);
  return [
    // Pages translated into en / tr / fa / ar.
    ...localized("/", { lastModified: contentDate, changeFrequency: "monthly", priority: 1 }),
    ...localized("/work", { lastModified, changeFrequency: "monthly", priority: 0.9 }),
    ...localized("/marketing", { lastModified: contentDate, changeFrequency: "monthly", priority: 0.9 }),
    ...localized("/about", { lastModified, changeFrequency: "yearly", priority: 0.7 }),
    ...localized("/contact", { lastModified, changeFrequency: "yearly", priority: 0.7 }),
    // Single-language pages (root URLs only).
    // SEO cluster pages — TR pages own their cluster, EN pages are the hreflang pair.
    { url: `${SITE_URL}/butik-operator-yazilimi`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/custom-website-fiyati`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/custom-website-pricing`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/full-stack-platform-maliyeti`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/full-stack-platform-cost`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/multilingual-support-fiyat`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/multilingual-support-pricing`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/butik-operatoler-dijital-arac`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/digital-tools-for-boutique-operators`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/admin-sistemleri`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/admin-systems`, lastModified: contentDate, changeFrequency: "monthly", priority: 0.7 },
    // Legal pages
    { url: `${SITE_URL}/mesafeli-satis`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/teslimat-iade`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/gizlilik`, lastModified, changeFrequency: "yearly", priority: 0.3 },
    ...cases.flatMap((c) =>
      localized(`/work/${c.slug}`, { lastModified, changeFrequency: "yearly", priority: 0.85 }),
    ),
  ];
}
