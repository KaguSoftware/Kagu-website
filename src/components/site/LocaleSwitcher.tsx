"use client";

/*
  Language switcher. Plain links (crawlable, work without JS) to the current
  page in each language. next-intl stores the choice in the NEXT_LOCALE cookie.
  On a single-language page (SEO guides, legal) the other languages go to their
  home page instead, since those pages have no translation.

  variant="menu": compact button + popover (desktop header).
  variant="inline": a row of links (mobile menu, footer).
  Styles: src/styles/site-header.css.
*/
import { useEffect, useId, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, LOCALE_NAMES, SINGLE_LANGUAGE_PATHS, dirFor, type Locale } from "@/i18n/routing";

function targetPath(pathname: string): string {
  return (SINGLE_LANGUAGE_PATHS as readonly string[]).includes(pathname) ? "/" : pathname;
}

function Options({ current, onPick }: { current: Locale; onPick?: () => void }) {
  const pathname = targetPath(usePathname() ?? "/");
  return (
    <>
      {routing.locales.map((l) => (
        <Link
          key={l}
          href={pathname}
          locale={l}
          lang={l}
          dir={dirFor(l)}
          hrefLang={l}
          aria-current={l === current ? "true" : undefined}
          className="site-lang__opt"
          onClick={onPick}
          scroll={false}
        >
          {LOCALE_NAMES[l]}
        </Link>
      ))}
    </>
  );
}

export function LocaleSwitcher({ variant = "menu", className = "" }: { variant?: "menu" | "inline"; className?: string }) {
  const t = useTranslations("langSwitcher");
  const locale = useLocale() as Locale;
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (variant === "inline") {
    return (
      <nav className={`site-lang site-lang--inline ${className}`.trim()} aria-label={t("label")}>
        <Options current={locale} />
      </nav>
    );
  }

  return (
    <div ref={rootRef} className={`site-lang ${open ? "is-open " : ""}${className}`.trim()}>
      <button
        type="button"
        className="site-lang__btn"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={t("current", { language: LOCALE_NAMES[locale] })}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <circle cx="8" cy="8" r="6.5" />
          <path d="M1.5 8h13M8 1.5c2 2 2 11 0 13M8 1.5c-2 2-2 11 0 13" />
        </svg>
        <span>{locale.toUpperCase()}</span>
      </button>
      <nav id={listId} className="site-lang__pop glass glass--blur" aria-label={t("label")} hidden={!open}>
        <Options current={locale} onPick={() => setOpen(false)} />
      </nav>
    </div>
  );
}
