import type { Metadata } from "next";
import { Scramble } from "@/components/ascii/Scramble";
import { getStudio, getTeam, type Studio, type TeamMember } from "@/lib/content";
import { localizedMetadata, localePath, webPageJsonLd, type PageLang } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { asLocale } from "@/i18n/routing";
import { JsonLd } from "@/components/seo/JsonLd";
import { AsciiBanner, AsciiBlock } from "@/components/ascii/AsciiBlock";
import { TeamRoster, type RosterMember } from "./TeamRoster";
import "@/components/site/about/about.css";


/** Readable, URL-safe slug from a name (e.g. "Majed Ahdab" → "majed-ahdab"). */
function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip combining accents
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Cofounders lead, then senior associates, then associates. Each gets a
 * stable, de-duplicated slug so it has a shareable `?member=` deep link.
 */
function withSlugs(team: TeamMember[]): RosterMember[] {
  const ordered = [
    ...team.filter((m) => m.segment === "cofounder"),
    ...team.filter((m) => m.segment === "senior_associate"),
    ...team.filter((m) => m.segment === "associate"),
  ];
  const seen = new Map<string, number>();
  return ordered.map((m) => {
    const base = slugify(m.name) || m.id.slice(0, 8);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return { ...m, slug: n === 0 ? base : `${base}-${n + 1}` };
  });
}

async function safeStudio(): Promise<Studio | null> {
  try {
    return await getStudio();
  } catch {
    return null;
  }
}

type AboutPageProps = PageProps<"/[locale]/about">;

// Per-person metadata so a shared/QR deep link previews that member by name.
export async function generateMetadata({
  params,
  searchParams,
}: AboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  const { member } = await searchParams;
  const t = await getTranslations({ locale: asLocale(locale), namespace: "about.meta" });
  const base = localizedMetadata({
    title: t("title"),
    description: t("description"),
    path: "/about",
    locale: locale as PageLang,
  });
  if (typeof member !== "string") return base;
  const found = withSlugs(await getTeam()).find((m) => m.slug === member);
  if (!found) return base;
  return {
    ...base,
    title: `${found.name} · Kagu`,
    description: found.bio || t("description"),
  };
}

export default async function AboutPage({ params, searchParams }: AboutPageProps) {
  const { locale } = await params;
  setRequestLocale(asLocale(locale));
  const t = await getTranslations("about");
  const [{ member }, team, studio] = await Promise.all([searchParams, getTeam(), safeStudio()]);
  const members = withSlugs(team);
  const initialOpen =
    typeof member === "string" && members.some((m) => m.slug === member) ? member : null;
  // mission/principles/metrics come from the CMS (English for now)
  const mission = studio?.mission || t("lead");
  // the closing sentence is the one-line headline, everything before it is the explaining paragraph
  const sentences = mission.match(/\S.*?[.!?](?=\s|$)|\S[^]*$/g)?.map((x) => x.trim()) ?? [mission];
  const missionHead = sentences[sentences.length - 1];
  const missionRest = sentences.slice(0, -1).join(" ");
  const principles = studio?.principles ?? [];
  const metrics = (studio?.metrics ?? []).filter((m) => m.label || m.value);

  return (
    <>
      <JsonLd
        data={webPageJsonLd({
          title: t("meta.title"),
          description: t("meta.description"),
          path: localePath("/about", locale as PageLang),
          lang: locale as PageLang,
        })}
      />

      <section className="site-wrap about-hero" data-hero data-hero-wait>
        <h1 className="sr-only">{t("h1")}</h1>
        <AsciiBanner word="ABOUT" tone="shimmer" assemble className="about-banner" />
        <div className="about-hero__text">
          <h2 className="about-hero__title hero-text-in"><Scramble text={t("title")} duration={700} delay={2200} random immediate /></h2>
          <div className="about-hero__foot hero-text-in">
            <p className="about-lead"><Scramble text={t("lead")} duration={700} delay={2200} random immediate /></p>
          </div>
        </div>
      </section>

      <section className="site-wrap about-mission">
        <p className="about-idx">01 / {t("missionLabel")}</p>
        <div lang={studio?.mission ? "en" : undefined}>
        <h2 className="about-mission__title">{missionHead}</h2>
        {missionRest && <p className="about-mission__text">{missionRest}</p>}
        {principles.length > 0 ? (
          <ol className="about-principles">
            {principles.map((p, i) => (
              <li key={p.title + i}>
                <span className="about-n" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3>{p.title}</h3>
                  <p>{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : null}
        </div>
      </section>

      {metrics.length > 0 ? (
        <section className="about-block about-numbers">
          <div className="about-marquee" lang="en">
            <ul className="about-marquee__track">
              {[0, 1].map((g) => (
                <li key={g} className="about-marquee__group" aria-hidden={g === 1 ? true : undefined}>
                  <ul>
                    {[0, 1].flatMap((r) =>
                      metrics.map((m) => (
                        <li key={`${r}-${m.label}-${m.value}`} className="about-marquee__item">
                          <span className="about-marquee__v">{m.value}</span>
                          <span className="about-marquee__l">{m.label}</span>
                        </li>
                      )),
                    )}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <section className="site-wrap about-team">
        <p className="about-idx">02 / {t("membersLabel")}</p>
        {members.length > 0 ? (
          <TeamRoster members={members} initialOpen={initialOpen} />
        ) : (
          <div className="about-empty glass">
            <AsciiBlock
              art={["   o    o    o", "  /|\\  /|\\  /|\\", "  / \\  / \\  / \\", "~~~~~~~~~~~~~~~~~~"].join("\n")}
              tone="muted"
            />
            <p>{t("empty")}</p>
          </div>
        )}
      </section>
    </>
  );
}
