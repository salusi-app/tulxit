// Logika kanvas Coret-coret: data gambar (coretan + teks) dalam piksel layar (1:1, anchor kiri-atas), validasi data tak tepercaya
// (IndexedDB / berkas cadangan yang diimpor), dan penggambaran ke CanvasRenderingContext2D. Murni (tanpa React/DOM) agar bisa diuji.
/** Batas koordinat halaman. Kanvas selalu sebesar area yang tersedia; coretan di luar area terlihat tidak hilang (tampil lagi bila jendela diperbesar, ikut diekspor). */
export const PAGE_MAX = 8192;
export const MAX_OPS = 5000;
export const MAX_POINTS_PER_STROKE = 4000;     // pasangan x,y
export const MAX_TOTAL_POINTS = 300_000;
export const MAX_TEXT_CHARS = 300;
export const MIN_SIZE = 2, MAX_SIZE = 24, DEFAULT_SIZE = 4;

export type ToolId = 'pencil' | 'text' | 'eraser';
/** p = [x0, y0, x1, y1, ...]; e = penghapus (menghapus piksel di bawahnya). */
export interface Stroke { k: 's'; e: boolean; c: string; w: number; p: number[] }
export interface Label { k: 't'; c: string; s: number; x: number; y: number; t: string }
export type Op = Stroke | Label;

export const COLORS = ['#1d2330', '#e03131', '#f08c00', '#f2c200', '#2f9e44', '#0c8599', '#1971c2', '#6741d9', '#d6336c', '#8a5a2b'];
export const DEFAULT_COLOR = COLORS[0];
const HEX = /^#[0-9a-fA-F]{6}$/;

export const penWidth = (size: number) => size;
export const eraserWidth = (size: number) => size * 3;
export const textPx = (size: number) => Math.round(16 + size * 1.6);
export const LINE_HEIGHT = 1.25;

/** Tumpukan font: Comic Sans bila terpasang (Windows/macOS/iOS), lalu `extra` (mis. Comic Neue dari next/font), lalu cadangan bergaya santai. */
export const fontFamily = (extra = '') => ["'Comic Sans MS'", "'Comic Sans'", ...(extra.trim() ? [extra.trim()] : []), "'Chalkboard SE'", "'Marker Felt'", 'cursive'].join(', ');
export const fontCss = (px: number, extra = '') => `${px}px ${fontFamily(extra)}`;

const num = (v: unknown, lo: number, hi: number): number | null => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);
const r1 = (n: number) => Math.round(n * 10) / 10;
// eslint-disable-next-line no-control-regex
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/** Bersihkan data tak tepercaya menjadi daftar Op yang aman. Bagian yang rusak dibuang, bukan dipercaya. */
export function parseOps(raw: unknown): Op[] {
  if (!Array.isArray(raw)) return [];
  const out: Op[] = []; let total = 0;
  for (const o of raw) {
    if (out.length >= MAX_OPS || total >= MAX_TOTAL_POINTS) break;
    if (typeof o !== 'object' || o === null) continue;
    const r = o as Record<string, unknown>;
    const c = typeof r.c === 'string' && HEX.test(r.c) ? r.c.toLowerCase() : DEFAULT_COLOR;
    if (r.k === 's') {
      const w = num(r.w, 1, 120); if (w === null || !Array.isArray(r.p)) continue;
      const p: number[] = [];
      for (let i = 0; i + 1 < r.p.length && p.length < MAX_POINTS_PER_STROKE * 2; i += 2) {
        const x = num(r.p[i], -50, PAGE_MAX + 50), y = num(r.p[i + 1], -50, PAGE_MAX + 50);
        if (x === null || y === null) break;
        p.push(r1(x), r1(y));
      }
      if (p.length < 2) continue;
      total += p.length / 2; out.push({ k: 's', e: r.e === true, c, w, p });
    } else if (r.k === 't') {
      const x = num(r.x, -50, PAGE_MAX + 50), y = num(r.y, -50, PAGE_MAX + 50), s = num(r.s, 8, 160);
      if (x === null || y === null || s === null || typeof r.t !== 'string') continue;
      const t = r.t.replace(CTRL, '').slice(0, MAX_TEXT_CHARS); if (!t.trim()) continue;
      out.push({ k: 't', c, s: Math.round(s), x: r1(x), y: r1(y), t });
    }
  }
  return out;
}

export const totalPoints = (ops: Op[]) => ops.reduce((n, o) => n + (o.k === 's' ? o.p.length / 2 : 1), 0);

/** Tambah titik bila cukup jauh dari titik terakhir (membuang getaran). true = ditambahkan. */
export function addPoint(s: Stroke, x: number, y: number, minDist = 0.8): boolean {
  if (s.p.length >= MAX_POINTS_PER_STROKE * 2) return false;
  const n = s.p.length, dx = x - s.p[n - 2], dy = y - s.p[n - 1];
  if (dx * dx + dy * dy < minDist * minDist) return false;
  s.p.push(r1(x), r1(y)); return true;
}

type Ctx = CanvasRenderingContext2D;
function style(ctx: Ctx, s: Stroke) {
  ctx.globalCompositeOperation = s.e ? 'destination-out' : 'source-over';
  ctx.strokeStyle = s.e ? '#000000' : s.c; ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = s.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
}

