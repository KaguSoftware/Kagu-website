"use client";

/*
  The Kagu mark as a small solid-white ASCII sculpture (the hero's renderer,
  without the background field), fitted to its box. It turns slowly and
  looks toward the cursor anywhere on the page. Animates only while visible
  (AsciiField pauses off-screen / hidden tab), capped fps, still frame under
  reduced motion.

    <AsciiLogo className="footer-logo" />                 // turning
    <AsciiLogo shatter={0.6} still className="nf-logo" />  // frozen mid-shatter (404)

  The wrapper needs a size from outside (aspect-ratio / height). Decorative.
*/
import { useEffect, useRef } from "react";
import { GlAsciiField } from "./gl/GlAsciiField";
import { createLogoProgram } from "./logoProgram";
import "./ascii.css";

const fitProgram = () => createLogoProgram({ field: false, place: "fit" });

export function AsciiLogo({
  shatter = 0,
  still = false,
  fps = 30,
  word = false,
  follow = true,
  sway = 1,
  className = "",
}: {
  /** 0..1, how far the mark has burst into dust (fixed) */
  shatter?: number;
  still?: boolean;
  fps?: number;
  /** render the word KAGU as the slab instead of the mark */
  word?: boolean;
  /** look toward the cursor; false = it just turns on its own */
  follow?: boolean;
  /** how far it turns on its own, 1 = full (hero), 0 = hardly at all */
  sway?: number;
  className?: string;
}) {
  const control = useRef<Record<string, number>>({ k: shatter, sway });
  useEffect(() => {
    control.current.k = shatter;
    control.current.sway = sway;
  }, [shatter, sway]);
  // glyph size follows the box so small logos stay legible and big ones stay detailed
  const fontSize = (w: number, h: number) => Math.max(5, Math.min(10, Math.min(w / (word ? 150 : 130), h / (word ? 28 : 50))));
  return (
    <div className={`ascii-logo ${className}`.trim()} aria-hidden="true">
      <GlAsciiField
        kind={word ? "word" : "logo"}
        fallback={fitProgram}
        control={control}
        interactive={follow}
        still={still}
        stillTime={8}
        fps={fps}
        fontSize={fontSize}
        maxCells={12000}
        fontWeight={400}
        lineHeight={1.15}
      />
    </div>
  );
}
