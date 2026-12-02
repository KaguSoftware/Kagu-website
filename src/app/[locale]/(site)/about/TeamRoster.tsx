"use client";

/*
  Team grid + member sheet. Tapping a member opens a custom dialog (bottom
  sheet on phones). The open member is mirrored to the URL as `?member=<slug>`
  so every person has a shareable deep link (QR cards); loading such a URL
  opens that member. Each card keeps id="member-<slug>".
*/

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { TeamMember } from "@/lib/content";
import { AsciiReveal } from "@/components/ascii/AsciiReveal";
import "@/components/site/about/about.css";

export type RosterMember = TeamMember & { slug: string };

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/* per-person framing for the opened card's photo (keyed by slug): zoom in and shift up so the person sits higher */
const FRAMING: Record<string, React.CSSProperties> = {
  "parsa-mansouri": { transform: "translateY(-17%) scale(1.3)" },
  "kemal-can-bayramoglu": { objectPosition: "center 42%" },
};

function Photo({ member, sizes, framing }: { member: TeamMember; sizes: string; framing?: React.CSSProperties }) {
  return member.image ? (
    <Image src={member.image} alt={member.name} fill sizes={sizes} style={framing} loading="eager" />
  ) : (
    <span className="member__init" aria-hidden>
      {initials(member.name)}
    </span>
  );
}

/*
  Card portrait: the photo as ASCII; the real photo is only requested on the
  first hover and fades in over it (AsciiReveal).
*/
function Portrait({ member }: { member: TeamMember }) {
  if (!member.image) return <Photo member={member} sizes="280px" />;
  return (
    <AsciiReveal
      src={member.image}
      alt=""
      sizes="(max-width: 760px) 50vw, 280px"
      vignette
      live
      className="member__portrait"
    />
  );
}

const FLY = "cubic-bezier(0.25, 0.75, 0.2, 1)"; // one curve for flight and flip: both lift off together and land together

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

