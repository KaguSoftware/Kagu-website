"use client";

/*
  Scramble-decode text when it scrolls into view: random glyphs resolve
  left-to-right into the real text. Renders the real text on the server
  (SEO, no-JS) and for reduced motion. Optionally re-scrambles on hover.
*/
import { useEffect, useRef, useState } from "react";
import { hasJoinedScript } from "./script";

const GLYPHS = "!<>-_\\/[]{}—=+*^?#%@$01";
const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function Scramble({
  text,
  duration = 700,
  hover = false,
  random = false,
  immediate = false,
  delay = 0,
  className = "",
}: {
  text: string;
  duration?: number;
  /** replay when hovered */
  hover?: boolean;
  /** every letter flickers randomly, then each settles at a random moment */
  random?: boolean;
  /** start on mount instead of when scrolled into view */
  immediate?: boolean;
  /** ms to wait before an immediate start */
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [out, setOut] = useState(text);
  const run = useRef<() => void>(() => {});

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (hasJoinedScript(text)) return; // Persian/Arabic: no per-letter scramble
    const chars = Array.from(text);
    // per-letter settle time (random mode): between 60% and 100% of duration
    const settle = chars.map(() => 0.6 + Math.random() * 0.4);
    let last = 0;
    let raf = 0;
    const play = () => {
      cancelAnimationFrame(raf);
      const t0 = performance.now();
      const frame = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        if (random) {
          if (now - last > 70 || p >= 1) {
            last = now;
            setOut(
              chars
                .map((c, i) =>
                  c === " " || p >= settle[i]
                    ? c
                    : LETTERS[Math.floor(Math.random() * LETTERS.length)],
                )
                .join(""),
            );
          }
        } else {
          const done = Math.floor(p * chars.length);
          setOut(
            chars
              .map((c, i) =>
                i < done || c === " " ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
              )
              .join(""),
          );
        }
        if (p < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    run.current = play;
    if (immediate) {
      const id = window.setTimeout(play, delay);
      return () => {
        window.clearTimeout(id);
        cancelAnimationFrame(raf);
      };
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [text, duration, random, immediate, delay]);

  return (
    <span
      ref={ref}
      className={className}
      aria-label={text}
      onMouseEnter={hover ? () => run.current() : undefined}
    >
      <span aria-hidden="true">
        {Array.from(text).map((c, i) => {
          const g = Array.from(out)[i] ?? c;
          if (g === c || c === " ") return c;
          // the real letter keeps the slot's width (invisible); the random
          // glyph is overlaid, so the line never reflows or wraps
          return (
            <span key={i} style={{ position: "relative" }}>
              <span style={{ visibility: "hidden" }}>{c}</span>
              <span
                style={{
                  position: "absolute",
                  left: "50%",
                  top: 0,
                  transform: "translateX(-50%)",
                  whiteSpace: "pre",
                }}
              >
                {g}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
