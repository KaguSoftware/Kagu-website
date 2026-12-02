"use client";

/*
  AsciiWord: a word set in the Maname serif, rendered as dense ASCII.

  The word is rasterised on an offscreen canvas at several samples per glyph
  cell, then lit like a bevelled, extruded slab: a distance-to-edge height
  field gives each stroke a rounded shoulder, a top-left light shades it, and
  the extrusion falls away down-right in fine dim hatching. Edge cells pick
  glyphs by the direction of the contour ( / \ | - _ ) so the letterforms stay
  crisp; the core is near-solid. Drawn once (redrawn on resize only).

  Decorative: the wrapper is aria-hidden; the page's real heading carries the
  text. Until the canvas is ready, a faint serif fallback holds the space.
*/
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { AsciiField, type FieldGrid, type FieldProgram } from "./AsciiField";
import { MONO_PALETTE, LEVELS, RAMP_CODES, RN, fbm2, h3, clamp01 } from "./noise";

/* layout of the slab inside its box, in units of the text's ink height */
const EXTRUDE = 0.075;
const MARGIN = 0.035;

const boxOf = (tw: number, th: number) => ({
  w: tw + th * (EXTRUDE + MARGIN * 2),
  h: th * (1 + EXTRUDE + MARGIN * 2),
});

/* extra space between letters, in units of the 100px measuring font */
const TRACK = 7;

const FALLBACK_FAMILY = '"Iowan Old Style", Georgia, serif';

function resolveFamily(el: Element): string {
  const v = getComputedStyle(el).getPropertyValue("--serif").trim();
  return v || FALLBACK_FAMILY;
}

function measure(word: string, family: string) {
  const c = document.createElement("canvas").getContext("2d");
  if (!c) return null;
  c.font = `400 100px ${family}`;
  const m = c.measureText(word);
  const tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight + TRACK * Math.max(0, word.length - 1);
  const th = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  if (!(tw > 0 && th > 0)) return null;
  const cap = c.measureText("H").actualBoundingBoxAscent;
  // x offset of each letter (kerning kept by measuring prefixes) plus tracking
  const offs = Array.from(word, (_, i) => c.measureText(word.slice(0, i)).width + TRACK * i);
  return { tw, th, offs, left: m.actualBoundingBoxLeft, ascent: m.actualBoundingBoxAscent, cap };
}

const C = (s: string) => s.charCodeAt(0);
const G = {
  pipe: C("|"),
  dash: C("-"),
  under: C("_"),
  slash: C("/"),
  back: C("\\"),
  dot: C("."),
  comma: C(","),
  tick: C("'"),
  colon: C(":"),
  quote: C('"'),
};

/* digital rain: a head falls down each column and locks the word in behind it */
const RAIN_GLYPHS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:.=*+-<>|";
const RAIN_START = 1.1; // columns launch within this many seconds
/* how far above the word the rain starts, as a multiple of the word's own height */
const RISE = 1.4; // cells of fading tail

