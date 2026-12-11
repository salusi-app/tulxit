// Diff Checker: algoritma Myers (O(ND)), diff per baris dan per karakter, patch unified.
// Tanpa dependensi, berjalan sepenuhnya di browser.

export type Op = { op: 'eq' | 'del' | 'add'; ai: number; bi: number }; // ai/bi: indeks di a dan b

/** Myers diff atas dua array. maxD membatasi biaya; bila terlampaui, sisanya dianggap diganti total. */
export function diffSeq<T>(a: T[], b: T[], same: (x: T, y: T) => boolean = (x, y) => x === y, maxD = 8000): Op[] {
  const ops: Op[] = [];
  let pre = 0;
  while (pre < a.length && pre < b.length && same(a[pre], b[pre])) pre++;
  let ea = a.length, eb = b.length;
  while (ea > pre && eb > pre && same(a[ea - 1], b[eb - 1])) { ea--; eb--; }
  for (let i = 0; i < pre; i++) ops.push({ op: 'eq', ai: i, bi: i });
  ops.push(...myers(a, b, pre, ea, pre, eb, same, maxD));
  for (let i = 0; i < a.length - ea; i++) ops.push({ op: 'eq', ai: ea + i, bi: eb + i });
  return ops;
}

function myers<T>(a: T[], b: T[], a0: number, a1: number, b0: number, b1: number, same: (x: T, y: T) => boolean, maxD: number): Op[] {
  const n = a1 - a0, m = b1 - b0;
  if (n === 0 && m === 0) return [];
  if (n === 0) return Array.from({ length: m }, (_, i) => ({ op: 'add' as const, ai: a0, bi: b0 + i }));
  if (m === 0) return Array.from({ length: n }, (_, i) => ({ op: 'del' as const, ai: a0 + i, bi: b0 }));
  const max = Math.min(n + m, maxD);
  const off = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= max && found < 0; d++) {
    trace.push(v.slice(off - d - 1, off + d + 2)); // v sebelum langkah d, untuk k = -d-1 .. d+1
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && same(a[a0 + x], b[b0 + y])) { x++; y++; }
      v[off + k] = x;
      if (x >= n && y >= m) { found = d; break; }
    }
  }
  if (found < 0) { // terlalu berbeda: ganti total
    return [
      ...Array.from({ length: n }, (_, i) => ({ op: 'del' as const, ai: a0 + i, bi: b0 })),
      ...Array.from({ length: m }, (_, i) => ({ op: 'add' as const, ai: a1, bi: b0 + i })),
    ];
  }
  const out: Op[] = [];
  let x = n, y = m;
  for (let d = found; d >= 0; d--) {
    const s = trace[d];
    const g = (k: number) => s[k + d + 1];
    const k = x - y;
    const prevK = k === -d || (k !== d && g(k - 1) < g(k + 1)) ? k + 1 : k - 1;
    const px = d === 0 ? 0 : g(prevK);
    const py = d === 0 ? 0 : px - prevK;
    while (x > px && y > py) { x--; y--; out.push({ op: 'eq', ai: a0 + x, bi: b0 + y }); }
    if (d > 0) {
      if (x === px) { y--; out.push({ op: 'add', ai: a0 + x, bi: b0 + y }); }
      else { x--; out.push({ op: 'del', ai: a0 + x, bi: b0 + y }); }
    }
    x = px; y = py;
  }
  return out.reverse();
}

// ---------- Diff teks ----------
export interface DiffOptions { ignoreWhitespace?: boolean; ignoreCase?: boolean }
export interface Seg { text: string; changed: boolean }
export interface Side { no: number; text: string; segs?: Seg[] }
export interface Row { type: 'eq' | 'del' | 'add' | 'mod'; left?: Side; right?: Side }
export interface DiffResult { rows: Row[]; added: number; removed: number; identical: boolean; ops: Op[]; aLines: string[]; bLines: string[] }

export const splitLines = (t: string): string[] => {
  if (t === '') return [];
  const l = t.split(/\r\n|\r|\n/);
  if (/(\r\n|\r|\n)$/.test(t)) l.pop();
  return l;
};

const norm = (s: string, o: DiffOptions) => {
  let r = s;
  if (o.ignoreWhitespace) r = r.replace(/\s+/g, ' ').trim();
  if (o.ignoreCase) r = r.toLowerCase();
  return r;
};

const tokenize = (s: string) => s.match(/\w+|\s+|[^\w\s]/gu) ?? [];

function charSegs(l: string, r: string, o: DiffOptions): { left: Seg[]; right: Seg[] } {
  const ta = tokenize(l), tb = tokenize(r);
  const ops = diffSeq(ta, tb, (x, y) => norm(x, o) === norm(y, o), 2000);
  const left: Seg[] = [], right: Seg[] = [];
  const push = (arr: Seg[], text: string, changed: boolean) => { const p = arr[arr.length - 1]; if (p && p.changed === changed) p.text += text; else arr.push({ text, changed }); };
  for (const op of ops) {
    if (op.op === 'eq') { push(left, ta[op.ai], false); push(right, tb[op.bi], false); }
    else if (op.op === 'del') push(left, ta[op.ai], true);
    else push(right, tb[op.bi], true);
  }
  return { left, right };
}

