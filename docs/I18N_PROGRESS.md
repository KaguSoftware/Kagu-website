# i18n (en / tr / fa / ar) — status

Library: next-intl v4. English at the root (`/work`), others prefixed (`/tr/work`, `/fa/work`, `/ar/work`).

## Done
- Routing: `src/app/[locale]/` is the public site's root layout (`<html lang dir>`); `src/app/admin/layout.tsx` is the admin root layout (English, LTR). `src/proxy.ts` runs next-intl for public paths and the Supabase guard for `/admin`.
- Config: `src/i18n/routing.ts` (locales, `dirFor`, language names, single-language paths), `navigation.ts` (locale-aware Link/redirect), `request.ts`.
- Messages: `messages/{en,tr,fa,ar}.json`. `en.json` is the source of truth; keys are type-checked (`src/global.d.ts`). tr/fa/ar are machine drafts — review them.
- Single-language pages (SEO guides + Turkish legal) live in `src/app/[locale]/(site)/(single)/`, root URLs only; they 404 under /tr, /fa, /ar. Links to them use `<NavLink plain>`.
- RTL: logical CSS properties, `--dir` for horizontal motion, `.dir-arrow` flips arrows, ASCII art forced LTR, Vazirmatn font for fa/ar (`src/styles/site.css` bottom). Scramble/Typewriter skip per-letter animation for Arabic script.
- Language switcher: `src/components/site/LocaleSwitcher.tsx` (header, mobile menu, footer).
- SEO: `localizedMetadata()` in `src/lib/seo.ts` (canonical + hreflang ×4 + x-default), sitemap lists every locale.

## Not done / next steps
- Supabase content (projects, team bios, mission, principles, metrics) is English on every locale; it's marked `lang="en"`. Translating it needs per-locale columns + admin CMS inputs.
- Single-language SEO guide pages and legal pages are not translated (by design for now).
- Translation review by native speakers.
