// Renderer SVG untuk AST sequence diagram (lihat puml.ts). Ukuran teks diperkirakan dengan tabel lebar karakter
// (tanpa mengukur font sungguhan), jadi font yang sangat berbeda bisa membuat label sedikit lebih lebar dari kotaknya.
import type { Ast, Kind, Msg, Stmt } from './puml';
import { shade, textOn } from './colors';

export type Theme = 'light' | 'dark';
export interface RenderOpts { theme?: Theme; background?: boolean }

const TH = {
  light: { bg: '#ffffff', fg: '#0f172a', stroke: '#334155', box: '#e8eefc', life: '#94a3b8', note: '#fff8c5', noteS: '#b7a43c', frame: '#64748b', tab: '#eef0f4', bar: '#dbe4f8', div: '#f1f5f9' },
  dark: { bg: '#1e2227', fg: '#e5e7eb', stroke: '#94a3b8', box: '#2c3340', life: '#64748b', note: '#4a4426', noteS: '#8a7d2f', frame: '#7f8a9c', tab: '#2c3340', bar: '#3a4458', div: '#2c3340' },
} as const;

const FS = 13, LH = 16, M = 10;
export const esc = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const split = (s: string) => s.split('\\n');

function cw(ch: string): number {
  const c = ch.codePointAt(0)!;
  if ((c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe6f) || (c >= 0xff00 && c <= 0xff60) || (c >= 0x1f300 && c <= 0x1faff)) return 1;
  if ("il.,;:'|!`".includes(ch)) return 0.28;
  if (' ()[]{}-/\\Irtfj"'.includes(ch)) return 0.36;
  if ('mwMW@%&'.includes(ch)) return 0.88;
  if (ch >= 'A' && ch <= 'Z') return 0.68;
  if (ch >= '0' && ch <= '9') return 0.58;
  return 0.55;
}
export const textWidth = (s: string, size = FS) => { let w = 0; for (const ch of s) w += cw(ch); return Math.ceil(w * size * 1.04); };
const maxW = (ls: string[], size = FS) => ls.reduce((m, l) => Math.max(m, textWidth(l, size)), 0);

interface Frame { type: string; label: string; color?: string; y1: number; minX: number; maxX: number; divs: { y: number; label: string }[] }

