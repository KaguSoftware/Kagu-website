/* Single source of truth for primary navigation — shared by the desktop
   header, the mobile full-screen menu and the footer. `key` is the message
   key under "nav" (messages/<locale>.json); hrefs are locale-free and get
   prefixed by the locale-aware NavLink. */
export const navItems = [
  { href: "/work", key: "work" },
  { href: "/marketing", key: "marketing" },
  { href: "/about", key: "about" },
] as const;

/** The pill CTA in the header (desktop) and the "Contact" row in the menu. */
export const contactHref = "/contact";

/** Rows in the full-screen mobile menu. */
export const menuItems = [
  { href: "/", key: "home" },
  { href: "/work", key: "work" },
  { href: "/marketing", key: "marketing" },
  { href: "/about", key: "about" },
  { href: contactHref, key: "contact" },
] as const;

export const FALLBACK_EMAIL = "contact@kagusoftware.com";