/*
  Member card. The clicked card lifts off the grid, flies to the middle of the
  screen and flips over, so the back (name, role, description) faces you. Closing
  plays it in reverse, back to its spot. Reduced motion: it simply appears flipped.
*/
function Sheet({
  member,
  onClose,
}: {
  member: RosterMember;
  onClose: () => void;
}) {
  const t = useTranslations("about");
  const panel = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const flip = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  // where the card sits in the grid right now (the flight starts and ends there)
  const originOf = () =>
    document
      .querySelector<HTMLElement>(`#member-${member.slug} .member__card`)
      ?.getBoundingClientRect() ?? null;

  const fromOrigin = useCallback(() => {
    const el = card.current;
    const o = originOf();
    if (!el || !o) return "translate(0px, 18px) scale(0.92)";
    // measured with no animation applied (in dev the effect runs twice), so f is the resting rect
    const running = el.getAnimations();
    running.forEach((a) => a.cancel());
    const f = el.getBoundingClientRect();
    return `translate(${o.left - f.left}px, ${o.top - f.top}px) scale(${o.width / f.width})`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member.slug]);

  useLayoutEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // html has scrollbar-gutter: stable
    document.documentElement.setAttribute("data-fx-paused", ""); // freeze the live ASCII + marquee behind the card
    const frame = document.querySelector<HTMLElement>(`#member-${member.slug} .member__card`);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = card.current;
    const fl = flip.current;
    const sc = scrim.current;
    const o = originOf();
    if (el && o) {
      // same shape as the grid card, only bigger: the flight is a pure zoom, never a stretch
      const w = Math.min(440, window.innerWidth - 48, (window.innerHeight * 0.88 * o.width) / o.height);
      el.style.width = `${w}px`;
      el.style.aspectRatio = `${o.width} / ${o.height}`;
    }
    if (el && fl) {
      if (reduced) {
        fl.style.transform = "rotateY(180deg)";
      } else {
        // start on the click itself: the flight and the flip begin in the same frame the card mounts
        const from = fromOrigin();
        frame?.style.setProperty("visibility", "hidden"); // it "left" the grid
        sc?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: "ease-out", fill: "both" });
        el.animate([{ transform: from }, { transform: "none" }], { duration: 850, easing: FLY, fill: "both" });
        fl.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(180deg)" }], { duration: 850, easing: FLY, fill: "both" });
      }
    }
    panel.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    return () => {
      document.documentElement.removeAttribute("data-fx-paused");
      [el, fl, sc].forEach((n) => n?.getAnimations().forEach((a) => a.cancel()));
      document.body.style.overflow = prev;
      frame?.style.removeProperty("visibility");
    };
    // plays once, when the card opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const requestClose = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const el = card.current;
    const fl = flip.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || !fl || reduced) {
      onClose();
      return;
    }
    scrim.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: "ease-in", fill: "both" });
    fl.animate([{ transform: "rotateY(180deg)" }, { transform: "rotateY(0deg)" }], { duration: 700, easing: FLY, fill: "both" });
    el.animate([{ transform: "none" }, { transform: fromOrigin() }], { duration: 700, easing: FLY, fill: "both" }).finished.then(() => {
      // landed: bring the grid card back underneath and dissolve the flying photo into its ASCII, instead of a sudden swap
      document
        .querySelector<HTMLElement>(`#member-${member.slug} .member__card`)
        ?.style.removeProperty("visibility");
      document.documentElement.removeAttribute("data-fx-paused"); // the symbols start moving again as they fade in
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: "ease-in-out", fill: "both" }).finished.then(onClose, onClose);
    }, onClose);
  }, [onClose, fromOrigin, member.slug]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      requestClose();
      return;
    }
    if (e.key !== "Tab" || !panel.current) return;
    const items = panel.current.querySelectorAll<HTMLElement>(FOCUSABLE);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="sheet" onKeyDown={onKeyDown}>
      <div ref={scrim} className="sheet__scrim" onClick={requestClose} aria-hidden />
      <div
        ref={(n) => {
          panel.current = n;
          card.current = n;
        }}
        className="sheet__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-name"
      >
        <div ref={flip} className="sheet__flip">
          {/* the front is the grid card itself (same markup, sizes scale with the card), so nothing changes shape in flight */}
          <div className="sheet__face sheet__face--front member__card" aria-hidden>
            <span className="member__frame">
              <Photo member={member} sizes="(max-width: 760px) 80vw, 420px" />
            </span>
            <span className="member__meta">
              <span className="member__name">{member.name}</span>
              <span className="member__role">{member.role}</span>
            </span>
          </div>
          <div className="sheet__face sheet__face--back">
            <button type="button" className="sheet__close" onClick={requestClose} aria-label={t("close")}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
                <path d="M3 3l10 10M13 3L3 13" />
              </svg>
            </button>
            <div className="sheet__pic">
              <Photo member={member} sizes="(max-width: 760px) 88vw, 400px" framing={FRAMING[member.slug]} />
            </div>
            <div className="sheet__text">
              <h2 id="sheet-name" className="sheet__name">
                {member.name}
              </h2>
              <p className="sheet__role">{member.role}</p>
              {member.bio ? <p className="sheet__bio">{member.bio}</p> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeamRoster({
  members,
  initialOpen,
}: {
  members: RosterMember[];
  initialOpen: string | null;
}) {
  const [open, setOpen] = useState<string | null>(initialOpen);
  const lastTrigger = useRef<string | null>(initialOpen);

  // Deep link: bring the card into view behind the sheet.
  useEffect(() => {
    if (!initialOpen) return;
    document
      .getElementById(`member-${initialOpen}`)
      ?.scrollIntoView({ block: "center" });
  }, [initialOpen]);

  const setMember = useCallback((next: string | null) => {
    setOpen(next);
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("member", next);
    else url.searchParams.delete("member");
    window.history.replaceState(null, "", url);
  }, []);

  const close = useCallback(() => {
    setMember(null);
    const slug = lastTrigger.current;
    if (slug) {
      requestAnimationFrame(() =>
        document.getElementById(`member-${slug}`)?.focus({ preventScroll: true }),
      );
    }
  }, [setMember]);

  const active = members.find((m) => m.slug === open) ?? null;

  return (
    <>
      <ul className="about-grid">
        {members.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              id={`member-${m.slug}`}
              className="member"
              aria-haspopup="dialog"
              onClick={() => {
                lastTrigger.current = m.slug;
                setMember(m.slug);
              }}
            >
              <span className="member__card">
                <span className="member__frame">
                  <Portrait member={m} />
                </span>
                <span className="member__meta">
                  <span className="member__name">{m.name}</span>
                  <span className="member__role">{m.role}</span>
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {active ? <Sheet key={active.slug} member={active} onClose={close} /> : null}
    </>
  );
}
