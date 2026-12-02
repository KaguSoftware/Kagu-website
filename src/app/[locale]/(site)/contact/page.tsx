import type { CSSProperties } from "react";
import { getStudio } from "@/lib/content";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { asLocale } from "@/i18n/routing";
import { localizedMetadata, localePath, webPageJsonLd, type PageLang } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { whatsappHref } from "@/lib/marketing.config";
import { seller } from "@/lib/legal";
import { ContactForm } from "@/components/forms/ContactForm";
import { ContactRows } from "@/components/site/contact/ContactRows";
import { IstanbulTime } from "@/components/site/contact/IstanbulTime";
import { ContactBackdrop } from "@/components/site/contact/ContactBackdrop";
import "@/components/site/contact/contact.css";

type ContactPageProps = PageProps<"/[locale]/contact">;

export async function generateMetadata({ params }: ContactPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: asLocale(locale), namespace: "contact.meta" });
  return localizedMetadata({
    title: t("title"),
    description: t("description"),
    path: "/contact",
    locale: locale as PageLang,
  });
}

/* The headline animates word by word; a typographic apostrophe gets the "pop". */
function HeadlineWord({ w }: { w: string }) {
  const at = w.indexOf("’");
  if (at < 0) return <>{w}</>;
  return (
    <>
      {w.slice(0, at)}
      <span className="cx-pop">’</span>
      {w.slice(at + 1)}
    </>
  );
}

export default async function ContactPage({ params, searchParams }: ContactPageProps) {
  const { locale } = await params;
  setRequestLocale(asLocale(locale));
  const t = await getTranslations("contact");
  const words = t("title").split(" ");
  const [sp, studio] = await Promise.all([searchParams, getStudio()]);
  const topic = typeof sp.topic === "string" ? sp.topic : undefined;
  const email = studio.email || "contact@kagusoftware.com";
  const whatsapp = whatsappHref(t("whatsappMessage"));

  return (
    <>
      <JsonLd
        data={webPageJsonLd({
          title: t("meta.title"),
          description: t("meta.description"),
          path: localePath("/contact", locale as PageLang),
          lang: locale as PageLang,
        })}
      />
      <ContactBackdrop />
      <div className="cx">
        <div className="site-wrap cx-grid">
          <div className="cx-left">
            <h1 className="cx-h1">
              {words.map((w, i) => (
                <span key={`${w}-${i}`}>
                  <span className="cx-w">
                    <span style={{ "--i": i } as CSSProperties}>
                      <HeadlineWord w={w} />
                    </span>
                  </span>{" "}
                </span>
              ))}
            </h1>
            <p className="cx-sub cx-fade">{t("sub")}</p>
            <div className="cx-fade">
              <ContactRows email={email} whatsapp={whatsapp} phone={seller.phone} />
              <IstanbulTime />
            </div>
          </div>
          <section id="contact" className="cx-right cx-fade cx-fade--2">
            <ContactForm email={email} whatsapp={whatsapp} topic={topic} />
          </section>
        </div>
      </div>
    </>
  );
}
