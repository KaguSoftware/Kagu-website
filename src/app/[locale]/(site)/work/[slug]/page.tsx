import { NavLink } from "@/components/site/NavLink";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getCases } from "@/lib/content";
import { oneLiner } from "@/lib/productGroups";
import { localizedMetadata, clampText, type PageLang } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { asLocale } from "@/i18n/routing";
import { getOneLiners } from "@/i18n/oneLiners";
import { AsciiBlock } from "@/components/ascii/AsciiBlock";
import { rule } from "@/components/ascii/asciiArt";
import "@/components/site/work/work.css";

type CaseProps = PageProps<"/[locale]/work/[slug]">;

// Static + hourly ISR; admin edits bust this instantly via revalidatePublic().
export const revalidate = 3600;

export async function generateStaticParams() {
  const cases = await getCases();
  return cases.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: CaseProps) {
  const { locale, slug } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: "case" });
  const cases = await getCases();
  const c = cases.find((x) => x.slug === slug);
  if (!c) return { title: t("notFoundTitle") };
  // The OG image comes from ./opengraph-image.tsx (per-segment).
  // The description is the project's (English) lede from the CMS.
  return localizedMetadata({
    title: t("metaTitle", { client: c.client }),
    description: clampText(c.lede),
    path: `/work/${c.slug}`,
    locale: locale as PageLang,
  });
}

const DIVIDER = rule(260, "-=-.");

export default async function CasePage({ params }: CaseProps) {
  const { locale, slug } = await params;
  setRequestLocale(asLocale(locale));
  const t = await getTranslations("case");
  const known = await getOneLiners();
  const cases = await getCases();
  const idx = cases.findIndex((c) => c.slug === slug);
  if (idx < 0) notFound();
  const c = cases[idx];
  const next = cases[(idx + 1) % cases.length];
  const prev = cases[(idx - 1 + cases.length) % cases.length];
  const hasBoth = cases.length > 1;

  const features = (c.features ?? []).filter((f) => f.image);
  const coverSrc = c.thumbnail ?? features[0]?.image;
  const coverAlt = c.thumbnailAlt ?? t("previewAlt", { client: c.client });
  const index = `${String(idx + 1).padStart(2, "0")} / ${String(cases.length).padStart(2, "0")}`;
  const spec = [
    [t("spec.client"), c.client],
    [t("spec.sector"), c.sector],
    [t("spec.year"), c.year],
    [t("spec.role"), c.role],
    [t("spec.stack"), c.stack?.join(", ")],
  ].filter(([, v]) => v);
  const paras = [c.lede, ...(c.body ?? [])].filter(Boolean);

  return (
    <article className="site-wrap">
      <NavLink href="/work" className="case-back">
        <span className="dir-arrow" aria-hidden="true">&larr;</span> {t("back")}
      </NavLink>

      <header className="case-head">
        <p className="case-idx">
          {t("case")} <bdi dir="ltr">{index}</bdi>
        </p>
        <h1 lang="en">{c.client}</h1>
        <p className="case-line">{oneLiner(c, known(c.slug))}</p>
        {c.url && (
          <a href={c.url} target="_blank" rel="noopener noreferrer" className="case-visit">
            {t("visit")} <span aria-hidden="true">&#8599;</span>
          </a>
        )}
      </header>

      {coverSrc && (
        <div className={`case-cover${c.device === "mobile" ? " case-cover--phone" : ""}`}>
          <Image src={coverSrc} alt={coverAlt} fill sizes="(max-width: 1160px) 100vw, 1120px" className="case-cover__ascii" style={{ objectFit: c.device === "mobile" ? "contain" : "cover" }} priority />
        </div>
      )}

      <div className="case-div">
        <AsciiBlock art={DIVIDER} tone="line" />
      </div>

      <div className="case-body">
        {/* project copy comes from the CMS and is English for now */}
        <div className="case-text" lang="en" dir="ltr">
          {paras.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {spec.length > 0 && (
          <dl className="case-spec glass">
            {spec.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd lang="en">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {features.length > 0 && (
        <ul className="case-grid">
          {features.map((f, i) => (
            <li key={f.image} className="case-fig">
              <div className={`case-shot${(f.device ?? c.device) === "mobile" ? " case-shot--phone" : ""}`}>
                <Image src={f.image} alt={f.alt ?? f.title} fill sizes="(max-width: 640px) 100vw, 560px" className="case-shot__ascii" style={{ objectFit: (f.device ?? c.device) === "mobile" ? "contain" : "cover" }} />
              </div>
              <span className="case-cap" lang="en">
                <small>{String(i + 1).padStart(2, "0")}</small>
                {f.title}
              </span>
            </li>
          ))}
        </ul>
      )}

      <nav className={`case-nav${hasBoth ? "" : " case-nav--one"}`} aria-label={t("moreAria")}>
        {hasBoth && (
          <NavLink href={`/work/${prev.slug}`} className="glass">
            <small>
              <span className="dir-arrow" aria-hidden="true">&larr;</span> {t("previous")}
            </small>
            <span>{prev.client}</span>
          </NavLink>
        )}
        <NavLink href={`/work/${next.slug}`} className="glass">
          <small>
            {t("next")} <span className="dir-arrow" aria-hidden="true">&rarr;</span>
          </small>
          <span>{next.client}</span>
        </NavLink>
      </nav>
    </article>
  );
}
