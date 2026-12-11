// Warna: parsing, konversi (sRGB, HSL, HSV, HWB, OKLab/OKLCH), kontras WCAG, palet. Tanpa dependensi.
import { NAMED } from './names';

export interface RGBA { r: number; g: number; b: number; a: number } // r,g,b 0..255 (bisa pecahan), a 0..1
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
const round = (n: number, d = 0) => { const f = 10 ** d; return Math.round(n * f) / f; };

// ---------- Parsing ----------
const num = (s: string) => parseFloat(s);
function chan(s: string, scale: number): number { return s.endsWith('%') ? (num(s) / 100) * scale : num(s); }
function hue(s: string): number {
  const m = /^(-?[\d.]+)(deg|rad|grad|turn)?$/.exec(s); if (!m) return NaN;
  const v = num(m[1]); const u = m[2] ?? 'deg';
  return (((u === 'rad' ? (v * 180) / Math.PI : u === 'grad' ? v * 0.9 : u === 'turn' ? v * 360 : v) % 360) + 360) % 360;
}
function alpha(s: string | undefined): number { if (s === undefined) return 1; const v = s.endsWith('%') ? num(s) / 100 : num(s); return clamp(v, 0, 1); }

export function parseColor(input: string): RGBA | null {
  const s = input.trim().toLowerCase();
  if (!s) return null;
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (NAMED[s]) return parseColor(NAMED[s]);
  let m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(s);
  if (m && (s.startsWith('#') || /^[0-9a-f]{6}([0-9a-f]{2})?$/.test(s))) {
    let h = m[1]; if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  m = /^(rgba?|hsla?|hwb|oklch|oklab)\(\s*([^)]*)\)$/.exec(s);
  if (!m) return null;
  const fn = m[1].replace(/a$/, '') === 'rgb' || m[1] === 'rgb' ? 'rgb' : m[1].startsWith('hsl') ? 'hsl' : m[1];
  const parts = m[2].replace(/\s*\/\s*/g, ' / ').split(/[\s,]+/).filter(Boolean);
  let a: string | undefined;
  const slash = parts.indexOf('/');
  if (slash >= 0) { a = parts[slash + 1]; parts.splice(slash); } else if (parts.length === 4) a = parts.pop();
  if (parts.length !== 3) return null;
  const al = alpha(a);
  if (Number.isNaN(al)) return null;
  if (fn === 'rgb') {
    const [r, g, b] = parts.map((p) => chan(p, 255));
    return [r, g, b].some(Number.isNaN) ? null : { r: clamp(r, 0, 255), g: clamp(g, 0, 255), b: clamp(b, 0, 255), a: al };
  }
  if (fn === 'hsl' || fn === 'hwb') {
    const h = hue(parts[0]), x = chan(parts[1], 100), y = chan(parts[2], 100);
    if ([h, x, y].some(Number.isNaN)) return null;
    const rgb = fn === 'hsl' ? hslToRgb(h, clamp(x, 0, 100), clamp(y, 0, 100)) : hwbToRgb(h, clamp(x, 0, 100), clamp(y, 0, 100));
    return { ...rgb, a: al };
  }
  if (fn === 'oklch' || fn === 'oklab') {
    const L = chan(parts[0], 1);
    if (Number.isNaN(L)) return null;
    let A: number, B: number;
    if (fn === 'oklch') { const c = chan(parts[1], 0.4), h = hue(parts[2]); if (Number.isNaN(c) || Number.isNaN(h)) return null; A = c * Math.cos((h * Math.PI) / 180); B = c * Math.sin((h * Math.PI) / 180); }
    else { A = chan(parts[1], 0.4); B = chan(parts[2], 0.4); if (Number.isNaN(A) || Number.isNaN(B)) return null; }
    return { ...oklabToRgb(clamp(L, 0, 1), A, B), a: al };
  }
  return null;
}

