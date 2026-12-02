import { locale as rootLocale } from "next/root-params";
import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

/*
  The locale comes from the [locale] root segment (next/root-params) first.
  That keeps pages static even where setRequestLocale() hasn't run yet — e.g.
  the not-found page rendered for an unknown /work/<slug>, which otherwise
  falls back to reading request headers and turns a static page dynamic.
  Note: read `params.requestLocale` lazily. It's a getter that reads headers
  as soon as it's touched, so destructuring it in the signature would undo this.
*/
export default getRequestConfig(async (params) => {
  const fromRoute = await rootLocale();
  const requested = fromRoute ?? (await params.requestLocale);
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
