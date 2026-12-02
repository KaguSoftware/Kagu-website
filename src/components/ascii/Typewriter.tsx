"use client";

/*
  Types text in, character by character. A hidden "ghost" copy keeps the final
  size, so nothing shifts. Screen readers get the full text immediately.
  Reduced motion → final text, no typing.
*/
import { useEffect, useState } from "react";
import { hasJoinedScript } from "./script";
import "./ascii.css";

export function Typewriter({
  text,
  delay = 0,
  speed = 38,
  cursor = false,
  onDone,
  className = "",
}: {
  text: string;
  /** ms before typing starts */
  delay?: number;
  /** ms per character */
  speed?: number;
  /** show a blinking block cursor after the text (disappears once typing is done) */
  cursor?: boolean;
  onDone?: () => void;
  className?: string;
}) {
  const [n, setN] = useState(0);

  useEffect(() => {
    const chars = Array.from(text);
    // reduced motion, or Persian/Arabic (typing letter by letter breaks joined script)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || hasJoinedScript(text)) {
      const id = requestAnimationFrame(() => {
        setN(chars.length);
        onDone?.();
      });
      return () => cancelAnimationFrame(id);
    }
    let i = 0;
    let timer = 0;
    const tick = () => {
      i++;
      setN(i);
      if (i < chars.length) timer = window.setTimeout(tick, speed * (0.55 + Math.random() * 0.9));
      else onDone?.();
    };
    timer = window.setTimeout(tick, delay);
    return () => window.clearTimeout(timer);
    // onDone deliberately excluded: callers pass inline functions
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, delay, speed]);

  const chars = Array.from(text);
  const shown = chars.slice(0, n).join("");
  const rest = chars.slice(n).join("");
  return (
    <span className={`tw ${className}`}>
      <span className="site-sr">{text}</span>
      <span className="tw__ghost" aria-hidden="true">
        {text}
      </span>
      {/* the not-yet-typed letters stay in the flow (invisible), so the lines break exactly as in the final text */}
      <span className="tw__live" aria-hidden="true">
        {shown}
        {cursor && rest !== "" && (
          <span className="tw__caret">
            <span className="cursor" />
          </span>
        )}
        <span className="tw__rest">{rest}</span>
      </span>
    </span>
  );
}
