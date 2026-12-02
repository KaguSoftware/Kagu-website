/*
  Footer legal band: policy links + accepted-payment marks + SSL note.
  REQUIRED on every page for the iyzico merchant approval (Turkish
  distance-sales rules) — keep every link label (from @/lib/legal) and both
  payment marks. Colour and styling are free: the marks are white artwork,
  dimmed with opacity on the black footer. Plain server component.
*/

import { NavLink } from "@/components/site/NavLink";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { legalLinks } from "@/lib/legal";

export async function FooterLegalStrip() {
  const t = await getTranslations("legalStrip");
  return (
    <div className="site-legal">
      <div className="site-wrap site-legal__inner">
        <nav aria-label={t("aria")} className="site-legal__links">
          {legalLinks.map((l) => (
            // the legal pages are Turkish-only at root URLs; /about is localized
            <NavLink key={l.href} href={l.href} plain={l.href !== "/about"}>
              {t(`links.${l.key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="site-legal__pay">
          <div className="site-legal__marks">
            <Image
              src="/logo_band_white@2x.png"
              alt="Pay with iyzico · MasterCard · Visa · American Express · Troy"
              width={912}
              height={64}
              className="site-legal__band"
            />
            <Image
              src="/pay_with_iyzico_horizontal_white.png"
              alt="Pay with iyzico"
              width={1050}
              height={145}
              className="site-legal__iyzico"
            />
          </div>
          <span className="site-legal__ssl">{t("ssl")}</span>
        </div>
        <span className="site-legal__copy">{t("copy", { year: String(new Date().getFullYear()) })}</span>
      </div>
    </div>
  );
}
