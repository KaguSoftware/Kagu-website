import { getTranslations } from "next-intl/server";

/** Hand-written per-project one-liners for the current locale ("oneLiners" in messages). */
export async function getOneLiners(): Promise<(slug: string) => string | undefined> {
  const t = await getTranslations();
  const raw = t.raw("oneLiners" as never) as Record<string, string>;
  return (slug) => raw[slug];
}
