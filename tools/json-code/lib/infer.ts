// Inferensi tipe dari contoh JSON. Beberapa objek dalam array digabung:
// field yang tidak selalu ada -> opsional, nilai null -> nullable, int + desimal -> desimal.

export type T =
  | { k: 'str'; fmt?: 'date' | 'datetime' }
  | { k: 'int'; big: boolean }
  | { k: 'num' }
  | { k: 'bool' }
  | { k: 'null' }
  | { k: 'any' }
  | { k: 'empty' } // elemen array kosong: belum diketahui, tidak bentrok dengan tipe lain
  | { k: 'arr'; el: T }
  | { k: 'obj'; fields: Field[]; name?: string };
export interface Field { key: string; t: T; optional: boolean; nullable: boolean }

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;

export function infer(v: unknown): T {
  if (v === null) return { k: 'null' };
  if (typeof v === 'boolean') return { k: 'bool' };
  if (typeof v === 'number') return Number.isInteger(v) ? { k: 'int', big: Math.abs(v) > 2147483647 } : { k: 'num' };
  if (typeof v === 'string') return { k: 'str', fmt: DATETIME.test(v) ? 'datetime' : DATE.test(v) ? 'date' : undefined };
  if (Array.isArray(v)) return { k: 'arr', el: v.length ? v.map(infer).reduce(merge) : { k: 'empty' } };
  if (typeof v === 'object') return { k: 'obj', fields: Object.entries(v as object).map(([key, x]) => { const t = infer(x); return { key, t, optional: false, nullable: t.k === 'null' }; }) };
  return { k: 'any' };
}

export function merge(a: T, b: T): T {
  if (a.k === 'null' || a.k === 'empty') return a.k === 'null' && b.k === 'empty' ? a : b;
  if (b.k === 'null' || b.k === 'empty') return a;
  if (a.k === 'any' || b.k === 'any') return { k: 'any' };
  if (a.k === 'int' && b.k === 'int') return { k: 'int', big: a.big || b.big };
  if ((a.k === 'int' || a.k === 'num') && (b.k === 'int' || b.k === 'num')) return { k: 'num' };
  if (a.k === 'str' && b.k === 'str') return { k: 'str', fmt: a.fmt === b.fmt ? a.fmt : a.fmt && b.fmt ? 'datetime' : undefined };
  if (a.k === 'bool' && b.k === 'bool') return a;
  if (a.k === 'arr' && b.k === 'arr') return { k: 'arr', el: merge(a.el, b.el) };
  if (a.k === 'obj' && b.k === 'obj') {
    const map = new Map<string, Field>();
    for (const f of a.fields) map.set(f.key, { ...f, optional: f.optional || false });
    const seen = new Set<string>();
    for (const f of b.fields) {
      seen.add(f.key);
      const e = map.get(f.key);
      if (!e) map.set(f.key, { ...f, optional: true });
      else map.set(f.key, { key: f.key, t: merge(e.t, f.t), optional: e.optional || f.optional, nullable: e.nullable || f.nullable || e.t.k === 'null' || f.t.k === 'null' });
    }
    for (const f of a.fields) if (!seen.has(f.key)) map.get(f.key)!.optional = true;
    return { k: 'obj', fields: [...map.values()] };
  }
  return { k: 'any' };
}

// ---------- Nama ----------
const words = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean);
export const pascal = (s: string) => words(s).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('') || 'Field';
export const camel = (s: string) => { const p = pascal(s); return p[0].toLowerCase() + p.slice(1); };
export const snake = (s: string) => words(s).map((w) => w.toLowerCase()).join('_') || 'field';

export function singular(s: string): string {
  if (/ies$/i.test(s) && s.length > 4) return s.replace(/ies$/i, 'y');
  if (/(ss|us|is)$/i.test(s)) return s;
  if (/(ches|shes|xes|ses|zes)$/i.test(s)) return s.replace(/es$/i, '');
  if (/s$/i.test(s) && s.length > 3) return s.slice(0, -1);
  return s;
}

/** Beri nama unik pada tiap objek. Mengembalikan daftar objek dalam urutan post-order (anak sebelum induk). */
export function nameObjects(root: T, rootName: string): { objs: Extract<T, { k: 'obj' }>[]; root: T } {
  const used = new Set<string>();
  const order: Extract<T, { k: 'obj' }>[] = [];
  const uniq = (base: string) => { let n = base, i = 2; while (used.has(n)) n = base + i++; used.add(n); return n; };
  const walk = (t: T, hint: string): void => {
    if (t.k === 'arr') return walk(t.el, singular(hint));
    if (t.k !== 'obj') return;
    t.name = uniq(pascal(hint));
    for (const f of t.fields) walk(f.t, f.key);
    order.push(t);
  };
  // objek root diberi nama dulu supaya anak tidak merebut nama root
  const top = root.k === 'arr' ? root : root;
  walk(top, rootName);
  return { objs: order, root };
}
