// Renderer SVG untuk Codesnap. Posisi tiap token dihitung dari kolom (lebar karakter = 0,6 x ukuran font), jadi hasilnya
// presisi untuk font monospace umum; font dengan lebar lain bisa bergeser sedikit di ujung baris yang panjang.
import { detectLang, resolveLang, tokenize, type TokType } from './highlight';
import { BACKGROUNDS, getTheme } from './themes';

export type Chrome = 'mac' | 'windows' | 'none';
export type BgKind = 'gradient' | 'solid' | 'transparent';
export interface Opts {
  lang: string; theme: string; padding: number; radius: number; shadow: boolean;
  bgKind: BgKind; bgPreset: string; bgColor: string; chrome: Chrome; title: string;
  lineNumbers: boolean; highlight: string; fontSize: number; tabSize: number; startLine: number;
}
export const DEFAULTS: Opts = { lang: 'auto', theme: 'one-dark', padding: 48, radius: 12, shadow: true, bgKind: 'gradient', bgPreset: 'sunset', bgColor: '#7c3aed', chrome: 'mac', title: '', lineNumbers: false, highlight: '', fontSize: 14, tabSize: 2, startLine: 1 };
export const MAX_LINES = 400, MAX_COLS = 240;
export const FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', monospace";

const clamp = (n: unknown, lo: number, hi: number, d: number) => (typeof n === 'number' && isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d);
const HEX = /^#[0-9a-fA-F]{6}$/;
/** Membersihkan opsi dari sumber tak tepercaya (localStorage, URL hash): nilai tak valid diganti default. */
export function normalizeOpts(o: unknown): Opts {
  const r = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>; const d = DEFAULTS;
  const str = (k: string, max: number) => (typeof r[k] === 'string' ? (r[k] as string).slice(0, max) : (d as unknown as Record<string, string>)[k]);
  return {
    lang: typeof r.lang === 'string' && /^[\w+#.-]{1,20}$/.test(r.lang) ? r.lang : d.lang,
    theme: getTheme(String(r.theme)).id === String(r.theme) ? String(r.theme) : d.theme,
    padding: clamp(r.padding, 0, 128, d.padding), radius: clamp(r.radius, 0, 40, d.radius), shadow: typeof r.shadow === 'boolean' ? r.shadow : d.shadow,
    bgKind: r.bgKind === 'solid' || r.bgKind === 'transparent' || r.bgKind === 'gradient' ? r.bgKind : d.bgKind,
    bgPreset: BACKGROUNDS.some((b) => b.id === r.bgPreset) ? String(r.bgPreset) : d.bgPreset,
    bgColor: HEX.test(String(r.bgColor)) ? String(r.bgColor) : d.bgColor,
    chrome: r.chrome === 'mac' || r.chrome === 'windows' || r.chrome === 'none' ? r.chrome : d.chrome,
    title: str('title', 80), lineNumbers: typeof r.lineNumbers === 'boolean' ? r.lineNumbers : d.lineNumbers, highlight: str('highlight', 80),
    fontSize: clamp(r.fontSize, 10, 28, d.fontSize), tabSize: [2, 4, 8].includes(r.tabSize as number) ? (r.tabSize as number) : d.tabSize, startLine: clamp(r.startLine, 1, 99999, d.startLine),
  };
}

export const esc = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Lebar sel: karakter lebar (CJK, emoji) = 2 kolom, karakter gabungan = 0. */
export function cellWidth(ch: string): number {
  const c = ch.codePointAt(0)!;
  if (c === 0x200d || (c >= 0x300 && c <= 0x36f) || (c >= 0xfe00 && c <= 0xfe0f)) return 0;
  if ((c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe6f) || (c >= 0xff00 && c <= 0xff60) || (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x1f300 && c <= 0x1faff)) return 2;
  return 1;
}

/** "1,3-5" -> {1,3,4,5}. Bagian tak valid diabaikan; rentang dibatasi 5000 angka. */
export function parseLines(spec: string): Set<number> {
  const out = new Set<number>();
  for (const part of spec.split(',')) {
    const m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part); if (!m) continue;
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    for (let i = Math.min(a, b); i <= Math.max(a, b) && out.size < 5000; i++) out.add(i);
  }
  return out;
}

