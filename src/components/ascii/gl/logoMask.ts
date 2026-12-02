/*
  The Kagu mark rasterised once (shared by every GPU logo on the page):
  - piece: R8UI, 0 none · 1 ribbon · 2 fold · 3 wing
  - normal: RG8, the outward 2D normal of the slab's side walls, from the
    gradient of a twice box-blurred coverage map (same math as logoProgram).
*/
import { FOLD, RIBBON, WING } from "@/components/KaguMark";

export const MW = 720;
export const MH = 324;

type Mask = { piece: Uint8Array; normal: Uint8Array };
let cache: Mask | null = null;
let wordCache: Mask | null = null;

export function logoMask() {
  if (cache) return cache;
  const cv = document.createElement("canvas");
  cv.width = MW;
  cv.height = MH;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const piece = new Uint8Array(MW * MH);
  if (!ctx) return (cache = { piece, normal: new Uint8Array(MW * MH * 2).fill(128) });
  const s = MW / 1079;
  const read = (path: string) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, MW, MH);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.fill(new Path2D(path));
    return ctx.getImageData(0, 0, MW, MH).data;
  };
  const rib = read(RIBBON);
  const fol = read(FOLD);
  const win = read(WING);
  const cov = new Float32Array(MW * MH);
  for (let i = 0; i < MW * MH; i++) {
    const r = rib[i * 4 + 3];
    const f = fol[i * 4 + 3];
    const w = win[i * 4 + 3];
    const m = Math.max(r, f, w);
    cov[i] = m / 255;
    if (m >= 128) piece[i] = w >= 128 ? 3 : f >= 128 ? 2 : 1;
  }
  return (cache = finish(piece, cov));
}

/** coverage → side-wall normals (twice box-blurred gradient), shared by the mark and the word */
function finish(piece: Uint8Array, cov: Float32Array): Mask {
  const normal = new Uint8Array(MW * MH * 2).fill(128);
  const blur = (src: Float32Array) => {
    const tmp = new Float32Array(src.length);
    const out = new Float32Array(src.length);
    const R = 3;
    for (let y = 0; y < MH; y++) {
      let acc = 0;
      for (let x = -R; x <= R; x++) acc += src[y * MW + Math.min(MW - 1, Math.max(0, x))];
      for (let x = 0; x < MW; x++) {
        tmp[y * MW + x] = acc / (2 * R + 1);
        acc += src[y * MW + Math.min(MW - 1, x + R + 1)] - src[y * MW + Math.max(0, x - R)];
      }
    }
    for (let x = 0; x < MW; x++) {
      let acc = 0;
      for (let y = -R; y <= R; y++) acc += tmp[Math.min(MH - 1, Math.max(0, y)) * MW + x];
      for (let y = 0; y < MH; y++) {
        out[y * MW + x] = acc / (2 * R + 1);
        acc += tmp[Math.min(MH - 1, y + R + 1) * MW + x] - tmp[Math.max(0, y - R) * MW + x];
      }
    }
    return out;
  };
  const fl = blur(blur(cov));
  for (let my = 0; my < MH; my++) {
    for (let mx = 0; mx < MW; mx++) {
      const gx = fl[my * MW + Math.min(MW - 1, mx + 1)] - fl[my * MW + Math.max(0, mx - 1)];
      const gy = fl[Math.max(0, my - 1) * MW + mx] - fl[Math.min(MH - 1, my + 1) * MW + mx];
      const gl = Math.hypot(gx, gy);
      const i = (my * MW + mx) * 2;
      if (gl > 0) {
        normal[i] = Math.round(((-gx / gl) * 0.5 + 0.5) * 255);
        normal[i + 1] = Math.round(((-gy / gl) * 0.5 + 0.5) * 255);
      }
    }
  }
  return { piece, normal };
}

/*
  The word KAGU as the same kind of slab: bold serif, one solid piece per letter
  (alternating the bright and the mid tone, like the mark's wing and ribbon),
  centred in the same mask. Not cached until the serif has loaded, so the real
  face is used once fonts land (GlAsciiField rebuilds then).
*/
export const WORD = "KAGU";
export function wordMask() {
  if (wordCache) return wordCache;
  const cv = document.createElement("canvas");
  cv.width = MW;
  cv.height = MH;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const piece = new Uint8Array(MW * MH);
  if (!ctx) return { piece, normal: new Uint8Array(MW * MH * 2).fill(128) };
  // --serif can hold var(...) references, so resolve it the way the browser does: through a real element
  const probe = document.createElement("span");
  probe.style.fontFamily = "var(--serif)";
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  (document.querySelector(".site") ?? document.body).appendChild(probe); // --serif lives on .site
  const resolved = getComputedStyle(probe).fontFamily;
  probe.remove();
  const family = resolved || '"Iowan Old Style", Georgia, serif';
  const fontOf = (px: number) => `700 ${px}px ${family}`;
  const loaded = document.fonts ? document.fonts.check(fontOf(100)) : true;
  if (!loaded) void document.fonts.load(fontOf(100)); // ask for it now; the field rebuilds when fonts land
  // fit the word to ~96% of the mask width
  ctx.font = fontOf(200);
  const gap = 0.02; // extra tracking, em
  const adv = Array.from(WORD).map((c) => ctx.measureText(c).width);
  const total200 = adv.reduce((a, b) => a + b, 0) + gap * 200 * (WORD.length - 1);
  const px = (200 * MW * 0.96) / total200;
  ctx.font = fontOf(px);
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText("K");
  const capH = m.actualBoundingBoxAscent;
  const baseline = MH / 2 + capH / 2;
  const cov = new Float32Array(MW * MH);
  let x = (MW - (total200 * px) / 200) / 2;
  Array.from(WORD).forEach((c, i) => {
    ctx.clearRect(0, 0, MW, MH);
    ctx.fillStyle = "#fff";
    ctx.fillText(c, x, baseline);
    const d = ctx.getImageData(0, 0, MW, MH).data;
    for (let j = 0; j < MW * MH; j++) {
      const a = d[j * 4 + 3];
      if (a > cov[j] * 255) cov[j] = a / 255;
      if (a >= 128) piece[j] = i % 2 === 0 ? 3 : 1;
    }
    x += ((adv[i] / 200) * px) + gap * px;
  });
  const out = finish(piece, cov);
  if (loaded) wordCache = out;
  return out;
}