export function renderSvg(ast: Ast, o: RenderOpts = {}): string {
  const th = TH[o.theme ?? 'light'];
  const P = ast.parts, n = P.length;
  if (!n) return wrap(th, o, 0, 0, 220, 60, `<text class="t" x="110" y="34" text-anchor="middle" opacity=".6">Diagram kosong</text>`);
  const idx = new Map(P.map((p, i) => [p.id, i]));
  const known = (s: Stmt) => (s.k === 'msg' ? idx.has(s.from) && idx.has(s.to) : s.k === 'note' ? s.on.every((x) => idx.has(x)) : s.k === 'activate' || s.k === 'deactivate' || s.k === 'destroy' ? idx.has(s.who) : true);
  const stmts = ast.stmts.filter(known);
  const lab = P.map((p) => split(p.label));
  const bw = lab.map((ls, i) => Math.max(P[i].kind === 'actor' ? 40 : 54, maxW(ls) + 24));
  const headH = (k: Kind, nl: number) => (k === 'actor' ? 40 + nl * LH : k === 'database' ? nl * LH + 28 : nl * LH + 16);
  const H = Math.max(...P.map((p, i) => headH(p.kind, lab[i].length)));
  const autoOn = ast.stmts.some((s) => s.k === 'autonumber');
  const numW = autoOn ? 24 : 0;

  // 1. Lebar kolom: kebutuhan jarak minimum antar-garis-hidup dari pesan, catatan, dan label.
  const gap = Array.from({ length: Math.max(0, n - 1) }, (_, i) => Math.max(bw[i] / 2 + bw[i + 1] / 2 + 24, 90));
  const reqs: [number, number, number][] = [];
  let leftExtra = 0, rightExtra = 0, minTotal = 0;
  const noteW = (t: string) => Math.max(40, maxW(split(t)) + 18);
  for (const s of stmts) {
    if (s.k === 'msg') {
      const a = idx.get(s.from)!, b = idx.get(s.to)!, w = maxW(split(s.text)) + numW;
      if (a === b) { const sw = w + 40; if (a < n - 1) reqs.push([a, a + 1, sw + 12]); else rightExtra = Math.max(rightExtra, sw); }
      else reqs.push([Math.min(a, b), Math.max(a, b), w + 30]);
    } else if (s.k === 'note') {
      const bwid = noteW(s.text) + (s.shape === 'ref' ? 12 : 0), i = idx.get(s.on[0])!;
      if (s.side === 'left') { if (i > 0) reqs.push([i - 1, i, bwid + 18]); else leftExtra = Math.max(leftExtra, bwid + 10); }
      else if (s.side === 'right') { if (i < n - 1) reqs.push([i, i + 1, bwid + 18]); else rightExtra = Math.max(rightExtra, bwid + 10); }
      else if (s.on.length === 1) { const half = bwid / 2; if (i > 0) reqs.push([i - 1, i, half + 14]); if (i < n - 1) reqs.push([i, i + 1, half + 14]); leftExtra = Math.max(leftExtra, half); rightExtra = Math.max(rightExtra, half); }
      else { const ids = s.on.map((x) => idx.get(x)!), a = Math.min(...ids), b = Math.max(...ids); if (a !== b) reqs.push([a, b, bwid - 40]); else { leftExtra = Math.max(leftExtra, bwid / 2); rightExtra = Math.max(rightExtra, bwid / 2); } }
    } else if (s.k === 'divider' || s.k === 'delay') minTotal = Math.max(minTotal, textWidth(s.text) + 60);
    else if (s.k === 'block' || s.k === 'else') minTotal = Math.max(minTotal, textWidth(s.k === 'block' ? s.type : s.label) + textWidth(s.k === 'block' ? s.label : '') + 100);
  }
  reqs.sort((x, y) => x[1] - x[0] - (y[1] - y[0]));
  for (const [a, b, w] of reqs) { let cur = 0; for (let i = a; i < b; i++) cur += gap[i]; if (cur < w) { const add = (w - cur) / (b - a); for (let i = a; i < b; i++) gap[i] += add; } }
  const cx: number[] = [Math.max(bw[0] / 2, leftExtra)];
  for (let i = 1; i < n; i++) cx.push(cx[i - 1] + gap[i - 1]);

  // 2. Susun vertikal.
  let gMin = Infinity, gMax = -Infinity;
  const gb = (a: number, b = a) => { gMin = Math.min(gMin, a, b); gMax = Math.max(gMax, a, b); };
  for (let i = 0; i < n; i++) gb(cx[i] - bw[i] / 2, cx[i] + bw[i] / 2);
  gb(cx[0] - leftExtra, cx[n - 1] + rightExtra);
  const back: string[] = [], bars: string[] = [], front: string[] = [], fills: string[] = [];
  const act: number[][] = P.map(() => []);
  const destroyY: (number | undefined)[] = P.map(() => undefined);
  const stack: Frame[] = [];
  let auto: { n: number; step: number } | null = null;
  const stroke = `stroke="${th.stroke}" stroke-width="1.2"`, st0 = stroke;
  let cy = M;
  if (ast.title) { const mid = (cx[0] + cx[n - 1]) / 2; front.push(`<text class="t b" x="${mid}" y="${cy + 14}" text-anchor="middle" font-size="15">${esc(ast.title)}</text>`); gb(mid - textWidth(ast.title, 15) / 2, mid + textWidth(ast.title, 15) / 2); cy += 30; }
  const headTop = cy;
  let lastY = headTop + H;
  cy = headTop + H + 14;

  const touch = (a: number, b = a) => { gb(a, b); for (const f of stack) { f.minX = Math.min(f.minX, a, b); f.maxX = Math.max(f.maxX, a, b); } };
  const lines = (x: number, y: number, ls: string[], anchor: string, prefix = '', extra = '') =>
    ls.map((l, i) => `<text class="t"${extra} x="${x}" y="${y + i * LH}" text-anchor="${anchor}">${i === 0 && prefix ? `<tspan class="b">${esc(prefix)}</tspan> ` : ''}${esc(l)}</text>`).join('');
  const level = (p: number) => act[p].length;
  const edge = (p: number, right: boolean) => (level(p) ? cx[p] + (level(p) - 1) * 5 + (right ? 5 : -5) : cx[p]);
  const arrowHead = (x: number, y: number, right: boolean, head: Msg['head'], col?: string) => {
    const d = right ? -1 : 1;
    const stroke = col ? `stroke="${col}" stroke-width="1.2"` : st0;
    if (head === 'filled') return `<polygon points="${x},${y} ${x + d * 9},${y - 4} ${x + d * 9},${y + 4}" fill="${col ?? th.stroke}"/>`;
    if (head === 'open') return `<path d="M${x + d * 9},${y - 4} L${x},${y} L${x + d * 9},${y + 4}" fill="none" ${stroke}/>`;
    return `<path d="M${x + d * 10},${y - 4} L${x + d * 2},${y + 4} M${x + d * 2},${y - 4} L${x + d * 10},${y + 4}" fill="none" ${stroke}/>`;
  };
  const closeBar = (p: number, y2: number) => { const y1 = act[p].pop()!; const lv = act[p].length; bars.push(`<rect x="${cx[p] + lv * 5 - 5}" y="${y1}" width="10" height="${Math.max(12, y2 - y1)}" fill="${th.bar}" ${stroke}/>`); };

  for (const s of stmts) {
    switch (s.k) {
      case 'autonumber': auto = { n: s.start, step: s.step }; break;
      case 'msg': {
        const a = idx.get(s.from)!, b = idx.get(s.to)!;
        const ls = split(s.text); const prefix = auto ? String(auto.n) : ''; if (auto) auto.n += auto.step;
        const th_ = (s.text || prefix ? ls.length * LH : 0);
        const ly = cy + (th_ ? th_ + 4 : 12);
        if (s.act === '++' || s.act === '**') act[b].push(ly);
        const dash = s.dashed ? ' stroke-dasharray="6,4"' : '';
        const mst = s.color ? `stroke="${s.color}" stroke-width="1.2"` : stroke;
        if (a === b) {
          const x1 = edge(a, true), W = 30;
          if (th_) front.push(lines(x1 + 6, cy + 12, ls, 'start', prefix));
          front.push(`<path d="M${x1},${ly} H${x1 + W} V${ly + 16} H${x1 + 1}" fill="none" ${mst}${dash}/>`, arrowHead(x1 + 1, ly + 16, false, s.head, s.color));
          touch(x1, x1 + W + 8 + maxW(ls) + (prefix ? numW : 0)); lastY = ly + 16; cy = ly + 16 + 14;
        } else {
          const right = cx[b] > cx[a]; const x1 = edge(a, right), x2 = edge(b, !right);
          if (th_) front.push(lines((x1 + x2) / 2, cy + 12, ls, 'middle', prefix));
          front.push(`<line x1="${x1}" y1="${ly}" x2="${x2}" y2="${ly}" ${mst}${dash}/>`, arrowHead(x2, ly, right, s.head, s.color));
          touch(x1, x2); lastY = ly; cy = ly + 14;
        }
        if (s.act === '--' && level(a)) closeBar(a, ly); // -- menonaktifkan pengirim (balasan)
        if (s.act === '!!') { destroyY[b] = ly; }
        break;
      }
      case 'activate': act[idx.get(s.who)!].push(lastY); break;
      case 'deactivate': { const p = idx.get(s.who)!; if (level(p)) closeBar(p, lastY); break; }
      case 'destroy': destroyY[idx.get(s.who)!] = lastY; break;
      case 'note': {
        const ls = split(s.text), bwid = noteW(s.text) + (s.shape === 'ref' ? 12 : 0), h = ls.length * LH + 12, i = idx.get(s.on[0])!;
        let x: number, w = bwid;
        if (s.side === 'left') x = cx[i] - 10 - 5 * level(i) - bwid;
        else if (s.side === 'right') x = cx[i] + 10 + 5 * level(i);
        else if (s.on.length === 1) x = cx[i] - bwid / 2;
        else { const ids = s.on.map((v) => idx.get(v)!); const a = Math.min(...ids), b = Math.max(...ids); x = cx[a] - 20; w = Math.max(bwid, cx[b] + 20 - x); }
        const nf = s.color ?? th.note, ns = s.color ? shade(s.color, 0.35) : th.noteS, nt = s.color ? ` style="fill:${textOn(s.color)}"` : '';
        if (s.shape === 'ref') front.push(`<rect x="${x}" y="${cy}" width="${w}" height="${h}" fill="${s.color ?? 'none'}" ${stroke}/><path d="M${x},${cy} h28 v12 l-5,5 h-23 z" fill="${th.tab}" ${stroke}/><text class="t b" x="${x + 14}" y="${cy + 12}" text-anchor="middle" font-size="10">ref</text>`);
        else front.push(`<path d="M${x},${cy} H${x + w - 8} L${x + w},${cy + 8} V${cy + h} H${x} Z" fill="${nf}" stroke="${ns}" stroke-width="1.1"/><path d="M${x + w - 8},${cy} V${cy + 8} H${x + w}" fill="none" stroke="${ns}" stroke-width="1.1"/>`);
        front.push(lines(x + w / 2, cy + 6 + 11, ls, 'middle', '', nt));
        touch(x, x + w); cy += h + 10; break;
      }
      case 'divider': {
        const mid = (cx[0] + cx[n - 1]) / 2, x1 = Math.min(cx[0] - bw[0] / 2, mid - textWidth(s.text) / 2 - 30), x2 = Math.max(cx[n - 1] + bw[n - 1] / 2, mid + textWidth(s.text) / 2 + 30);
        const w = textWidth(s.text) + 20;
        front.push(`<path d="M${x1},${cy + 13} H${x2} M${x1},${cy + 18} H${x2}" fill="none" stroke="${th.life}" stroke-width="1"/><rect x="${mid - w / 2}" y="${cy + 5}" width="${w}" height="20" fill="${th.div}" stroke="${th.life}"/><text class="t b" x="${mid}" y="${cy + 19}" text-anchor="middle" font-size="12">${esc(s.text)}</text>`);
        touch(x1, x2); cy += 36; break;
      }
      case 'delay': { const mid = (cx[0] + cx[n - 1]) / 2; if (s.text) front.push(`<text class="t" x="${mid}" y="${cy + 14}" text-anchor="middle" font-style="italic">${esc(s.text)}</text>`); else front.push(`<text class="t" x="${mid}" y="${cy + 12}" text-anchor="middle">⋮</text>`); touch(mid - textWidth(s.text) / 2, mid + textWidth(s.text) / 2); cy += 30; break; }
      case 'space': cy += s.px; break;
      case 'block': stack.push({ type: s.type, label: s.label, color: s.color, y1: cy, minX: Infinity, maxX: -Infinity, divs: [] }); cy += 28; break;
      case 'else': { const f = stack[stack.length - 1]; if (f) { f.divs.push({ y: cy + 2, label: s.label }); cy += 24; } break; }
      case 'end': {
        const f = stack.pop(); if (!f) break;
        if (!isFinite(f.minX)) { f.minX = cx[0]; f.maxX = cx[n - 1]; }
        const tabW = textWidth(f.type) + 18, lblW = f.label ? textWidth(`[${f.label}]`) : 0;
        const x1 = f.minX - 14; const x2 = Math.max(f.maxX + 14, x1 + tabW + lblW + 24); const y2 = cy + 2;
        if (f.color) fills.unshift(`<rect x="${x1}" y="${f.y1}" width="${x2 - x1}" height="${y2 - f.y1}" fill="${f.color}" fill-opacity=".3"/>`); // blok luar digambar lebih dulu
        back.push(`<rect x="${x1}" y="${f.y1}" width="${x2 - x1}" height="${y2 - f.y1}" fill="none" stroke="${th.frame}" stroke-width="1.2"/>`,
          `<path d="M${x1},${f.y1} h${tabW} v12 l-6,6 h${6 - tabW} z" fill="${th.tab}" stroke="${th.frame}" stroke-width="1.2"/><text class="t b" x="${x1 + 8}" y="${f.y1 + 14}" font-size="12">${esc(f.type)}</text>`);
        if (f.label) back.push(`<text class="t" x="${x1 + tabW + 8}" y="${f.y1 + 14}" font-size="12">[${esc(f.label)}]</text>`);
        for (const d of f.divs) { back.push(`<line x1="${x1}" y1="${d.y}" x2="${x2}" y2="${d.y}" stroke="${th.frame}" stroke-width="1.2" stroke-dasharray="6,3"/>`); if (d.label) back.push(`<text class="t" x="${x1 + 8}" y="${d.y + 14}" font-size="12">[${esc(d.label)}]</text>`); }
        gb(x1, x2);
        const parent = stack[stack.length - 1]; if (parent) { parent.minX = Math.min(parent.minX, x1 + 8); parent.maxX = Math.max(parent.maxX, x2 - 8); }
        cy += 12; break;
      }
    }
  }
  // 3. Penutup: bar yang belum dinonaktifkan, garis hidup, kotak header/footer.
  while (stack.length) { stack.pop(); }
  const endY = cy + 4;
  act.forEach((st, p) => { while (st.length) closeBar(p, endY - 6); });
  const footTop = endY + 10;
  const lifeEnd = ast.footbox ? footTop : endY;
  const life: string[] = [];
  for (let i = 0; i < n; i++) {
    const y2 = destroyY[i] ?? lifeEnd;
    life.push(`<line x1="${cx[i]}" y1="${headTop + H}" x2="${cx[i]}" y2="${y2}" stroke="${th.life}" stroke-width="1" stroke-dasharray="5,4"/>`);
    if (destroyY[i] !== undefined) life.push(`<path d="M${cx[i] - 8},${y2 - 8} L${cx[i] + 8},${y2 + 8} M${cx[i] + 8},${y2 - 8} L${cx[i] - 8},${y2 + 8}" ${stroke}/>`);
  }
  const heads = (top: number) => P.map((p, i) => head(p.kind, cx[i], top, bw[i], lab[i], th, p.color)).join('');
  const total = ast.footbox ? footTop + H : endY;
  gMax = Math.max(gMax, cx[n - 1] + bw[n - 1] / 2);
  const w0 = gMax - gMin + 2 * M; const extra = Math.max(0, minTotal + 2 * M - w0);
  const x0 = gMin - M - extra / 2;
  return wrap(th, o, x0, 0, w0 + extra, total + M, fills.join('') + life.join("") + bars.join("") + back.join("") + front.join('') + heads(headTop) + (ast.footbox ? heads(footTop) : ''));
}