export function mix(hex: string, other: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = p(hex), b = p(other);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export interface Snap { svg: string; lang: string; lines: number; cols: number }

export function renderSnap(code: string, optsIn: Partial<Opts> = {}): Snap {
  const o = normalizeOpts({ ...DEFAULTS, ...optsIn });
  const th = getTheme(o.theme);
  const lang = o.lang === 'auto' ? detectLang(code) : resolveLang(o.lang).id;
  const toks = tokenize(code.replace(/\n+$/, ''), lang);
  if (toks.length > MAX_LINES) throw new Error(`Terlalu banyak baris (${toks.length}); maksimal ${MAX_LINES}.`);
  // Ekspansi tab dan hitung kolom tiap token.
  let cols = 0;
  const rows = toks.map((line) => {
    let col = 0; const cells: { t: TokType; s: string; x: number }[] = [];
    for (const tk of line) {
      let s = ''; const x = col;
      for (const ch of tk.s) { if (ch === '\t') { const n = o.tabSize - (col % o.tabSize); s += ' '.repeat(n); col += n; } else { s += ch; col += cellWidth(ch); } }
      if (s.trim()) cells.push({ t: tk.t, s, x });
    }
    cols = Math.max(cols, col); return cells;
  });
  if (cols > MAX_COLS) throw new Error(`Baris terlalu panjang (${cols} kolom); maksimal ${MAX_COLS}.`);

  const fs = o.fontSize, cw = fs * 0.6, lh = Math.round(fs * 1.6);
  const chromeH = o.chrome === 'none' ? 0 : 40;
  const lastNo = o.startLine + rows.length - 1;
  const gutter = o.lineNumbers ? (String(lastNo).length + 2) * cw : 0;
  const px = 22, py = 18;
  const titleW = o.title ? o.title.length * fs * 0.6 * 0.95 + 160 : 0;
  const ww = Math.max(260, Math.ceil(cols * cw + gutter + px * 2), Math.ceil(titleW));
  const wh = chromeH + py * 2 + rows.length * lh;
  const W = ww + o.padding * 2, H = wh + o.padding * 2;
  const hl = parseLines(o.highlight);
  const barBg = mix(th.bg, th.dark ? '#ffffff' : '#000000', 0.07);

  let defs = '', bg = '';
  if (o.bgKind === 'gradient') {
    const g = BACKGROUNDS.find((b) => b.id === o.bgPreset)!;
    defs += `<linearGradient id="cs-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g.a}"/><stop offset="1" stop-color="${g.b}"/></linearGradient>`;
    bg = `<rect width="${W}" height="${H}" fill="url(#cs-bg)"/>`;
  } else if (o.bgKind === 'solid') bg = `<rect width="${W}" height="${H}" fill="${o.bgColor}"/>`;
  if (o.shadow) defs += `<filter id="cs-sh" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="${Math.round(o.padding / 2.2)}" stdDeviation="${Math.max(4, Math.round(o.padding / 2.4))}" flood-color="#000" flood-opacity="${th.dark ? 0.55 : 0.3}"/></filter>`;
  defs += `<clipPath id="cs-w"><rect width="${ww}" height="${wh}" rx="${o.radius}"/></clipPath>`;

  let chrome = '';
  if (o.chrome === 'mac') {
    chrome = `<rect width="${ww}" height="${chromeH}" fill="${barBg}"/><circle cx="22" cy="20" r="6" fill="#ff5f56"/><circle cx="42" cy="20" r="6" fill="#ffbd2e"/><circle cx="62" cy="20" r="6" fill="#27c93f"/>`;
    if (o.title) chrome += `<text x="${ww / 2}" y="25" text-anchor="middle" font-size="13" font-family="Inter, system-ui, sans-serif" fill="${th.c.comment}">${esc(o.title)}</text>`;
  } else if (o.chrome === 'windows') {
    const s = th.c.comment;
    chrome = `<rect width="${ww}" height="${chromeH}" fill="${barBg}"/>`;
    if (o.title) chrome += `<text x="16" y="25" font-size="13" font-family="Inter, system-ui, sans-serif" fill="${th.c.comment}">${esc(o.title)}</text>`;
    chrome += `<path d="M${ww - 112},20 h12 M${ww - 70},14.5 h11 v11 h-11 z M${ww - 28},14 l11,12 M${ww - 17},14 l-11,12" fill="none" stroke="${s}" stroke-width="1.4"/>`;
  }

  let body = '';
  rows.forEach((cells, i) => {
    const no = o.startLine + i, top = chromeH + py + i * lh, base = top + Math.round((lh + fs * 0.7) / 2);
    if (hl.has(no)) body += `<rect x="0" y="${top}" width="${ww}" height="${lh}" fill="${th.fg}" fill-opacity="0.11"/><rect x="0" y="${top}" width="3" height="${lh}" fill="${th.c.keyword}"/>`;
    if (o.lineNumbers) body += `<text x="${px + gutter - cw}" y="${base}" text-anchor="end" fill="${th.c.comment}" fill-opacity="0.8">${no}</text>`;
    if (cells.length) body += `<text y="${base}">` + cells.map((c) => `<tspan x="${(px + gutter + c.x * cw).toFixed(2)}" fill="${c.t === 'text' ? th.fg : th.c[c.t]}">${esc(c.s)}</tspan>`).join('') + '</text>';
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${bg}`
    + `<g transform="translate(${o.padding},${o.padding})"><g${o.shadow ? ' filter="url(#cs-sh)"' : ''}><rect width="${ww}" height="${wh}" rx="${o.radius}" fill="${th.bg}"/></g>`
    + `<g clip-path="url(#cs-w)">${chrome}<g font-family="${FONT.replace(/'/g, '&quot;')}" font-size="${fs}" style="white-space:pre" xml:space="preserve">${body}</g></g></g></svg>`;
  return { svg, lang, lines: rows.length, cols };
}