function wordProgram(word: string, family: string, gain: number, assemble: boolean, padK: number, onDone?: () => void): FieldProgram {
  let outCh = new Uint16Array(0);
  let outCol = new Uint8Array(0);
  // rain: per column, a launch delay, a speed (cells/s) and a second decorative stream
  let colD = new Float32Array(0);
  let colV = new Float32Array(0);
  let colD2 = new Float32Array(0);
  let endT = 0;
  let told = false; // the hero's other parts have been told to appear
  let finished = false; // the intro has run to its end
  let cellD = new Float32Array(0); // per word cell: when its glyph starts falling
  let cellT = new Float32Array(0); // per word cell: fall duration
  let t0 = -1;

  const lv = (l: number) => Math.max(0, Math.min(LEVELS - 1, Math.round(clamp01(l * gain) * (LEVELS - 1))));
  const ramp = (l: number) => RAMP_CODES[Math.max(1, Math.min(RN - 1, Math.round(clamp01(l) * (RN - 1))))];

  const build = (g: FieldGrid) => {
    const { cols, rows } = g;
    outCh = new Uint16Array(cols * rows);
    outCol = new Uint8Array(cols * rows);
    const met = measure(word, family);
    if (!met || cols < 2 || rows < 2) return;

    // supersampled mask: SX x SY samples per cell, roughly square samples
    const SX = 4;
    const SY = Math.max(4, Math.round((SX * g.cellH) / g.cellW));
    const MW = cols * SX;
    const MH = rows * SY;
    const pa = g.cellH / SY / (g.cellW / SX); // sample aspect (h / w)
    const cv = document.createElement("canvas");
    cv.width = MW;
    cv.height = MH;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    // fit the slab box into the field (field units = horizontal samples)
    const box = boxOf(met.tw, met.th);
    const fieldW = MW;
    const fieldH = MH * pa;
    // padK: extra height above the word (a fraction of the word's own box), so the
    // rain can start high on the page and fall down into the letters
    const padTop = (fieldH * padK) / (1 + padK);
    const wordH = fieldH - padTop;
    const s = Math.min(fieldW / box.w, wordH / box.h);
    // snap the ink's top-left to the character grid, so flat tops and stems fill
    // whole cells (solid glyphs) instead of straddling two rows as faint slivers
    const cellWf = SX;
    const cellHf = SY * pa;
    const ox = Math.round(((fieldW - box.w * s) / 2 + met.th * MARGIN * s) / cellWf) * cellWf;
    // flat tops sit at cap height (round letters overshoot a little above it)
    const over = Math.max(0, met.ascent - met.cap) * s;
    const oy0 = padTop + (wordH - box.h * s) / 2 + met.th * MARGIN * s;
    const oy = Math.round((oy0 + over) / cellHf) * cellHf - over;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, MW, MH);
    ctx.save();
    ctx.scale(1, 1 / pa);
    ctx.font = `400 ${100 * s}px ${family}`;
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#fff";
    Array.from(word).forEach((chr, i) => {
      ctx.fillText(chr, ox + (met.left + met.offs[i]) * s, oy + met.ascent * s);
    });
    ctx.restore();

    const px = ctx.getImageData(0, 0, MW, MH).data;
    const N = MW * MH;
    const m = new Float32Array(N);
    for (let i = 0; i < N; i++) m[i] = px[i * 4] / 255;

    // chamfer distance to the outside (in samples), for the bevel
    const D = new Float32Array(N);
    const INF = 1e6;
    for (let i = 0; i < N; i++) D[i] = m[i] > 0.5 ? INF : 0;
    const R2 = Math.SQRT2;
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        const i = y * MW + x;
        if (D[i] === 0) continue;
        let d = D[i];
        d = Math.min(d, x > 0 ? D[i - 1] + 1 : 1);
        d = Math.min(d, y > 0 ? D[i - MW] + pa : pa);
        if (y > 0) {
          d = Math.min(d, x > 0 ? D[i - MW - 1] + R2 : R2);
          d = Math.min(d, x < MW - 1 ? D[i - MW + 1] + R2 : R2);
        }
        D[i] = d;
      }
    }
    let maxD = 0;
    for (let y = MH - 1; y >= 0; y--) {
      for (let x = MW - 1; x >= 0; x--) {
        const i = y * MW + x;
        if (D[i] === 0) continue;
        let d = D[i];
        d = Math.min(d, x < MW - 1 ? D[i + 1] + 1 : 1);
        d = Math.min(d, y < MH - 1 ? D[i + MW] + pa : pa);
        if (y < MH - 1) {
          d = Math.min(d, x < MW - 1 ? D[i + MW + 1] + R2 : R2);
          d = Math.min(d, x > 0 ? D[i + MW - 1] + R2 : R2);
        }
        D[i] = d;
        if (d > maxD) maxD = d;
      }
    }

    // height field: a rounded shoulder of width B, flat on top
    const B = Math.max(1.5, maxD * 0.85);
    const Hf = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const t = Math.min(1, D[i] / B);
      Hf[i] = m[i] > 0.5 ? Math.sqrt(1 - (1 - t) * (1 - t)) : 0;
    }

    // extrusion: the face swept down-right, visible only outside the face
    const ext = Math.max(2, Math.round(met.th * EXTRUDE * s));
    const E = new Float32Array(N); // 0 = none, else 1 (near the face) .. 0+ (far)
    for (let y = 0; y < MH; y++) {
      for (let x = 0; x < MW; x++) {
        const i = y * MW + x;
        if (m[i] > 0.5) continue;
        for (let k = 1; k <= ext; k++) {
          const sx = x - k;
          const sy = y - Math.round(k / pa);
          if (sx < 0 || sy < 0) break;
          if (m[sy * MW + sx] > 0.5) {
            E[i] = 1 - (k - 1) / ext;
            break;
          }
        }
      }
    }

    // light from the top-left, slightly in front
    const Lx = -0.52;
    const Ly = -0.62;
    const Lz = 0.59;
    const k = B * 0.55; // bevel steepness (height is 0..1 over B samples)

    for (let cy = 0; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        let cov = 0;
        let lit = 0;
        let exc = 0;
        let exv = 0;
        let gx = 0;
        let gy = 0;
        let mx = 0;
        let my = 0;
        for (let sy = 0; sy < SY; sy++) {
          const y = cy * SY + sy;
          for (let sx = 0; sx < SX; sx++) {
            const x = cx * SX + sx;
            const i = y * MW + x;
            const a = m[i];
            if (a > 0.02) {
              cov += a;
              mx += a * (sx + 0.5 - SX / 2) / SX;
              my += a * (sy + 0.5 - SY / 2) / SY;
              // surface normal from the height field
              const hl = x > 0 ? Hf[i - 1] : 0;
              const hr = x < MW - 1 ? Hf[i + 1] : 0;
              const hu = y > 0 ? Hf[i - MW] : 0;
              const hd = y < MH - 1 ? Hf[i + MW] : 0;
              const nx = -(hr - hl) * k;
              const ny = -(hd - hu) * k / pa;
              const inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
              const ndl = (nx * Lx + ny * Ly + Lz) * inv;
              // rim highlight on lit shoulders, darker on the far side
              const spec = Math.pow(Math.max(0, ndl), 18) * 0.5;
              lit += a * (0.1 + 1.25 * Math.pow(Math.max(0, ndl), 1.25) + spec);
            }
            if (E[i] > 0) {
              exc += 1;
              exv += E[i];
            }
            // contour direction (mask gradient)
            const ml = x > 0 ? m[i - 1] : 0;
            const mr = x < MW - 1 ? m[i + 1] : 0;
            const mu = y > 0 ? m[i - MW] : 0;
            const md = y < MH - 1 ? m[i + MW] : 0;
            gx += mr - ml;
            gy += (md - mu) / pa;
          }
        }
        const n = SX * SY;
        const c = cov / n;
        const o = cy * cols + cx;
        const grain = (h3(cx, cy, 7) - 0.5) * 0.12;
        const tex = 0.86 + 0.28 * fbm2(cx * 0.09, cy * 0.18, 3);

        if (c > 0.82) {
          // core: near-solid, lit
          const l = clamp01((lit / cov) * tex + grain);
          outCh[o] = ramp(0.42 + l * 0.58);
          outCol[o] = lv(0.12 + l * 0.95);
        } else if (c > 0.1) {
          // edge: a glyph that follows the contour
          const l = clamp01((lit / Math.max(cov, 1e-3)) * 0.9 + grain);
          const ux = mx / cov;
          const uy = my / cov;
          let code: number;
          if (c < 0.3) {
            // a sliver: a small mark on the side the ink sits
            code = Math.abs(uy) > Math.abs(ux) * 1.4 ? (uy > 0 ? G.dot : G.tick) : uy > 0.1 ? G.comma : G.colon;
          } else {
            // gradient points into the ink; the contour runs across it
            const ang = Math.atan2(gy, gx); // −π..π
            const a = ((ang % Math.PI) + Math.PI) % Math.PI; // 0..π
            const hz = Math.abs(a - Math.PI / 2) < Math.PI / 8; // gradient vertical → contour horizontal
            const vt = a < Math.PI / 8 || a > (Math.PI * 7) / 8;
            if (hz) code = uy > 0.12 ? G.under : uy < -0.12 ? G.quote : G.dash;
            else if (vt) code = G.pipe;
            else code = a < Math.PI / 2 ? G.slash : G.back;
            if (c > 0.66 && !hz) code = ramp(0.55 + l * 0.3);
          }
          outCh[o] = code;
          outCol[o] = lv(0.18 + l * 0.75 * (0.5 + c * 0.6));
        } else if (exc > n * 0.3) {
          // extrusion: dim, finely hatched, fading with depth
          const d = exv / exc;
          const hatch = (cx + cy * 2) % 3 === 0;
          const l = 0.12 + d * 0.22 + (hatch ? 0.08 : 0);
          outCh[o] = hatch ? G.slash : ramp(0.08 + d * 0.22 + grain * 0.3);
          outCol[o] = lv(l);
        } else {
          // ground: very sparse dust so the slab sits in a field, not a void
          const dust = h3(cx, cy, 3);
          if (dust < 0.018) {
            outCh[o] = G.dot;
            outCol[o] = 0;
          }
        }
      }
    }

    // Top rim: where a solid cell has nothing inked above it, draw a clean,
    // evenly bright line of heavy glyphs (and let the cell below it carry the
    // shading), so the top of every flat stroke reads as one crisp edge.
    const RIM = "@#M$W";
    const solid = new Uint8Array(cols * rows);
    const ink = new Uint8Array(cols * rows);
    const part = new Float32Array(cols * rows);
    {
      const mm = new Float32Array(cols * rows);
      for (let cy = 0; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          let cov = 0;
          for (let sy = 0; sy < SY; sy++) {
            const rowBase = (cy * SY + sy) * MW + cx * SX;
            for (let sx = 0; sx < SX; sx++) cov += m[rowBase + sx];
          }
          mm[cy * cols + cx] = cov / (SX * SY);
        }
      }
      for (let i = 0; i < cols * rows; i++) {
        solid[i] = mm[i] > 0.82 ? 1 : 0;
        ink[i] = mm[i] > 0.1 ? 1 : 0;
        part[i] = mm[i];
      }
    }
    for (let cy = 1; cy < rows; cy++) {
      for (let cx = 0; cx < cols; cx++) {
        const o = cy * cols + cx;
        if (!solid[o] || ink[o - cols]) continue;
        outCh[o] = RIM.charCodeAt(Math.floor(h3(cx, cy, 5) * RIM.length));
        outCol[o] = LEVELS - 1;
      }
    }
    // square the corners: partly covered cells at the end of a rim (the stray
    // __ \ . marks) join the line, so it stops cleanly at the stroke's edge
    for (let pass = 0; pass < 2; pass++) {
      const isRim = new Uint8Array(cols * rows);
      for (let cy = 1; cy < rows; cy++) {
        for (let cx = 0; cx < cols; cx++) {
          const o = cy * cols + cx;
          if (solid[o] && !ink[o - cols]) isRim[o] = 1;
        }
      }
      for (let cy = 1; cy < rows; cy++) {
        for (let cx = 1; cx < cols - 1; cx++) {
          const o = cy * cols + cx;
          if (solid[o] || ink[o - cols] || part[o] < 0.3) continue;
          if (!(isRim[o - 1] || isRim[o + 1])) continue;
          outCh[o] = RIM.charCodeAt(Math.floor(h3(cx, cy, 5) * RIM.length));
          outCol[o] = LEVELS - 1;
          solid[o] = 1;
        }
      }
    }
    // thin bars (a T's arm is thinner than a text row): a run of 3+ partly
    // covered cells with nothing above is one top line too, not a row of ____
    for (let cy = 1; cy < rows; cy++) {
      let run = 0;
      for (let cx = 0; cx <= cols; cx++) {
        const o = cy * cols + cx;
        const on = cx < cols && !ink[o - cols] && part[o] >= 0.3;
        if (on) {
          run++;
          continue;
        }
        if (run >= 3) {
          for (let k = cx - run; k < cx; k++) {
            const q = cy * cols + k;
            if (solid[q]) continue;
            outCh[q] = RIM.charCodeAt(Math.floor(h3(k, cy, 5) * RIM.length));
            outCol[q] = LEVELS - 1;
          }
        }
        run = 0;
      }
    }
    if (assemble) {
      colD = new Float32Array(cols);
      colV = new Float32Array(cols);
      colD2 = new Float32Array(cols);
      endT = 0;
      cellD = new Float32Array(cols * rows);
      cellT = new Float32Array(cols * rows);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          if (outCh[i] <= 32) continue;
          // lower cells fall first, so the word fills from the bottom up
          cellD[i] = 0.02 + h3(x, y, 24) * 0.25 + ((rows - 1 - y) / rows) * 2.4 + h3(x, 0, 25) * 0.3;
          cellT[i] = 0.4 + (y / rows) * 0.35 + h3(x, y, 26) * 0.15;
          endT = Math.max(endT, cellD[i] + cellT[i]);
        }
      }
      for (let x = 0; x < cols; x++) {
        colD[x] = h3(x, 1, 21) * RAIN_START;
        colV[x] = rows * (0.55 + h3(x, 2, 22) * 0.5); // full height in ~1.0-1.8 s
        colD2[x] = h3(x, 3, 23) * 0.9; // rain starts first
      }
    }
  };

  return {
    palette: MONO_PALETTE,
    resize(g) {
      build(g);
    },
    frame(g, t) {
      if (outCh.length !== g.ch.length) {
        g.ch.fill(32);
        return true;
      }
      // a non-finite time is a still draw (resize, fonts landing while paused, reduced motion)
      if (!assemble) {
        g.ch.set(outCh);
        g.col.set(outCol);
        return true;
      }
      if (!Number.isFinite(t) || colD.length === 0) {
        // an animated word shows the finished state only once the intro is over, or for
        // reduced motion; before that a still draw stays blank (no flash of the whole word)
        const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (finished || (reduced && colD.length > 0)) {
          g.ch.set(outCh);
          g.col.set(outCol);
          if (!told) {
            told = true;
            onDone?.();
          }
        } else {
          g.ch.fill(32);
          g.col.fill(0);
        }
        return true;
      }
      if (t0 < 0) t0 = t;
      const el = t - t0;
      // everything has landed, flashes have faded, rain has passed: hand over the clean word
      const { cols, rows } = g;
      if (el > endT * 0.4 && !told) {
        told = true;
        onDone?.(); // about 40% in: the rest of the hero starts to appear
      }
      if (el > endT + 0.5) {
        finished = true;
        // landed: hand over the clean word; the hero's own rain layer keeps the background alive
        g.ch.set(outCh);
        g.col.set(outCol);
        return true;
      }
      g.ch.fill(32);
      g.col.fill(0);
      const top = LEVELS - 1;
      const fr = Math.floor(el * 18); // glyph churn rate
      const NG = RAIN_GLYPHS.length;
      // no filler rain here: it would fill the banner box with a visible edge; the hero's own field is the background
      // the word's glyphs: each one drops from above the field, speeds up and
      // lands in its own cell with a white flash; landed cells stay
      for (let i = 0; i < cols * rows; i++) {
        const fin = outCh[i];
        if (fin <= 32) continue;
        const p = (el - cellD[i]) / cellT[i];
        if (p <= 0) continue;
        const x = i % cols;
        const ty = (i / cols) | 0;
        if (p >= 1) continue; // landed cells are drawn last
        const yf = -2 + (ty + 2) * p * p; // accelerating fall
        for (let k = 0; k < 5; k++) {
          const yy = Math.round(yf - k);
          if (yy < 0 || yy >= rows) continue;
          const o = yy * cols + x;
          g.ch[o] = RAIN_GLYPHS.charCodeAt(Math.floor(h3(x, yy + k, 41 + ((fr + i) >> 1)) * NG));
          g.col[o] = Math.max(g.col[o], k === 0 ? top : Math.round(top * (0.7 - k * 0.13)));
        }
      }
      for (let i = 0; i < cols * rows; i++) {
        const fin = outCh[i];
        if (fin <= 32) continue;
        const p = (el - cellD[i]) / cellT[i];
        if (p < 1) continue;
        g.ch[i] = fin;
        // flash on landing, then settle to the lit shade
        g.col[i] = p < 1.25 ? top : Math.max(outCol[i], 1);
      }
      return false;
    },
  };
}

