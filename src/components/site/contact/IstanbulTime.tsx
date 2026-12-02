"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

function now(locale: string) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : locale, {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

/** "Istanbul · 14:32" — client-only time with a fixed-width placeholder. */
export function IstanbulTime() {
  const locale = useLocale();
  const tr = useTranslations("contact");
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setT(now(locale));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [locale]);
  return (
    <p className="cx-time">
      <span className="cx-time__dot" aria-hidden="true" />
      {tr("city")} ·{" "}
      <span className="cx-time__t" suppressHydrationWarning>
        {t ?? "--:--"}
      </span>
    </p>
  );
}
