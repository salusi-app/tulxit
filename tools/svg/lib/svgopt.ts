// Pengoptimal SVG konservatif (bukan SVGO): tokenizer XML kecil + beberapa transformasi aman.
// Tanpa DOMParser supaya bisa diuji di Node dan jalan di Web Worker bila perlu.
export interface SvgOptions {
  precision: number; removeComments: boolean; removeMetadata: boolean; removeTitleDesc: boolean; removeScripts: boolean;
  removeUnusedIds: boolean; minifyColors: boolean; collapseGroups: boolean; responsive: boolean; minifyStyles: boolean;
}
export const DEFAULT_OPTS: SvgOptions = { precision: 3, removeComments: true, removeMetadata: true, removeTitleDesc: false, removeScripts: false, removeUnusedIds: true, minifyColors: true, collapseGroups: true, responsive: false, minifyStyles: true };
export interface SvgResult { svg: string; before: number; after: number; warnings: SvgWarning[] }
export type SvgWarning = { code: 'script' | 'externalRef' | 'foreignObject' | 'events'; detail?: string };

type Node = El | { t: 'text'; v: string } | { t: 'cdata'; v: string } | { t: 'comment'; v: string } | { t: 'raw'; v: string };
interface El { t: 'el'; name: string; attrs: [string, string][]; kids: Node[]; self: boolean }

const TAG = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE(?:[^>\[]|\[[\s\S]*?\])*>|<\/?[A-Za-z_][^\s>\/]*(?:"[^"]*"|'[^']*'|[^>"'])*>/g;
const ATTR = /([^\s=\/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const VOID = new Set<string>();

export function parseXml(src: string): Node[] {
  const root: El = { t: 'el', name: '#root', attrs: [], kids: [], self: false };
  const stack: El[] = [root];
  let last = 0, m: RegExpExecArray | null;
  TAG.lastIndex = 0;
  const text = (s: string) => { if (s) stack[stack.length - 1].kids.push({ t: 'text', v: s }); };
  while ((m = TAG.exec(src))) {
    text(src.slice(last, m.index)); last = TAG.lastIndex;
    const tok = m[0], cur = stack[stack.length - 1];
    if (tok.startsWith('<!--')) cur.kids.push({ t: 'comment', v: tok });
    else if (tok.startsWith('<![CDATA[')) cur.kids.push({ t: 'cdata', v: tok });
    else if (tok.startsWith('<?') || tok.startsWith('<!')) cur.kids.push({ t: 'raw', v: tok });
    else if (tok.startsWith('</')) {
      const name = tok.slice(2, -1).trim();
      const top = stack[stack.length - 1];
      if (stack.length < 2 || top.name !== name) throw new Error(stack.length < 2 ? `SVG tidak valid: tag penutup </${name}> tidak punya pasangan.` : `SVG tidak valid: tag <${top.name}> belum ditutup sebelum </${name}>.`);
      stack.pop();
    } else {
      const self = tok.endsWith('/>'), inner = tok.slice(1, self ? -2 : -1);
      const nm = /^[^\s\/]+/.exec(inner)![0];
      const attrs: [string, string][] = [];
      const rest = inner.slice(nm.length);
      ATTR.lastIndex = 0; let a: RegExpExecArray | null;
      while ((a = ATTR.exec(rest))) { if (a[1] === '/') continue; attrs.push([a[1], a[2] ?? a[3] ?? a[4] ?? '']); }
      const el: El = { t: 'el', name: nm, attrs, kids: [], self };
      cur.kids.push(el);
      if (!self && !VOID.has(nm)) stack.push(el);
    }
  }
  text(src.slice(last));
  if (stack.length > 1) throw new Error(`SVG tidak valid: tag <${stack[stack.length - 1].name}> belum ditutup.`);
  return root.kids;
}

const isEditorName = (n: string) => /^(inkscape|sodipodi|sketch|serif|rdf|cc|dc|i|adobe|illustrator):/i.test(n);
const isEditorAttr = (n: string) => isEditorName(n) || /^xmlns:(inkscape|sodipodi|sketch|serif|rdf|cc|dc|i|adobe|illustrator|ns\d*)$/i.test(n);
const esc = (s: string) => s.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// ---------- angka & warna ----------
export function fmtNumber(tok: string, precision: number): string {
  if (!/[.eE]/.test(tok)) return tok;
  const n = Number(tok);
  if (!Number.isFinite(n)) return tok;
  let s = n.toFixed(Math.min(8, Math.max(0, precision)));
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  if (s === '-0' || s === '') s = '0';
  return s.replace(/^(-?)0\./, '$1.');
}
const NUM = /-?(?:\d+\.\d*|\.\d+|\d+)(?:[eE][-+]?\d+)?/g;
export const roundNumbers = (v: string, precision: number) => v.replace(NUM, (t) => fmtNumber(t, precision));

export function minifyColor(v: string): string {
  const s = v.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(s)) {
    const h = s.toLowerCase();
    return /^#(.)\1(.)\2(.)\3$/.test(h) ? `#${h[1]}${h[3]}${h[5]}` : h;
  }
  if (/^#[0-9a-fA-F]{3}$/.test(s)) return s.toLowerCase();
  const rgb = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(s);
  if (rgb) { const h = '#' + rgb.slice(1).map((x) => Math.min(255, Number(x)).toString(16).padStart(2, '0')).join(''); return minifyColor(h); }
  return s;
}
const COLOR_ATTRS = new Set(['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'color']);
const NUMERIC_ATTRS = new Set(['x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2', 'fx', 'fy', 'd', 'points', 'viewBox', 'transform', 'gradientTransform', 'patternTransform', 'stroke-width', 'stroke-miterlimit', 'stroke-dashoffset', 'stroke-dasharray', 'opacity', 'fill-opacity', 'stroke-opacity', 'stop-opacity', 'offset', 'stdDeviation', 'font-size', 'dx', 'dy', 'k1', 'k2', 'k3', 'k4', 'values', 'viewbox']);
const DROP_ATTRS = new Set(['version', 'baseProfile', 'xml:space', 'enable-background', 'xmlns:xlink-unused']);

function minifyStyleAttr(v: string, o: SvgOptions): string {
  return v.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
    const i = d.indexOf(':'); if (i < 0) return d;
    const k = d.slice(0, i).trim(), val = d.slice(i + 1).trim();
    const nv = COLOR_ATTRS.has(k) && o.minifyColors ? minifyColor(val) : /^(?:d|stroke-width|opacity|fill-opacity|stroke-opacity|stroke-dasharray|stroke-dashoffset|font-size|stroke-miterlimit)$/.test(k) ? roundNumbers(val, o.precision) : val;
    return `${k}:${nv}`;
  }).join(';');
}
function minifyCss(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};:,>])\s*/g, '$1').replace(/;}/g, '}').trim();
}

