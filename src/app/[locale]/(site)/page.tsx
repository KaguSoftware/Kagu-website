import type { Metadata } from "next";
import { AsciiHero } from "@/components/site/home/AsciiHero";
import { HomeWork } from "@/components/site/home/HomeWork";
import { HomeClosing } from "@/components/site/home/HomeClosing";
import { getCases, getFeaturedCases, getStudio } from "@/lib/content";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { asLocale } from "@/i18n/routing";
import { localizedMetadata, localePath, webPageJsonLd, type PageLang } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: "home.meta" });
  return localizedMetadata({
    title: t("title"),
    description: t("description"),
    path: "/",
    locale: locale as PageLang,
  });
}

// Statically prerendered; hourly ISR is a safety net — admin edits already
// bust this via revalidatePublic().
export const revalidate = 3600;

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(asLocale(locale));
  const t = await getTranslations("home.meta");
  const [featured, studio] = await Promise.all([getFeaturedCases(), getStudio()]);
  const cases = featured.length ? featured : await getCases();
  const email = studio.email || "contact@kagusoftware.com";

  return (
    <div className="home">
      <JsonLd
        data={webPageJsonLd({
          title: t("title"),
          description: t("description"),
          path: localePath("/", locale as PageLang),
          lang: locale as PageLang,
        })}
      />
      <AsciiHero />
      <HomeWork cases={cases} />
      <HomeClosing email={email} />
    </div>
  );
}
