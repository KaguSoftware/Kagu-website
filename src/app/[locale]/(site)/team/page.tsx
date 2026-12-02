import { permanentRedirect } from "@/i18n/navigation";
import { asLocale } from "@/i18n/routing";

/*
  /team merged into /about (team section now leads that page). This route is
  kept only as a permanent redirect so existing per-person QR cards — which
  point at /team?member=<slug> — keep resolving to the right card on /about.
*/
export default async function TeamRedirect({ params, searchParams }: PageProps<"/[locale]/team">) {
  const { locale } = await params;
  const { member } = await searchParams;
  permanentRedirect({
    href: typeof member === "string" ? `/about?member=${encodeURIComponent(member)}` : "/about",
    locale: asLocale(locale),
  });
}
