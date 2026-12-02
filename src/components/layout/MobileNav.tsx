"use client";

import { forwardRef, useEffect, useId, useRef, type CSSProperties, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { NavLink } from "@/components/site/NavLink";
import { AsciiBanner, AsciiBlock } from "@/components/ascii/AsciiBlock";
import { rule } from "@/components/ascii/asciiArt";
import { usePathname } from "@/i18n/navigation";
import { menuItems, FALLBACK_EMAIL } from "./navItems";
import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";

/*
  Full-screen black menu sheet + the 2-line button that morphs to an X.
  Scroll lock = html{overflow:hidden}; `scrollbar-gutter: stable` (site.css)
  keeps the layout from shifting. Escape closes, Tab is trapped between the
  button and the sheet links, focus returns to the button on Escape.
  Styles: src/styles/mobile-nav.css.
*/

export const MENU_ID = "site-menu";

export const MenuButton = forwardRef<
  HTMLButtonElement,
  { open: boolean; onToggle: () => void }
>(function MenuButton({ open, onToggle }, ref) {
  const t = useTranslations("nav");
  return (
    <button
      ref={ref}
      type="button"
      className="site-menu-btn"
      aria-label={open ? t("closeMenu") : t("openMenu")}
      aria-expanded={open}
      aria-controls={MENU_ID}
      onClick={onToggle}
    >
      <i />
      <i />
    </button>
  );
});

export function MobileNav({
  open,
  onClose,
  triggerRef,
}: {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const sheetRef = useRef<HTMLDivElement>(null);
  const labelId = useId();
  const email = FALLBACK_EMAIL;

  // Scroll lock (no layout shift thanks to scrollbar-gutter: stable).
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);

  // Escape + focus trap + initial focus.
  useEffect(() => {
    if (!open) return;
    const sheet = sheetRef.current;
    const trigger = triggerRef.current;
    sheet?.querySelector<HTMLElement>("a[href]")?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        trigger?.focus();
        return;
      }
      if (e.key !== "Tab" || !sheet) return;
      const items = [
        ...(trigger ? [trigger] : []),
        ...Array.from(sheet.querySelectorAll<HTMLElement>("a[href]")),
      ];
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && idx <= 0) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && (idx === items.length - 1 || idx === -1)) {
        e.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, triggerRef]);

  // If the viewport grows past the mobile breakpoint, drop the menu.
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia("(min-width: 761px)");
    const onChange = () => {
      if (mq.matches) onClose();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [open, onClose]);

  return (
    <div
      id={MENU_ID}
      ref={sheetRef}
      className={`site-sheet${open ? " is-open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelId}
      inert={!open}
    >
      <span id={labelId} className="site-sr">
        {t("siteMenu")}
      </span>
      <nav aria-label={t("menuAria")} className="site-sheet__nav">
        {menuItems.map((item, i) => {
          const active = !item.href.includes("#") && pathname === item.href;
          return (
            <NavLink
              key={item.href}
              href={item.href}
              onClick={onClose}
              aria-current={active ? "page" : undefined}
              style={{ "--i": i } as CSSProperties}
            >
              <span className="site-sheet__idx" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="site-sheet__word">{t(item.key)}</span>
            </NavLink>
          );
        })}
      </nav>
      <div className="site-sheet__art">
        <AsciiBlock art={rule(120, "- ")} tone="line" size="9px" />
        <AsciiBanner word="KAGU" tone="shimmer" animate={false} className="site-sheet__banner" />
      </div>
      <LocaleSwitcher variant="inline" className="site-sheet__lang" />
      <div className="site-sheet__foot">
        <a href={`mailto:${email}`} dir="ltr">{email}</a>
        <span>{t("city")}</span>
      </div>
    </div>
  );
}