// ---------- referensi id ----------
function collectRefs(nodes: Node[], refs: Set<string>) {
  for (const n of nodes) {
    if (n.t === 'el') {
      for (const [k, v] of n.attrs) {
        for (const m of v.matchAll(/url\(\s*['"]?#([^)'"\s]+)/g)) refs.add(m[1]);
        if (/(^|:)href$/.test(k) && v.startsWith('#')) refs.add(v.slice(1));
        if (/^(begin|end)$/.test(k)) for (const m of v.matchAll(/([A-Za-z_][\w.-]*)\./g)) refs.add(m[1]);
      }
      collectRefs(n.kids, refs);
    } else if (n.t === 'text' || n.t === 'cdata') {
      for (const m of n.v.matchAll(/#([A-Za-z_][\w-]*)/g)) refs.add(m[1]);
      for (const m of n.v.matchAll(/url\(\s*['"]?#([^)'"\s]+)/g)) refs.add(m[1]);
    }
  }
}

// ---------- transformasi ----------
function walk(nodes: Node[], o: SvgOptions, refs: Set<string>, warn: SvgWarning[], inText: boolean): Node[] {
  const out: Node[] = [];
  for (const n of nodes) {
    if (n.t === 'comment') { if (!o.removeComments) out.push(n); continue; }
    if (n.t === 'raw') { if (!/^<(\?xml|!DOCTYPE)/i.test(n.v) || !o.removeMetadata) out.push(n); continue; }
    if (n.t === 'text') {
      if (inText) { out.push(n); continue; }
      const v = n.v.replace(/\s+/g, ' ');
      if (v.trim()) out.push({ t: 'text', v: v.trim() });
      continue;
    }
    if (n.t === 'cdata') { out.push(n); continue; }
    const name = n.name;
    if (o.removeMetadata && (name === 'metadata' || isEditorName(name))) continue;
    if (o.removeTitleDesc && (name === 'title' || name === 'desc')) continue;
    if (name === 'script') { warn.push({ code: 'script' }); if (o.removeScripts) continue; }
    if (name === 'foreignObject') warn.push({ code: 'foreignObject' });
    const attrs: [string, string][] = [];
    for (const [k0, v0] of n.attrs) {
      const k = k0;
      if (o.removeMetadata && (isEditorAttr(k) || DROP_ATTRS.has(k))) continue;
      if (/^on[a-z]+$/i.test(k)) { warn.push({ code: 'events', detail: k }); if (o.removeScripts) continue; }
      if (k === 'id' && o.removeUnusedIds && !refs.has(v0)) continue;
      if (/(^|:)href$/.test(k) && /^(https?:)?\/\//i.test(v0)) warn.push({ code: 'externalRef', detail: v0.slice(0, 60) });
      let v = v0;
      if (k === 'style') { if (o.minifyStyles) v = minifyStyleAttr(v, o); if (!v) continue; }
      else if (COLOR_ATTRS.has(k) && o.minifyColors) v = minifyColor(v);
      else if (NUMERIC_ATTRS.has(k)) v = roundNumbers(v, o.precision).replace(/\s+/g, ' ').trim();
      attrs.push([k, v]);
    }
    const isText = inText || name === 'text' || name === 'tspan' || name === 'textPath' || name === 'pre';
    let kids: Node[];
    if (name === 'style') kids = n.kids.map((k) => (k.t === 'text' ? { t: 'text' as const, v: o.minifyStyles ? minifyCss(k.v) : k.v } : k)).filter((k) => !(k.t === 'text' && !k.v));
    else if (name === 'script') kids = n.kids;
    else kids = walk(n.kids, o, refs, warn, isText);
    out.push({ ...n, attrs, kids });
  }
  // gabungkan: hapus/angkat <g> tanpa atribut
  if (!o.collapseGroups) return out;
  const res: Node[] = [];
  for (const n of out) {
    if (n.t === 'el' && n.name === 'g' && !n.attrs.length) { res.push(...n.kids); continue; }
    res.push(n);
  }
  return res;
}

function serialize(nodes: Node[]): string {
  return nodes.map((n) => {
    if (n.t === 'text') return n.v.replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;').replace(/</g, '&lt;');
    if (n.t !== 'el') return n.v;
    const a = n.attrs.map(([k, v]) => ` ${k}="${esc(v)}"`).join('');
    return n.kids.length ? `<${n.name}${a}>${serialize(n.kids)}</${n.name}>` : `<${n.name}${a}/>`;
  }).join('');
}

export function optimizeSvg(src: string, opts: Partial<SvgOptions> = {}): SvgResult {
  const o = { ...DEFAULT_OPTS, ...opts };
  const text = src.replace(/^\uFEFF/, '');
  if (!text.trim()) throw new Error('Masukkan kode SVG.');
  const tree = parseXml(text);
  const roots = tree.filter((n) => n.t === 'el') as El[];
  if (roots.length !== 1 || roots[0].name.toLowerCase() !== 'svg') throw new Error('Bukan SVG: elemen akar harus tepat satu <svg>.');
  const refs = new Set<string>();
  collectRefs(tree, refs);
  const warn: SvgWarning[] = [];
  let out = walk(tree, o, refs, warn, false);
  if (o.responsive) {
    const svg = out.find((n) => n.t === 'el' && n.name === 'svg') as El | undefined;
    if (svg && svg.attrs.some(([k]) => k === 'viewBox')) svg.attrs = svg.attrs.filter(([k]) => k !== 'width' && k !== 'height');
  }
  const svg = serialize(out).trim();
  const seen = new Set<string>();
  return { svg, before: new TextEncoder().encode(text).length, after: new TextEncoder().encode(svg).length, warnings: warn.filter((w) => { const k = w.code + (w.detail ?? ''); if (seen.has(k)) return false; seen.add(k); return true; }) };
}

export interface SvgInfo { width: number | null; height: number | null; viewBox: string | null; elements: number }
export function svgInfo(src: string): SvgInfo | null {
  try {
    const tree = parseXml(src);
    const root = tree.find((n) => n.t === 'el' && n.name.toLowerCase() === 'svg') as El | undefined;
    if (!root) return null;
    const get = (k: string) => root.attrs.find(([x]) => x === k)?.[1] ?? null;
    const dim = (v: string | null) => { const m = v && /^\s*([\d.]+)\s*(px)?\s*$/.exec(v); return m ? Number(m[1]) : null; };
    let count = 0; const c = (ns: Node[]) => ns.forEach((n) => { if (n.t === 'el') { count++; c(n.kids); } }); c(root.kids);
    return { width: dim(get('width')), height: dim(get('height')), viewBox: get('viewBox'), elements: count };
  } catch { return null; }
}

export const encodeUri = (svg: string) => 'data:image/svg+xml,' + svg.replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/\s+/g, ' ');
export const toBase64Uri = (svg: string) => { const b = new TextEncoder().encode(svg); let s = ''; b.forEach((x) => (s += String.fromCharCode(x))); return 'data:image/svg+xml;base64,' + btoa(s); };
export const cssBackground = (svg: string) => `background-image: url("${encodeUri(svg)}");`;
export const formatBytes = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(n < 10240 ? 2 : 1)} KB`);
