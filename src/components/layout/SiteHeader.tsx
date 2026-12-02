"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { NavLink } from "@/components/site/NavLink";
import { usePathname } from "@/i18n/navigation";
import { KaguMark } from "@/components/KaguMark";
import { MenuButton, MobileNav } from "./MobileNav";
import { LocaleSwitcher } from "@/components/site/LocaleSwitcher";
import { navItems, contactHref } from "./navItems";

/*
  SiteHeader — sticky floating glass bar (small blurred surface). Desktop:
  links + white pill CTA. <=760px: 2-line menu button that
  opens the full-screen sheet (MobileNav). The sheet is a SIBLING of <header>
  because backdrop-filter would otherwise become the containing block of its
  position:fixed box. Styles: src/styles/site-header.css.
*/
export function SiteHeader() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close on any route change (covers back/forward as well as link taps).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((o) => !o), []);

  return (
    <>
      <header
        className={`site-header${scrolled ? " is-scrolled" : ""}${open ? " is-open" : ""}`}
      >
        <div className="site-wrap">
         <div className="site-header__shell glass glass--blur">
          <NavLink href="/" className="site-brand" aria-label={t("homeAria")} onClick={close}>
            <KaguMark variant="outline" height={16} />
            <span dir="ltr">kagu</span>
          </NavLink>

          <nav className="site-header__links" aria-label={t("mainAria")}>
            {navItems.map((item) => {
              const active =
                pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <NavLink
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                >
                  {t(item.key)}
                </NavLink>
              );
            })}
            <LocaleSwitcher />
            <NavLink href={contactHref} className="site-btn">
              {t("contact")}
            </NavLink>
          </nav>

          <MenuButton ref={buttonRef} open={open} onToggle={toggle} />
         </div>
        </div>
      </header>
      <MobileNav open={open} onClose={close} triggerRef={buttonRef} />
    </>
  );
}
