import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { getOneLiners } from "@/i18n/oneLiners";
import { NavLink } from "@/components/site/NavLink";
import { AsciiBlock } from "@/components/ascii/AsciiBlock";
import { frame, rule } from "@/components/ascii/asciiArt";
import type { Case } from "@/lib/content";
import "./home.css";
import "@/components/site/mock.css";

/* Hand-written one-liners per project slug live in messages (home.work.oneLiners);
   other projects fall back to the first words of their (English) lede. */
function fallbackOneLiner(c: Case): string {
  const first = (c.lede ?? "").split(/(?<=[.!?])\s/)[0] ?? "";
  const words = first
    .replace(/[.!?]+$/, "")
    .split(/\s+/)
    .filter(Boolean);
  return words.length
    ? words.slice(0, 6).join(" ") + (words.length > 6 ? "…" : ".")
    : "";
}

function sector(c: Case): string {
  return (c.sector ?? "").split("·")[0].trim();
}

/* empty state: a wireframe of a project page, waiting for content (plain ASCII only) */
const EMPTY_ART = frame(
  [
    "kagu / next project",
    rule(44, "-"),
    "  .----------------.   ########## ####",
    "  |  .-------.     |   ######## ######",
    "  |  | ::::: |  o  |   ::::::::::: ::",
    "  |  | ::::: |     |   ::::::::: ::::",
    "  |  '-------'     |",
    "  |   ~~~  ~~~  ~  |   [ ........... ]",
    "  '----------------'",
    rule(44, ". "),
  ],
  { title: "preview", style: "round" },
);

export async function HomeWork({ cases }: { cases: readonly Case[] }) {
  const t = await getTranslations("home.work");
  const known = await getOneLiners();
  const oneLiner = (c: Case) => known(c.slug) ?? fallbackOneLiner(c);
  return (
    <section className="hsec site-wrap" aria-labelledby="home-work">
      <header className="hwork__head">
        <p className="hlabel">
          <span>01</span> {t("label")}
        </p>
        <h2 id="home-work">{t("title")}</h2>
      </header>

      {cases.length === 0 ? (
        <div className="hwork__empty">
          <AsciiBlock art={EMPTY_ART} tone="muted" size="clamp(8px, 1.5vw, 13px)" />
          <p>{t("empty")}</p>
        </div>
      ) : (
        <div className="rows">
          {cases.map((c, i) => (
            <NavLink key={c.slug} className="row" href={`/work/${c.slug}`}>
              <span className="row__num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="row__name" lang="en">{c.client}</span>
              <span className="row__meta">
                <small>{sector(c)}</small>
                <span>{oneLiner(c)}</span>
              </span>
              <span className="row__thumb">
                <span className={`mock mock--${c.device === "mobile" ? "phone" : "monitor"}`} aria-hidden="true">
                  <span className="mock__screen">
                    {c.thumbnail && (
                      <Image
                        src={c.thumbnail}
                        alt=""
                        width={0}
                        height={0}
                        sizes="(max-width: 760px) 40vw, 320px"
                        className="mock__img"
                        style={{ width: "auto", height: "auto" }}
                      />
                    )}
                  </span>
                </span>
              </span>
              <span className="row__arr" aria-hidden="true">
                &rarr;
              </span>
            </NavLink>
          ))}
        </div>
      )}
    </section>
  );
}
