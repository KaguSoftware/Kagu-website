import type { Metadata } from "next";
import { Scramble } from "@/components/ascii/Scramble";
import { Typewriter } from "@/components/ascii/Typewriter";
import { NavLink } from "@/components/site/NavLink";
import { AsciiBanner, AsciiBlock } from "@/components/ascii/AsciiBlock";
import { AsciiVideo } from "@/components/ascii/AsciiVideo";
import { frame, rule, spark } from "@/components/ascii/asciiArt";
import { GroupIcon } from "@/components/site/work/GroupIcon";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { asLocale } from "@/i18n/routing";
import { localizedMetadata, localePath, webPageJsonLd, type PageLang } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import "@/components/site/work/work.css";
import "@/components/site/marketing/marketing.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/marketing">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: "marketing.meta" });
  return localizedMetadata({
    title: t("title"),
    description: t("description"),
    path: "/marketing",
    locale: locale as PageLang,
  });
}

/* Service copy lives in messages (marketing.services.<id>); structure here. */
const SERVICES = [
  { id: "google", piece: "ribbon" },
  { id: "social", piece: "fold" },
  { id: "ads", piece: "wing" },
] as const;

type ServiceCopy = { title: string; line: string; items: { name: string; text: string }[] };

/* ASCII charts, plain characters only */
const bar = (n: number, w = 30) => "#".repeat(n) + ".".repeat(w - n);
const CHARTS: Record<string, string> = {
  google: frame(
    [
      "visibility, first 6 months",
      "",
      "month 1  " + bar(4) + "  04",
      "month 2  " + bar(8) + "  08",
      "month 3  " + bar(13) + "  13",
      "month 4  " + bar(19) + "  19",
      "month 5  " + bar(24) + "  24",
      "month 6  " + bar(29) + "  29",
    ],
    { title: "search", pad: 2 },
  ),
  social: frame(
    [
      "weekly reach",
      "",
      spark([0.1, 0.18, 0.15, 0.3, 0.28, 0.42, 0.4, 0.55, 0.52, 0.7, 0.68, 0.85, 0.9, 1]),
      spark([0.05, 0.1, 0.12, 0.2, 0.18, 0.3, 0.35, 0.4, 0.44, 0.5, 0.6, 0.62, 0.7, 0.78]),
      rule(14, "-"),
      "w1            w14",
    ],
    { title: "social", pad: 2 },
  ),
  ads: frame(
    [
      "from view to message",
      "",
      "views     " + "#".repeat(30),
      "clicks    " + "#".repeat(18),
      "visits    " + "#".repeat(11),
      "messages  " + "#".repeat(5),
    ],
    { title: "ads", pad: 2 },
  ),
};

const STEPS = ["talk", "plan", "run"] as const;

export default async function MarketingPage({ params }: PageProps<"/[locale]/marketing">) {
  const { locale } = await params;
  setRequestLocale(asLocale(locale));
  const t = await getTranslations("marketing");
  const copy = t.raw("services" as never) as Record<(typeof SERVICES)[number]["id"], ServiceCopy>;
  const services = SERVICES.map((s) => ({ ...s, ...copy[s.id] }));
  return (
    <>
      <JsonLd
        data={webPageJsonLd({
          title: t("meta.title"),
          description: t("meta.description"),
          path: localePath("/marketing", locale as PageLang),
          lang: locale as PageLang,
        })}
      />

      <section className="site-wrap mk-hero" data-hero data-hero-wait>
        <AsciiBanner word="MARKETING" tone="shimmer" assemble className="mk-banner" />
        <div className="mk-hero__text hero-text-in">
          <h1 className="sr-only">{t("h1")}</h1>
          <h2 className="mk-hero__title"><Typewriter text={t("title")} delay={2300} speed={45} cursor /></h2>
          <p><Scramble text={t("lede")} duration={700} delay={2200} random immediate /></p>
          <NavLink href="/contact?topic=marketing" className="site-btn">
            {t("cta")}
          </NavLink>
        </div>
        <figure className="mk-reel hero-text-in">
          <AsciiVideo
            src="/marketing/vision-reel.mp4"
            label={t("reelLabel")}
            fontSize={6}
            className="mk-reel__video"
          />
          <figcaption>{t("reelCaption")}</figcaption>
        </figure>
      </section>

      <div className="site-wrap">
        {services.map((s) => (
          <section key={s.id} className="mk-svc" aria-labelledby={`mk-${s.id}`}>
            <div className="mk-svc__head">
              <GroupIcon piece={s.piece} className="mk-svc__ic" />
              <h2 id={`mk-${s.id}`}>{s.title}</h2>
              <p>{s.line}</p>
              <AsciiBlock art={CHARTS[s.id]} tone="muted" size="clamp(8px, 1.9vw, 12px)" className="mk-chart" />
            </div>
            <ul className="mk-svc__list">
              {s.items.map((it) => (
                <li key={it.name}>
                  <span className="mk-svc__name">{it.name}</span>
                  <span className="mk-svc__text">{it.text}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className="mk-steps" aria-labelledby="mk-steps-h">
          <h2 id="mk-steps-h">{t("stepsTitle")}</h2>
          <ol className="mk-steps__list">
            {STEPS.map((s, i) => (
              <li key={s} className="glass">
                <span className="mk-steps__n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{t(`steps.${s}.title`)}</h3>
                <p>{t(`steps.${s}.text`)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mk-with">
          <p>{t("withSite")}</p>
          <NavLink href="/work" className="site-btn">
            {t("seeWork")} <span className="dir-arrow" aria-hidden="true">&rarr;</span>
          </NavLink>
        </section>

        <section className="mk-close">
          <h2>{t("ctaTitle")}</h2>
          <NavLink href="/contact?topic=marketing" className="site-btn">
            {t("cta")}
          </NavLink>
        </section>
      </div>
    </>
  );
}
