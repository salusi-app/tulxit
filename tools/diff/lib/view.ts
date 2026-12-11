// Logika tampilan Diff yang murni (dapat diuji): lipat baris sama yang bisa dibuka, blok perubahan untuk navigasi,
// dan penggabungan sorotan perubahan per kata dengan token sintaks per baris.
import type { Row, Seg } from './diff';
import type { Token, TokType } from '../../codesnap/lib/highlight';

export type Item = { kind: 'row'; row: Row; idx: number } | { kind: 'gap'; from: number; to: number; n: number };

/** Sembunyikan baris sama yang jauh (> ctx) dari perubahan. Gap yang `from`-nya ada di `expanded` ditampilkan penuh. */
export function collapse(rows: Row[], ctx: number, expanded: ReadonlySet<number> = new Set()): Item[] {
  const keep = new Array<boolean>(rows.length).fill(false);
  rows.forEach((r, i) => { if (r.type !== 'eq') for (let j = Math.max(0, i - ctx); j <= Math.min(rows.length - 1, i + ctx); j++) keep[j] = true; });
  const out: Item[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (keep[i]) { out.push({ kind: 'row', row: rows[i], idx: i }); continue; }
    let j = i; while (j < rows.length && !keep[j]) j++;
    if (expanded.has(i)) for (let k = i; k < j; k++) out.push({ kind: 'row', row: rows[k], idx: k });
    else out.push({ kind: 'gap', from: i, to: j, n: j - i });
    i = j - 1;
  }
  return out;
}

export const showAll = (rows: Row[]): Item[] => rows.map((row, idx) => ({ kind: 'row' as const, row, idx }));

/** Blok perubahan = deretan baris non-'eq' yang berurutan. blockOf[i] = nomor blok baris i (−1 untuk baris sama). */
export function changeBlocks(rows: Row[]): { starts: number[]; blockOf: number[] } {
  const starts: number[] = []; const blockOf = new Array<number>(rows.length).fill(-1);
  rows.forEach((r, i) => { if (r.type === 'eq') return; if (i === 0 || rows[i - 1].type === 'eq') starts.push(i); blockOf[i] = starts.length - 1; });
  return { starts, blockOf };
}

/** Indeks item (di `items`) tempat baris `rowIdx` tampil; −1 bila tersembunyi atau terpotong. */
export const itemIndexOfRow = (items: Item[], rowIdx: number) => items.findIndex((it) => it.kind === 'row' && it.idx === rowIdx);

export interface Part { s: string; changed: boolean; t: TokType }

/** Gabungkan sorotan perubahan (segs) dan token sintaks (toks) satu baris menjadi potongan teks. Token yang tak cocok dengan teks diabaikan. */
export function cellParts(text: string, segs?: Seg[], toks?: Token[]): Part[] {
  const tokOk = toks && toks.reduce((n, t) => n + t.s.length, 0) === text.length && toks.map((t) => t.s).join('') === text;
  const cuts = new Set<number>([0, text.length]);
  const bounds = (arr: { len: number }[]) => { let p = 0; for (const a of arr) { p += a.len; cuts.add(p); } };
  if (segs) bounds(segs.map((s) => ({ len: s.text.length })));
  if (tokOk) bounds(toks.map((t) => ({ len: t.s.length })));
  const at = (arr: { len: number; v: unknown }[], pos: number) => { let p = 0; for (const a of arr) { if (pos < p + a.len) return a.v; p += a.len; } return undefined; };
  const segArr = segs?.map((s) => ({ len: s.text.length, v: s.changed })), tokArr = tokOk ? toks.map((t) => ({ len: t.s.length, v: t.t })) : undefined;
  const sorted = [...cuts].sort((x, y) => x - y); const out: Part[] = [];
  for (let i = 0; i + 1 < sorted.length; i++) {
    const a = sorted[i], b = sorted[i + 1]; if (a === b) continue;
    out.push({ s: text.slice(a, b), changed: segArr ? (at(segArr, a) as boolean) : false, t: tokArr ? (at(tokArr, a) as TokType) : 'text' });
  }
  return out;
}

/** Jumlah kolom terpanjang (dibatasi) untuk lebar minimum saat baris tidak dibungkus. */
export const maxCols = (rows: Row[], cap = 400) => Math.min(cap, rows.reduce((m, r) => Math.max(m, r.left?.text.length ?? 0, r.right?.text.length ?? 0), 0));