function head(kind: Kind, x: number, y: number, w: number, ls: string[], th: (typeof TH)[Theme], color?: string): string {
  const stroke = `stroke="${color ? shade(color, 0.35) : th.stroke}" stroke-width="1.2"`, nl = ls.length;
  const box = color ?? th.box;
  // Label aktor ada di luar bentuk (di latar halaman), jadi tetap memakai warna tema; bentuk lain memakai warna yang kontras dengan isi.
  const tc = color && kind !== 'actor' ? ` style="fill:${textOn(color)}"` : '';
  const txt = (ty: number) => ls.map((l, i) => `<text class="t b"${tc} x="${x}" y="${ty + i * LH}" text-anchor="middle">${esc(l)}</text>`).join('');
  const h = nl * LH + 16;
  if (kind === 'actor') {
    const t = y + 46;
    return `<circle cx="${x}" cy="${y + 8}" r="7" fill="${box}" ${stroke}/><path d="M${x},${y + 15} V${y + 27} M${x - 10},${y + 19} H${x + 10} M${x},${y + 27} L${x - 8},${y + 37} M${x},${y + 27} L${x + 8},${y + 37}" fill="none" ${stroke}/>${txt(t + 4)}`;
  }
  if (kind === 'database') {
    const hh = nl * LH + 28, rx = w / 2;
    return `<path d="M${x - rx},${y + 6} V${y + hh - 6} A${rx},6 0 0 0 ${x + rx},${y + hh - 6} V${y + 6}" fill="${box}" ${stroke}/><ellipse cx="${x}" cy="${y + 6}" rx="${rx}" ry="6" fill="${box}" ${stroke}/>${txt(y + 12 + 12)}`;
  }
  const rx = kind === 'queue' ? h / 2 : 3;
  const back = kind === 'collections' ? `<rect x="${x - w / 2 + 4}" y="${y - 4}" width="${w}" height="${h}" rx="${rx}" fill="${box}" ${stroke}/>` : '';
  return `${back}<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${box}" ${stroke}/>${txt(y + 8 + 12)}`;
}

function wrap(th: (typeof TH)[Theme], o: RenderOpts, x0: number, y0: number, w: number, h: number, body: string): string {
  const bg = o.background === false ? '' : `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${th.bg}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${w} ${h}" width="${Math.ceil(w)}" height="${Math.ceil(h)}" font-family="Inter, 'Segoe UI', system-ui, -apple-system, sans-serif" font-size="${FS}"><style>.t{fill:${th.fg}}.b{font-weight:600}</style>${bg}${body}</svg>`;
}
