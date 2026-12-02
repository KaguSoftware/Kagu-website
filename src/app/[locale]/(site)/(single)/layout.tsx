import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

/*
  Single-language pages: the EN/TR SEO guide pairs and the Turkish legal pages.
  Their content exists in one language only, so they live at their original
  root URLs ("/custom-website-fiyati") and 404 under /tr, /fa and /ar.
*/
export default async function SingleLanguageLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (locale !== "en") notFound();
  setRequestLocale(locale);
  return children;
}
