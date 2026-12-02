"use client";

/*
  HeroField: the home hero's live ASCII background, reused behind other heroes
  and the footer. It is the same GPU field as the home page with the Kagu mark
  already shattered (k = 1): drifting symbol contours, flicker, glyph rain, and
  the cursor lens / click rings. Fills its positioned parent (see .hero-rain in
  ascii.css); siblings after it are lifted above it by CSS.
*/
import { useRef } from "react";
import { GlAsciiField } from "./gl/GlAsciiField";
import { logoProgram } from "./logoProgram";

const fontSize = (w: number) => (w < 760 ? 8 : w < 1500 ? 9 : 10); // never grown to fit a cell budget, so every HeroField has the same symbol size

export function HeroField({ className = "" }: { className?: string }) {
  const control = useRef<Record<string, number>>({ k: 1 });
  return (
    <div className={`hero-rain ${className}`.trim()} aria-hidden="true">
      <GlAsciiField
        kind="hero"
        fallback={logoProgram}
        control={control}
        interactive
        fontSize={fontSize}
        maxCells={120000}
        fps={30}
        fontWeight={400}
        lineHeight={1.15}
      />
    </div>
  );
}