type Ready = { family: string; ar: number };

export function AsciiWord({
  word,
  gain = 1,
  assemble = false,
  className = "",
  style,
}: {
  word: string;
  /** digital rain: glyphs fall down each column and lock into the word, once */
  assemble?: boolean;
  /** brightness multiplier (1 = full white core) */
  gain?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const padK = assemble ? RISE : 0;
  // tell the enclosing [data-hero] that the intro is over, so its other parts can appear
  const markHeroDone = useCallback(() => {
    document.querySelector("[data-hero]")?.setAttribute("data-hero-done", ""); // one hero per page
  }, []);
  useEffect(() => {
    if (!assemble) return;
    const id = window.setTimeout(markHeroDone, 9000); // failsafe: never leave the hero hidden
    return () => window.clearTimeout(id);
  }, [assemble, markHeroDone]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const family = resolveFamily(el);
    const go = () => {
      if (!alive) return;
      const met = measure(word, family);
      if (!met) return;
      const b = boxOf(met.tw, met.th);
      setReady({ family, ar: b.w / b.h });
    };
    const fonts = document.fonts;
    if (fonts?.load) fonts.load(`400 100px ${family}`, word).then(go, go);
    else go();
    return () => {
      alive = false;
    };
  }, [word]);

  const program = useMemo(
    () => (ready ? () => wordProgram(word, ready.family, gain, assemble, padK, markHeroDone) : null),
    [ready, word, gain, assemble, padK, markHeroDone],
  );

  // until measured, estimate: Maname capitals run ~0.78em wide per letter
  const ar = ready?.ar ?? Math.max(1, word.length * 0.82 + 0.15);
  const boxStyle: CSSProperties | undefined = padK
    ? { position: "absolute", left: 0, right: 0, bottom: 0, height: `calc(100% + 100cqw / var(--ar) * ${padK})` }
    : undefined;

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`ascii-word ${className}`.trim()}
      data-ready={ready ? "" : undefined}
      style={{ ...style, ["--ar" as string]: ar.toFixed(4) }}
    >
      {program ? (
        <div style={boxStyle} className={padK ? "ascii-word__stage" : undefined}>
          <AsciiField
            key={`${ready?.family}|${ar.toFixed(3)}`}
            program={program}
            fontSize={(_, h) => Math.min(9, Math.max(4.5, h / (30 * (1 + padK))))}
            maxCells={26000 * (1 + padK)}
            still={!assemble}
            stillTime={Number.POSITIVE_INFINITY}
            fontWeight={500}
            lineHeight={1.12}
          />
        </div>
      ) : (
        // an animated banner starts empty: a placeholder word would flash and vanish when the animation begins
        !assemble && <span className="ascii-word__fallback">{word}</span>
      )}
    </div>
  );
}