export function diffText(aText: string, bText: string, o: DiffOptions = {}): DiffResult {
  const a = splitLines(aText), b = splitLines(bText);
  const na = a.map((x) => norm(x, o)), nb = b.map((x) => norm(x, o));
  const ops = diffSeq(na, nb);
  const rows: Row[] = [];
  let added = 0, removed = 0, i = 0;
  while (i < ops.length) {
    if (ops[i].op === 'eq') { rows.push({ type: 'eq', left: { no: ops[i].ai + 1, text: a[ops[i].ai] }, right: { no: ops[i].bi + 1, text: b[ops[i].bi] } }); i++; continue; }
    const dels: Op[] = [], adds: Op[] = [];
    while (i < ops.length && ops[i].op !== 'eq') { (ops[i].op === 'del' ? dels : adds).push(ops[i]); i++; }
    removed += dels.length; added += adds.length;
    const pair = Math.min(dels.length, adds.length);
    for (let p = 0; p < pair; p++) {
      const l = a[dels[p].ai], r = b[adds[p].bi];
      const s = charSegs(l, r, o);
      rows.push({ type: 'mod', left: { no: dels[p].ai + 1, text: l, segs: s.left }, right: { no: adds[p].bi + 1, text: r, segs: s.right } });
    }
    for (let p = pair; p < dels.length; p++) rows.push({ type: 'del', left: { no: dels[p].ai + 1, text: a[dels[p].ai] } });
    for (let p = pair; p < adds.length; p++) rows.push({ type: 'add', right: { no: adds[p].bi + 1, text: b[adds[p].bi] } });
  }
  return { rows, added, removed, identical: added === 0 && removed === 0, ops, aLines: a, bLines: b };
}

/** Patch unified (bisa dipakai `git apply` / `patch -p1`). */
export function unifiedPatch(r: DiffResult, nameA = 'a/teks', nameB = 'b/teks', ctx = 3): string {
  if (r.identical) return '';
  const { ops, aLines, bLines } = r;
  const changes = ops.map((op, idx) => (op.op === 'eq' ? -1 : idx)).filter((x) => x >= 0);
  const hunks: [number, number][] = [];
  for (const c of changes) {
    const lo = Math.max(0, c - ctx), hi = Math.min(ops.length - 1, c + ctx);
    const last = hunks[hunks.length - 1];
    if (last && lo <= last[1] + 1) last[1] = Math.max(last[1], hi); else hunks.push([lo, hi]);
  }
  const out = [`--- ${nameA}`, `+++ ${nameB}`];
  for (const [lo, hi] of hunks) {
    let aStart = 0, bStart = 0, aCount = 0, bCount = 0, first = true;
    const body: string[] = [];
    for (let i = lo; i <= hi; i++) {
      const op = ops[i];
      if (first) { aStart = op.ai; bStart = op.bi; first = false; }
      if (op.op === 'eq') { body.push(' ' + aLines[op.ai]); aCount++; bCount++; }
      else if (op.op === 'del') { body.push('-' + aLines[op.ai]); aCount++; }
      else { body.push('+' + bLines[op.bi]); bCount++; }
    }
    const fmt = (s: number, c: number) => `${c === 0 ? s : s + 1}${c === 1 ? '' : ',' + c}`;
    out.push(`@@ -${fmt(aStart, aCount)} +${fmt(bStart, bCount)} @@`, ...body);
  }
  return out.join('\n') + '\n';
}

/** Terapkan patch unified sederhana (untuk uji bolak-balik). */
export function applyPatch(a: string, patch: string): string {
  const src = splitLines(a);
  const out: string[] = [];
  let pos = 0;
  const lines = patch.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const h = /^@@ -(\d+)(?:,(\d+))? \+\d+(?:,\d+)? @@/.exec(lines[i]);
    if (!h) continue;
    const start = h[2] === '0' ? Number(h[1]) : Number(h[1]) - 1;
    while (pos < start) out.push(src[pos++]);
    for (i++; i < lines.length && !lines[i].startsWith('@@'); i++) {
      const l = lines[i];
      if (l.startsWith(' ')) { out.push(src[pos++]); }
      else if (l.startsWith('-')) pos++;
      else if (l.startsWith('+')) out.push(l.slice(1));
    }
    i--;
  }
  while (pos < src.length) out.push(src[pos++]);
  return out.join('\n') + (out.length ? '\n' : '');
}

// ---------- Normalisasi data terstruktur ----------
export function sortKeysDeep(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeysDeep);
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return Object.fromEntries(Object.keys(o).sort().map((k) => [k, sortKeysDeep(o[k])]));
  }
  return v;
}

export function normalizeJson(text: string, sortKeys: boolean): string {
  if (!text.trim()) return '';
  let v: unknown;
  try { v = JSON.parse(text); } catch (e) { throw new Error(`JSON tidak valid: ${e instanceof Error ? e.message : String(e)}`); }
  return JSON.stringify(sortKeys ? sortKeysDeep(v) : v, null, 2);
}
