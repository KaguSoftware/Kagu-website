import { getTranslations } from "next-intl/server";
import { NavLink } from "@/components/site/NavLink";
import { AsciiLogo } from "@/components/ascii/AsciiLogo";
import "./home.css";

/* A glass card with the small turning ASCII Kagu mark above the invitation. */
export async function HomeClosing({ email }: { email: string }) {
  const t = await getTranslations("home.closing");
  return (
    <section className="hsec hsec--tight site-wrap" aria-labelledby="home-idea">
      <div className="cta">
        <div className="cta__card glass">
          <div className="cta__logo" aria-hidden="true">
            <AsciiLogo />
          </div>
          <p className="hlabel">{t("label")}</p>
          <h2 id="home-idea">{t("title")}</h2>
          <a className="mail" href={`mailto:${email}`} dir="ltr">
            {email}
          </a>
          <NavLink className="site-btn" href="/contact">
            {t("cta")}
          </NavLink>
        </div>
      </div>
    </section>
  );
}
