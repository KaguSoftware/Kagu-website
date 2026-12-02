"use client";

/*
  Drop-in for next/link on the public site. Tags the navigation so the page
  transition knows which one to play: a move to a different top-level section
  (Home, Work, Marketing, About, Contact...) is "nav-major"; anything inside the
  current section (Work to a case study and back) is "nav-minor".
  Links are locale-aware: href="/work" points at /tr/work on the Turkish site,
  and usePathname() returns the path without the locale prefix. Browser
  back/forward and untagged navigations fall back to the minor one.
  The animations live in src/styles/view-transitions.css.
*/
import NextLink from "next/link";
import { Link, usePathname } from "@/i18n/navigation";
import type { ComponentProps } from "react";

const section = (path: string) => path.split(/[?#]/)[0].split("/").filter(Boolean)[0] ?? "";

type NavLinkProps = ComponentProps<typeof Link> & {
  /** Link to a single-language page at its root URL, without a locale prefix
   *  (and without touching the visitor's saved language). */
  plain?: boolean;
};

export function NavLink({ href, plain, ...rest }: NavLinkProps) {
  const pathname = usePathname() ?? "/";
  const target = typeof href === "string" ? href : (href.pathname ?? pathname);
  const major = target.startsWith("/") && section(target) !== section(pathname);
  const transitionTypes = [major ? "nav-major" : "nav-minor"];
  if (plain) {
    const { locale: _locale, ...linkProps } = rest;
    void _locale;
    return <NextLink href={href} transitionTypes={transitionTypes} {...linkProps} />;
  }
  return <Link href={href} transitionTypes={transitionTypes} {...rest} />;
}