/** Satu titik (klik tanpa geser) digambar sebagai bulatan. */
export function drawDot(ctx: Ctx, s: Stroke) {
  ctx.save(); style(ctx, s); ctx.beginPath(); ctx.arc(s.p[0], s.p[1], s.w / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

/** Segmen terbaru saja (dipakai saat menggambar langsung); hasilnya sama dengan drawStroke untuk bagian tengah garis. */
export function drawLastSegment(ctx: Ctx, s: Stroke) {
  const n = s.p.length / 2; if (n < 2) return;
  ctx.save(); style(ctx, s); ctx.beginPath();
  const [x1, y1] = [s.p[2 * n - 2], s.p[2 * n - 1]];
  if (n === 2) { ctx.moveTo(s.p[0], s.p[1]); ctx.lineTo(x1, y1); }
  else { const [x0, y0] = [s.p[2 * n - 4], s.p[2 * n - 3]], [xp, yp] = [s.p[2 * n - 6], s.p[2 * n - 5]]; ctx.moveTo((xp + x0) / 2, (yp + y0) / 2); ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); ctx.lineTo(x1, y1); }
  ctx.stroke(); ctx.restore();
}

export function drawStroke(ctx: Ctx, s: Stroke) {
  const n = s.p.length / 2; if (n < 1) return;
  if (n === 1) return drawDot(ctx, s);
  ctx.save(); style(ctx, s); ctx.beginPath(); ctx.moveTo(s.p[0], s.p[1]);
  for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(s.p[2 * i], s.p[2 * i + 1], (s.p[2 * i] + s.p[2 * i + 2]) / 2, (s.p[2 * i + 1] + s.p[2 * i + 3]) / 2);
  ctx.lineTo(s.p[2 * n - 2], s.p[2 * n - 1]); ctx.stroke(); ctx.restore();
}

export function drawLabel(ctx: Ctx, l: Label, extraFamily = '') {
  ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = l.c; ctx.font = fontCss(l.s, extraFamily); ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  l.t.split('\n').forEach((line, i) => ctx.fillText(line, l.x, l.y + i * l.s * LINE_HEIGHT));
  ctx.restore();
}

/** Gambar ulang semuanya dari data (urutan penting: penghapus hanya menghapus yang sudah digambar sebelumnya). */
export function drawAll(ctx: Ctx, ops: Op[], extraFamily = '') { for (const o of ops) { if (o.k === 's') drawStroke(ctx, o); else drawLabel(ctx, o, extraFamily); } }

export interface Bounds { x0: number; y0: number; x1: number; y1: number }

/** Kotak pembatas seluruh isi (penghapus tidak dihitung). Teks diukur dengan `measureText`. null bila kosong. */
export function contentBounds(ctx: Ctx, ops: Op[], extraFamily = ''): Bounds | null {
  let b: Bounds | null = null;
  const add = (x0: number, y0: number, x1: number, y1: number) => { b = b ? { x0: Math.min(b.x0, x0), y0: Math.min(b.y0, y0), x1: Math.max(b.x1, x1), y1: Math.max(b.y1, y1) } : { x0, y0, x1, y1 }; };
  for (const o of ops) {
    if (o.k === 's') {
      if (o.e) continue;
      const h = o.w / 2;
      for (let i = 0; i + 1 < o.p.length; i += 2) add(o.p[i] - h, o.p[i + 1] - h, o.p[i] + h, o.p[i + 1] + h);
    } else {
      ctx.save(); ctx.font = fontCss(o.s, extraFamily);
      const lines = o.t.split('\n'); let w = 0; for (const l of lines) w = Math.max(w, ctx.measureText(l).width);
      ctx.restore(); add(o.x, o.y, o.x + w, o.y + lines.length * o.s * LINE_HEIGHT);
    }
  }
  return b;
}

/** Area PNG: seluruh kanvas yang terlihat ditambah isi yang keluar dari layar (dengan `pad`). Bila semua isi muat, hasilnya persis ukuran kanvas. */
export function exportRect(bounds: Bounds | null, cw: number, ch: number, pad = 24): { x: number; y: number; w: number; h: number } {
  let x0 = 0, y0 = 0, x1 = cw, y1 = ch;
  if (bounds) {
    const bx0 = Math.floor(bounds.x0 - pad), by0 = Math.floor(bounds.y0 - pad), bx1 = Math.ceil(bounds.x1 + pad), by1 = Math.ceil(bounds.y1 + pad);
    // hanya melebar bila isi benar-benar melewati tepi kanvas (bukan karena padding di dalam kanvas)
    if (bounds.x0 < 0) x0 = Math.max(bx0, -50); if (bounds.y0 < 0) y0 = Math.max(by0, -50);
    if (bounds.x1 > cw) x1 = Math.min(bx1, PAGE_MAX + 50); if (bounds.y1 > ch) y1 = Math.min(by1, PAGE_MAX + 50);
  }
  return { x: x0, y: y0, w: Math.max(1, Math.round(x1 - x0)), h: Math.max(1, Math.round(y1 - y0)) };
}
