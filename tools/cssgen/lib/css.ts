// Pembuat deklarasi CSS (box-shadow, gradient, border-radius, glassmorphism, flex/grid).
// Semua fungsi murni: mengembalikan daftar [properti, nilai] yang dipakai untuk kode dan pratinjau langsung.
export type Decl = [string, string];

export function hexToRgb(hex: string): [number, number, number] | null {
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
const num = (n: number, d = 2) => String(Number(n.toFixed(d)));
const px = (n: number) => (n === 0 ? '0' : `${num(n)}px`);
const clamp01 = (a: number) => Math.min(1, Math.max(0, a));

/** Warna hex + alpha (0..1) → hex bila alpha 1, selain itu rgba(). */
export function colorWithAlpha(hex: string, alpha: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const a = clamp01(alpha);
  return a >= 1 ? '#' + rgb.map((x) => x.toString(16).padStart(2, '0')).join('') : `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${num(a)})`;
}

// ---------- box-shadow ----------
export interface Shadow { x: number; y: number; blur: number; spread: number; color: string; alpha: number; inset: boolean }
export const DEFAULT_SHADOW: Shadow = { x: 0, y: 8, blur: 24, spread: 0, color: '#000000', alpha: 0.18, inset: false };
export function shadowDecl(layers: Shadow[]): Decl[] {
  if (!layers.length) return [['box-shadow', 'none']];
  return [['box-shadow', layers.map((s) => `${s.inset ? 'inset ' : ''}${px(s.x)} ${px(s.y)} ${px(s.blur)} ${px(s.spread)} ${rgbaOnly(s.color, s.alpha)}`).join(', ')]];
}
const rgbaOnly = (hex: string, a: number) => { const c = hexToRgb(hex); return c ? `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${num(clamp01(a))})` : hex; };

// ---------- gradient ----------
export interface Stop { color: string; alpha: number; pos: number }
export interface Gradient { type: 'linear' | 'radial' | 'conic'; angle: number; shape: 'circle' | 'ellipse'; stops: Stop[] }
export const DEFAULT_GRADIENT: Gradient = { type: 'linear', angle: 135, shape: 'circle', stops: [{ color: '#6366f1', alpha: 1, pos: 0 }, { color: '#ec4899', alpha: 1, pos: 100 }] };
export function gradientValue(g: Gradient): string {
  const stops = [...g.stops].sort((a, b) => a.pos - b.pos).map((s) => `${colorWithAlpha(s.color, s.alpha)} ${num(s.pos)}%`).join(', ');
  if (g.type === 'linear') return `linear-gradient(${num(g.angle, 0)}deg, ${stops})`;
  if (g.type === 'radial') return `radial-gradient(${g.shape} at center, ${stops})`;
  return `conic-gradient(from ${num(g.angle, 0)}deg at center, ${stops})`;
}
export function gradientDecl(g: Gradient): Decl[] {
  const first = [...g.stops].sort((a, b) => a.pos - b.pos)[0];
  return [['background', colorWithAlpha(first?.color ?? '#000000', 1)], ['background', gradientValue(g)]];
}

// ---------- border-radius ----------
export interface Radius { tl: number; tr: number; br: number; bl: number; unit: 'px' | '%' | 'rem' }
export function radiusDecl(r: Radius): Decl[] {
  const u = (n: number) => (n === 0 ? '0' : `${num(n)}${r.unit}`);
  const { tl, tr, br, bl } = r;
  let v: string;
  if (tl === tr && tr === br && br === bl) v = u(tl);
  else if (tl === br && tr === bl) v = `${u(tl)} ${u(tr)}`;
  else if (tr === bl) v = `${u(tl)} ${u(tr)} ${u(br)}`;
  else v = `${u(tl)} ${u(tr)} ${u(br)} ${u(bl)}`;
  return [['border-radius', v]];
}

// ---------- glassmorphism ----------
export interface Glass { color: string; alpha: number; blur: number; saturate: number; borderAlpha: number; radius: number; shadow: boolean }
export const DEFAULT_GLASS: Glass = { color: '#ffffff', alpha: 0.18, blur: 14, saturate: 160, borderAlpha: 0.35, radius: 18, shadow: true };
export function glassDecl(g: Glass): Decl[] {
  const filter = `blur(${px(g.blur)}) saturate(${num(g.saturate, 0)}%)`;
  const d: Decl[] = [
    ['background', rgbaOnly(g.color, g.alpha)],
    ['backdrop-filter', filter],
    ['-webkit-backdrop-filter', filter],
    ['border-radius', px(g.radius)],
    ['border', `1px solid ${rgbaOnly('#ffffff', g.borderAlpha)}`],
  ];
  if (g.shadow) d.push(['box-shadow', '0 8px 32px rgba(0, 0, 0, 0.12)']);
  return d;
}

// ---------- flexbox / grid ----------
export interface Layout {
  mode: 'flex' | 'grid'; direction: 'row' | 'row-reverse' | 'column' | 'column-reverse'; wrap: 'nowrap' | 'wrap' | 'wrap-reverse';
  justify: string; align: string; gap: number; columns: number; autoFit: boolean; minCol: number;
}
export const DEFAULT_LAYOUT: Layout = { mode: 'flex', direction: 'row', wrap: 'wrap', justify: 'flex-start', align: 'stretch', gap: 12, columns: 3, autoFit: false, minCol: 120 };
export const JUSTIFY = ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'] as const;
export const ALIGN = ['stretch', 'flex-start', 'center', 'flex-end', 'baseline'] as const;
export function layoutDecl(l: Layout): Decl[] {
  const d: Decl[] = [['display', l.mode]];
  if (l.mode === 'flex') {
    if (l.direction !== 'row') d.push(['flex-direction', l.direction]);
    if (l.wrap !== 'nowrap') d.push(['flex-wrap', l.wrap]);
  } else d.push(['grid-template-columns', l.autoFit ? `repeat(auto-fit, minmax(${px(l.minCol)}, 1fr))` : `repeat(${Math.max(1, Math.round(l.columns))}, 1fr)`]);
  if (l.justify !== 'flex-start') d.push([l.mode === 'grid' ? 'justify-content' : 'justify-content', l.justify]);
  if (l.align !== (l.mode === 'grid' ? 'stretch' : 'stretch')) d.push(['align-items', l.align]);
  if (l.gap) d.push(['gap', px(l.gap)]);
  return d;
}

// ---------- keluaran ----------
export function toCss(selector: string, decls: Decl[], indent = '  '): string {
  return `${selector} {\n${decls.map(([k, v]) => `${indent}${k}: ${v};`).join('\n')}\n}`;
}
export function toStyle(decls: Decl[]): Record<string, string> {
  const o: Record<string, string> = {};
  for (const [k, v] of decls) o[k.replace(/^-(\w)/, (_, c: string) => c.toUpperCase()).replace(/-(\w)/g, (_, c: string) => c.toUpperCase())] = v;
  return o;
}