// ---------- Konversi ----------
export function rgbToHsl({ r, g, b }: RGBA): { h: number; s: number; l: number } {
  const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn, l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: s * 100, l: l * 100 };
}
export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const S = s / 100, L = l / 100, k = (n: number) => (n + h / 30) % 12, a = S * Math.min(L, 1 - L);
  const f = (n: number) => (L - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))) * 255;
  return { r: f(0), g: f(8), b: f(4) };
}
export function rgbToHsv({ r, g, b }: RGBA) { const { h } = rgbToHsl({ r, g, b, a: 1 }); const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255; return { h, s: mx === 0 ? 0 : ((mx - mn) / mx) * 100, v: mx * 100 }; }
export function rgbToHwb(c: RGBA) { const { h } = rgbToHsl(c); return { h, w: (Math.min(c.r, c.g, c.b) / 255) * 100, b: (1 - Math.max(c.r, c.g, c.b) / 255) * 100 }; }
export function hwbToRgb(h: number, w: number, bl: number) {
  if (w + bl >= 100) { const g = (w / (w + bl)) * 255; return { r: g, g, b: g }; }
  const rgb = hslToRgb(h, 100, 50), f = (c: number) => (c / 255) * (1 - w / 100 - bl / 100) * 255 + (w / 100) * 255;
  return { r: f(rgb.r), g: f(rgb.g), b: f(rgb.b) };
}

const toLin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const toGam = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export function rgbToOklab({ r, g, b }: RGBA) {
  const R = toLin(r), G = toLin(g), B = toLin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s };
}
export function oklabToRgb(L: number, A: number, B: number) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const f = (v: number) => clamp(toGam(Math.max(0, v)), 0, 255);
  return { r: f(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), g: f(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), b: f(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s) };
}
export function rgbToOklch(c: RGBA) { const { L, A, B } = rgbToOklab(c); const C = Math.hypot(A, B); return { L, C, h: C < 1e-4 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 }; }
export const oklchToRgb = (L: number, C: number, h: number) => oklabToRgb(L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180));

// ---------- Format keluaran ----------
const hex2 = (n: number) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0');
export const toHex = (c: RGBA, withAlpha = c.a < 1) => `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}${withAlpha ? hex2(c.a * 255) : ''}`;
const A = (c: RGBA) => (c.a < 1 ? ` / ${round(c.a, 3)}` : '');
export function formats(c: RGBA): { label: string; value: string }[] {
  const hsl = rgbToHsl(c), hsv = rgbToHsv(c), hwb = rgbToHwb(c), ok = rgbToOklch(c);
  return [
    { label: 'HEX', value: toHex(c) },
    { label: 'RGB', value: `rgb(${round(c.r)} ${round(c.g)} ${round(c.b)}${A(c)})` },
    { label: 'HSL', value: `hsl(${round(hsl.h)} ${round(hsl.s)}% ${round(hsl.l)}%${A(c)})` },
    { label: 'HSV', value: `hsv(${round(hsv.h)}, ${round(hsv.s)}%, ${round(hsv.v)}%)` },
    { label: 'HWB', value: `hwb(${round(hwb.h)} ${round(hwb.w)}% ${round(hwb.b)}%${A(c)})` },
    { label: 'OKLCH', value: `oklch(${round(ok.L, 4)} ${round(ok.C, 4)} ${round(ok.h, 2)}${A(c)})` },
  ];
}
export function nearestName(c: RGBA): { name: string; exact: boolean } {
  let best = '', bd = Infinity; const o = rgbToOklab(c);
  for (const [n, h] of Object.entries(NAMED)) { const p = rgbToOklab(parseColor(h)!); const d = (p.L - o.L) ** 2 + (p.A - o.A) ** 2 + (p.B - o.B) ** 2; if (d < bd) { bd = d; best = n; } }
  return { name: best, exact: bd < 1e-8 };
}

