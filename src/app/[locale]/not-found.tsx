import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import "@/styles/site.css";
import "./not-found.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooterServer } from "@/components/layout/SiteFooterServer";
import { AsciiBanner } from "@/components/ascii/AsciiBlock";
import { AsciiLogo } from "@/components/ascii/AsciiLogo";
import { siteFontVars } from "@/lib/siteFonts";

export async function generateMetadata() {
  const t = await getTranslations("notFound");
  return { title: t("metaTitle") };
}

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className={`site ${siteFontVars}`}>
      <SiteHeader />
      <main id="main" className="nf">
        <div className="nf__body">
          <div className="nf__logo" aria-hidden="true">
            <AsciiLogo shatter={0.6} still />
          </div>
          <AsciiBanner word="404" tone="shimmer" size="clamp(96px, 16vw, 190px)" className="nf__banner" />
          <h1 className="nf__h1">{t("title")}</h1>
          <p className="nf__p">{t("body")}</p>
          <Link href="/" className="site-btn">
            {t("cta")}
          </Link>
        </div>
      </main>
      <SiteFooterServer />
    </div>
  );
}
