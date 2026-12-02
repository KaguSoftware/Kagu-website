import { Public_Sans, Space_Mono } from "next/font/google";

/* Base fonts shared by both root layouts (public site and admin). */
const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  weight: ["400", "700"],
});

const publicSans = Public_Sans({
  variable: "--font-body",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const rootFontVars = `${spaceMono.variable} ${publicSans.variable}`;