// ---------- Kontras WCAG 2.x ----------
export function luminance({ r, g, b }: RGBA): number { return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b); }
/** Komposit warna semi-transparan di atas latar. */
export const over = (fg: RGBA, bg: RGBA): RGBA => { const a = fg.a + bg.a * (1 - fg.a) || 1; const mix = (x: number, y: number) => (x * fg.a + y * bg.a * (1 - fg.a)) / a; return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a }; };
export function contrast(fg: RGBA, bg: RGBA): number {
  const top = bg.a < 1 ? over(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg; // latar tembus pandang dianggap di atas putih
  const f = fg.a < 1 ? over(fg, top) : fg;
  const [hi, lo] = [luminance(f), luminance(top)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
export interface Verdict { ratio: number; aaNormal: boolean; aaLarge: boolean; aaaNormal: boolean; aaaLarge: boolean; ui: boolean }
export const wcag = (fg: RGBA, bg: RGBA): Verdict => { const ratio = contrast(fg, bg); return { ratio, aaNormal: ratio >= 4.5, aaLarge: ratio >= 3, aaaNormal: ratio >= 7, aaaLarge: ratio >= 4.5, ui: ratio >= 3 }; };

/** Ubah kecerahan (OKLCH) foreground seminimal mungkin sampai kontras ≥ target; null bila mustahil. */
export function fixContrast(fg: RGBA, bg: RGBA, target = 4.5): RGBA | null {
  if (contrast(fg, bg) >= target) return fg;
  const { C, h } = rgbToOklch(fg), L0 = rgbToOklch(fg).L;
  let best: RGBA | null = null, bestD = Infinity;
  for (const dir of [1, -1]) {
    let lo = 0, hi = 1; // cari L terdekat ke L0 pada arah dir yang memenuhi target
    const end = dir === 1 ? 1 : 0;
    // dibulatkan ke 8-bit: yang dievaluasi adalah warna yang benar-benar bisa dipakai (HEX), bukan nilai pecahan
    const make = (L: number): RGBA => { const c = oklchToRgb(L, C, h); return { r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b), a: fg.a }; };
    if (contrast(make(end), bg) < target) continue;
    let a = L0, b = end;
    for (let i = 0; i < 30; i++) { const mid = (a + b) / 2; if (contrast(make(mid), bg) >= target) b = mid; else a = mid; }
    void lo; void hi;
    const cand = make(b), d = Math.abs(b - L0);
    if (d < bestD) { bestD = d; best = cand; }
  }
  return best;
}

// ---------- Palet ----------
const rot = (c: RGBA, deg: number): RGBA => { const { h, s, l } = rgbToHsl(c); return { ...hslToRgb((h + deg + 360) % 360, s, l), a: c.a }; };
export type Scheme = 'complementary' | 'analogous' | 'triadic' | 'tetradic' | 'split' | 'monochrome';
export const SCHEMES: { id: Scheme; label: string }[] = [{ id: 'complementary', label: 'Komplementer' }, { id: 'analogous', label: 'Analogus' }, { id: 'triadic', label: 'Triadik' }, { id: 'tetradic', label: 'Tetradik' }, { id: 'split', label: 'Split-komplementer' }, { id: 'monochrome', label: 'Monokrom' }];
export function scheme(c: RGBA, s: Scheme): RGBA[] {
  switch (s) {
    case 'complementary': return [c, rot(c, 180)];
    case 'analogous': return [rot(c, -30), c, rot(c, 30)];
    case 'triadic': return [c, rot(c, 120), rot(c, 240)];
    case 'tetradic': return [c, rot(c, 90), rot(c, 180), rot(c, 270)];
    case 'split': return [c, rot(c, 150), rot(c, 210)];
    case 'monochrome': { const { C, h } = rgbToOklch(c); return [0.95, 0.8, 0.65, 0.5, 0.35].map((L) => ({ ...oklchToRgb(L, C, h), a: c.a })); }
  }
}
/** Skala 50–950 ala Tailwind dengan kecerahan OKLCH tetap, kroma menyesuaikan agar tetap di gamut sRGB. */
export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const SCALE_L = [0.97, 0.935, 0.87, 0.79, 0.7, 0.62, 0.54, 0.46, 0.38, 0.3, 0.22];
export function tailwindScale(c: RGBA): { step: number; color: RGBA }[] {
  const { C, h } = rgbToOklch(c);
  return SCALE_STEPS.map((step, i) => {
    const L = SCALE_L[i]; let cc = C * (1 - Math.abs(L - 0.62) * 0.9);
    for (let k = 0; k < 30; k++) { const raw = oklabToRgbRaw(L, cc * Math.cos((h * Math.PI) / 180), cc * Math.sin((h * Math.PI) / 180)); if (raw.every((v) => v >= -0.5 && v <= 255.5)) break; cc *= 0.93; }
    return { step, color: { ...oklchToRgb(L, cc, h), a: 1 } };
  });
}
function oklabToRgbRaw(L: number, A_: number, B: number): number[] {
  const l = (L + 0.3963377774 * A_ + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A_ - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A_ - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(toGam);
}
export const randomColor = (): RGBA => { const b = globalThis.crypto.getRandomValues(new Uint8Array(3)); return { r: b[0], g: b[1], b: b[2], a: 1 }; };
