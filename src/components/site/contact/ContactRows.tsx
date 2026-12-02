import { getTranslations } from "next-intl/server";

function Arrow() {
  return (
    <svg className="cx-row__arrow dir-arrow" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export async function ContactRows({
  email,
  whatsapp,
  phone,
}: {
  email: string;
  whatsapp: string | null;
  phone: string;
}) {
  const t = await getTranslations("contact.rows");
  const tel = `tel:${phone.replace(/[^\d+]/g, "")}`;

  return (
    <ul className="cx-rows">
      <li className="cx-rowwrap">
        <a className="cx-row" href={`mailto:${email}`}>
          <span className="cx-row__label">{t("email")}</span>
          <span className="cx-row__value" dir="ltr">{email}</span>
          <Arrow />
        </a>
      </li>
      {whatsapp ? (
        <li className="cx-rowwrap">
          <a className="cx-row" href={whatsapp} target="_blank" rel="noopener noreferrer">
            <span className="cx-row__label">{t("whatsapp")}</span>
            <span className="cx-row__value">{t("messageUs")}</span>
            <Arrow />
          </a>
        </li>
      ) : null}
      <li className="cx-rowwrap">
        <a className="cx-row" href={tel}>
          <span className="cx-row__label">{t("phone")}</span>
          <span className="cx-row__value" dir="ltr">{phone}</span>
          <Arrow />
        </a>
      </li>
    </ul>
  );
}
