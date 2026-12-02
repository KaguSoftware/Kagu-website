import type { Metadata } from "next";
import { NavLink } from "@/components/site/NavLink";
import { getCases } from "@/lib/content";
import { localizeGroups, caseGroup, oneLiner, type GroupCopy, type GroupId } from "@/lib/productGroups";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { asLocale } from "@/i18n/routing";
import { getOneLiners } from "@/i18n/oneLiners";
import { GroupHead } from "@/components/site/work/GroupHead";
import { GroupIcon } from "@/components/site/work/GroupIcon";
import { AsciiBanner, AsciiBlock } from "@/components/ascii/AsciiBlock";
import Image from "next/image";
import { Scramble } from "@/components/ascii/Scramble";
import { frame, rule } from "@/components/ascii/asciiArt";
import { localizedMetadata, type PageLang } from "@/lib/seo";
import "@/components/site/work/work.css";
import "@/components/site/mock.css";

export async function generateMetadata({ params }: PageProps<"/[locale]/work">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: "work.meta" });
  return localizedMetadata({
    title: t("title"),
    description: t("description"),
    path: "/work",
    locale: locale as PageLang,
  });
}

// Static + hourly ISR; admin edits bust this instantly via revalidatePublic().
export const revalidate = 3600;

const SKETCH = frame(
  [
    "",
    "      .-\"\"\"\"-.        .-\"\"\"\"-.",
    "     /  .--.  \\      /  .--.  \\",
    "    |  ( oo )  |    |  ( oo )  |",
    "     \\  '--'  /      \\  '--'  /",
    "      '-.__.-'        '-.__.-'",
    "   " + rule(30, "~-"),
    "   waiting for the first project",
    "",
  ],
  { title: "studio sketch", style: "round", pad: 4 },
);

export default async function WorkPage({ params }: PageProps<"/[locale]/work">) {
  const { locale } = await params;
  setRequestLocale(asLocale(locale));
  const t = await getTranslations("work");
  const groups = localizeGroups(t.raw("groups" as never) as Record<GroupId, GroupCopy>);
  const known = await getOneLiners();
  const cases = await getCases();
  return (
    <>
      <header className="site-wrap work-open" data-hero data-hero-wait>
        <h1 className="sr-only">{t("h1")}</h1>
        <div className="work-open__row">
          <AsciiBanner word="WORK" tone="shimmer" assemble />
        </div>
        <ul className="work-sheet hero-text-in" aria-label={t("categoriesAria")}>
          {groups.map((g) => (
            <li key={g.id}>
              <a href={`#group-${g.id}`} className="work-sheet__tile">
                <span className="work-sheet__img work-sheet__img--cat">
                  <GroupIcon piece={g.piece} className="work-sheet__ic" />
                  <span className="work-sheet__name">{g.title}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="work-open__text hero-text-in">
          <h2 className="work-open__title">
            <Scramble text={t("title")} duration={700} delay={2200} random immediate />
          </h2>
          <p className="work-open__lede">
            <Scramble text={t("lede")} duration={700} delay={2200} random immediate />
          </p>
        </div>
      </header>

      <div className="site-wrap">
        {groups.map((g, gi) => {
          const items = cases.filter((c) => caseGroup[c.slug] === g.id);
          return (
            <section key={g.id} id={`group-${g.id}`} className="work-group" aria-labelledby={`g-${g.id}`}>
              <GroupHead group={g} index={gi} />

              {items.length > 0 ? (
                <div className="work-projects">
                  {items.map((c, i) => (
                    <NavLink key={c.slug} href={`/work/${c.slug}`} className="work-proj glass">
                      <div className="work-thumb">
                        <div className={`mock mock--${c.device === "mobile" ? "phone" : "monitor"}`}>
                          <div className="mock__screen">
                            {c.thumbnail && (
                              <Image
                                src={c.thumbnail}
                                alt={c.thumbnailAlt ?? t("previewAlt", { client: c.client })}
                                width={0}
                                height={0}
                                sizes="(max-width: 860px) 70vw, 420px"
                                className="mock__img"
                                style={{ width: "auto", height: "auto" }}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="work-proj__body">
                        <span className="work-proj__n">{String(i + 1).padStart(2, "0")}</span>
                        <h3 lang="en">{c.client}</h3>
                        <p>{oneLiner(c, known(c.slug))}</p>
                      </div>
                    </NavLink>
                  ))}
                </div>
              ) : (
                <div className="work-empty glass">
                  <AsciiBlock art={SKETCH} tone="muted" />
                  <p>{g.emptyNote || t("empty")}</p>
                </div>
              )}
            </section>
          );
        })}

        <p className="work-also">{t("alsoDesign")}</p>

        <section className="work-cta">
          <h2>{t("ctaTitle")}</h2>
          <NavLink href="/contact" className="site-btn">
            {t("cta")}
          </NavLink>
        </section>
      </div>
    </>
  );
}
