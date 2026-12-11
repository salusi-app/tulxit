// Operasi builder visual di atas AST. Semuanya murni (mengembalikan AST baru). Perubahan yang membuat kode tidak valid
// (mis. memindahkan "end" keluar blok) ditolak oleh `apply` dan AST lama dipertahankan.
import { BLOCKS, parse, serialize, type Ast, type BlockType, type Kind, type Msg, type Stmt } from './puml';

export const clone = (a: Ast): Ast => JSON.parse(JSON.stringify(a));
export const isValid = (a: Ast) => parse(serialize(a)).errors.length === 0;
/** Terapkan perubahan; null bila hasilnya tidak valid. */
export function apply(a: Ast, fn: (c: Ast) => void): Ast | null { const c = clone(a); fn(c); return isValid(c) ? c : null; }

export function newId(a: Ast): string { let i = a.parts.length + 1; while (a.parts.some((p) => p.id === `P${i}`)) i++; return `P${i}`; }
export function addPart(a: Ast, kind: Kind = 'participant'): Ast { const c = clone(a); const id = newId(c); c.parts.push({ id, label: id, kind }); return c; }

export function removePart(a: Ast, id: string): Ast {
  const c = clone(a); c.parts = c.parts.filter((p) => p.id !== id);
  c.stmts = c.stmts.flatMap((s): Stmt[] => {
    if (s.k === 'msg') return s.from === id || s.to === id ? [] : [s];
    if (s.k === 'note') { const on = s.on.filter((x) => x !== id); return on.length ? [{ ...s, on }] : []; }
    if (s.k === 'activate' || s.k === 'deactivate' || s.k === 'destroy') return s.who === id ? [] : [s];
    return [s];
  });
  return c;
}

export function movePart(a: Ast, id: string, d: -1 | 1): Ast {
  const c = clone(a); const i = c.parts.findIndex((p) => p.id === id), j = i + d;
  if (i < 0 || j < 0 || j >= c.parts.length) return c;
  [c.parts[i], c.parts[j]] = [c.parts[j], c.parts[i]]; return c;
}

/** Ganti id participant dan semua rujukannya. Mengembalikan null bila id baru tidak valid atau sudah dipakai. */
export function renameId(a: Ast, from: string, to: string): Ast | null {
  if (!/^[\p{L}\p{N}_.$]+$/u.test(to) || (to !== from && a.parts.some((p) => p.id === to))) return null;
  const c = clone(a); const f = (x: string) => (x === from ? to : x);
  c.parts.forEach((p) => { if (p.id === from) { if (p.label === from) p.label = to; p.id = to; } });
  c.stmts.forEach((s) => { if (s.k === 'msg') { s.from = f(s.from); s.to = f(s.to); } else if (s.k === 'note') s.on = s.on.map(f); else if (s.k === 'activate' || s.k === 'deactivate' || s.k === 'destroy') s.who = f(s.who); });
  return c;
}

export function newMsg(a: Ast): Msg { const [x, y] = [a.parts[0]?.id ?? '', a.parts[1]?.id ?? a.parts[0]?.id ?? '']; return { k: 'msg', from: x, to: y, dashed: false, head: 'filled', text: 'pesan' }; }

export function insertStmts(a: Ast, at: number, items: Stmt[]): Ast { const c = clone(a); c.stmts.splice(Math.max(0, Math.min(at, c.stmts.length)), 0, ...items); return c; }
export const blockPair = (t: BlockType = 'alt'): Stmt[] => [{ k: 'block', type: t, label: 'kondisi' }, { k: 'end' }];
export { BLOCKS };

/** Pasangan blok: indeks 'block' dan 'end' yang saling cocok, serta 'else' di kedalaman yang sama. */
export function blockSpan(stmts: Stmt[], i: number): { start: number; end: number; elses: number[] } | null {
  let start = -1;
  if (stmts[i].k === 'block') start = i;
  else { let d = 0; for (let j = i; j >= 0; j--) { const k = stmts[j].k; if (k === 'end') d++; else if (k === 'block') { d--; if (d === 0) { start = j; break; } } } }
  if (start < 0) return null;
  let d = 0; const elses: number[] = [];
  for (let j = start; j < stmts.length; j++) { const k = stmts[j].k; if (k === 'block') d++; else if (k === 'end') { d--; if (d === 0) return { start, end: j, elses }; } else if (k === 'else' && d === 1) elses.push(j); }
  return null;
}

/** Menghapus baris. Menghapus block/end melepas seluruh pembungkus (isi blok dipertahankan). */
export function removeStmt(a: Ast, i: number): Ast {
  const c = clone(a); const s = c.stmts[i]; if (!s) return c;
  if (s.k === 'block' || s.k === 'end') { const sp = blockSpan(c.stmts, i); if (sp) { const drop = new Set([sp.start, sp.end, ...sp.elses]); c.stmts = c.stmts.filter((_, j) => !drop.has(j)); return c; } }
  c.stmts.splice(i, 1); return c;
}

export function moveStmt(a: Ast, i: number, d: -1 | 1): Ast | null {
  const j = i + d; if (j < 0 || j >= a.stmts.length) return null;
  return apply(a, (c) => { [c.stmts[i], c.stmts[j]] = [c.stmts[j], c.stmts[i]]; });
}

export const hasText = (s: Stmt): s is Extract<Stmt, { text: string }> => 'text' in s;
