/*
  SiteFooter — rendered once by the (site) layout. Server component.
  The turning ray-traced ASCII Kagu mark (left) next to the word KAGU as the same ray-traced slab (right), link columns with mono labels, the kagu bird as a
  signature, then the legal strip (iyzico-required). Styles: src/styles/site.css.
*/

import { getTranslations } from "next-intl/server";
import { NavLink } from "@/components/site/NavLink";
import { KaguMark } from "@/components/KaguMark";
import { AsciiLogo } from "@/components/ascii/AsciiLogo";
import { FooterLegalStrip } from "./FooterLegalStrip";
import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import { FALLBACK_EMAIL, contactHref } from "./navItems";

export type FooterStudio = { email?: string | null };

/* The guide pages are single-language (English or Turkish only) and live at
   root URLs, so their links are `plain` (no locale prefix) on every locale.
   `key` is the label under footer.guides in the messages. */
const guidesEn = [
  { href: "/custom-website-pricing", key: "websitePricing" },
  { href: "/full-stack-platform-cost", key: "platformCost" },
  { href: "/multilingual-support-pricing", key: "multilingual" },
  { href: "/admin-systems", key: "adminSystems" },
  { href: "/digital-tools-for-boutique-operators", key: "boutiqueTools" },
] as const;
const guidesTr = [
  { href: "/custom-website-fiyati", key: "websitePricing" },
  { href: "/full-stack-platform-maliyeti", key: "platformCost" },
  { href: "/multilingual-support-fiyat", key: "multilingual" },
  { href: "/admin-sistemleri", key: "adminSystems" },
  { href: "/butik-operatoler-dijital-arac", key: "boutiqueTools" },
] as const;

export async function SiteFooter({ studio }: { studio?: FooterStudio }) {
  const t = await getTranslations("footer");
  const nav = await getTranslations("nav");
  const email = studio?.email?.trim() || FALLBACK_EMAIL;
  return (
    <footer className="site-footer">
      <div className="site-wrap">
        {/* the turning mark on the left, the word KAGU (same ray-traced slab) on the right */}
        <div className="site-footer__lockup" aria-hidden="true">
          <AsciiLogo follow={false} sway={0} className="site-footer__logo" />
          <AsciiLogo word follow={false} sway={0} className="site-footer__wordlogo" />
        </div>

        <div className="site-footer__cols">
          <div className="site-footer__brand">
            <NavLink href="/" className="site-brand site-brand--sm" aria-label={nav("homeAria")}>
              <KaguMark variant="outline" height={14} />
              <span dir="ltr">kagu</span>
            </NavLink>
            <p>{t("tagline")}</p>
            <LocaleSwitcher variant="inline" className="site-footer__lang" />
          </div>

          <nav className="site-footer__col" aria-label={t("navAria")}>
            <h3>{t("navigate")}</h3>
            <NavLink href="/work">{nav("work")}</NavLink>
            <NavLink href="/marketing">{nav("marketing")}</NavLink>
            <NavLink href="/about">{nav("about")}</NavLink>
            <NavLink href={contactHref}>{nav("contact")}</NavLink>
          </nav>

          {/* SEO topic pages: quiet sitewide links so they keep inbound links */}
          <nav className="site-footer__col" aria-label={t("guidesEn")}>
            <h3>{t("guidesEn")}</h3>
            {guidesEn.map((g) => (
              <NavLink key={g.href} href={g.href} plain hrefLang="en">
                {t(`guides.${g.key}`)}
              </NavLink>
            ))}
          </nav>
          <nav className="site-footer__col" aria-label={t("guidesTr")}>
            <h3>{t("guidesTr")}</h3>
            {guidesTr.map((g) => (
              <NavLink key={g.href} href={g.href} plain hrefLang="tr">
                {t(`guides.${g.key}`)}
              </NavLink>
            ))}
          </nav>

          <div className="site-footer__col">
            <h3>{t("sayHello")}</h3>
            <a href={`mailto:${email}`} dir="ltr">{email}</a>
            <span>{nav("city")}</span>
          </div>
        </div>
      </div>
      <FooterLegalStrip />
    </footer>
  );
}
