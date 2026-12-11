// JSON: escape/unescape string dan JSONPath (subset tanpa eval; aman untuk input apa pun).

export function escapeJsonString(s: string): string {
  return JSON.stringify(s).slice(1, -1);
}

/** Membalik escape JSON. Menerima teks dengan atau tanpa tanda kutip pembuka/penutup dan baris baru mentah. */
export function unescapeJsonString(s: string): string {
  let body = s.trim();
  if (body.length >= 2 && body.startsWith('"') && body.endsWith('"')) body = body.slice(1, -1);
  // Baris baru/tab mentah tidak sah di string JSON; ubah dulu agar tetap bisa dibaca.
  body = body.replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\t/g, '\\t');
  try {
    return JSON.parse(`"${body.replace(/(^|[^\\])((?:\\\\)*)"/g, '$1$2\\"')}"`) as string;
  } catch (e) {
    throw new Error(`Escape JSON tidak valid: ${e instanceof Error ? e.message : e}`);
  }
}

// ---------------- JSONPath ----------------
type Key = string | number;
interface Node { path: Key[]; value: unknown }
type Selector =
  | { k: 'names'; names: Key[] }
  | { k: 'wild' }
  | { k: 'slice'; start?: number; end?: number; step: number }
  | { k: 'filter'; expr: Expr };
interface Step { descend: boolean; sel: Selector }

type Expr =
  | { t: 'lit'; v: unknown }
  | { t: 'path'; keys: Key[]; root: boolean }
  | { t: 'not'; e: Expr }
  | { t: 'bin'; op: string; l: Expr; r: Expr };

class Parser {
  i = 0;
  constructor(readonly s: string) {}
  fail(msg: string): never { throw new Error(`JSONPath tidak valid: ${msg} (posisi ${this.i}).`); }
  peek() { return this.s[this.i]; }
  ws() { while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++; }
  eat(c: string) { if (this.s.startsWith(c, this.i)) { this.i += c.length; return true; } return false; }

  parsePath(): Step[] {
    this.ws();
    if (!this.eat('$')) this.fail('harus diawali $');
    const steps: Step[] = [];
    while (this.i < this.s.length) {
      this.ws();
      if (this.i >= this.s.length) break;
      let descend = false;
      if (this.eat('..')) descend = true;
      else if (this.peek() === '.') this.i++;
      else if (this.peek() !== '[') this.fail(`karakter tak terduga "${this.peek()}"`);
      if (this.peek() === '[') steps.push({ descend, sel: this.bracket() });
      else if (this.eat('*')) steps.push({ descend, sel: { k: 'wild' } });
      else {
        const m = /^[^.\[\]\s*]+/.exec(this.s.slice(this.i));
        if (!m) this.fail('nama properti kosong');
        this.i += m![0].length;
        steps.push({ descend, sel: { k: 'names', names: [m![0]] } });
      }
    }
    return steps;
  }

  bracket(): Selector {
    this.i++; // [
    this.ws();
    if (this.eat('*')) { this.ws(); if (!this.eat(']')) this.fail('"]" diharapkan'); return { k: 'wild' }; }
    if (this.peek() === '?') {
      this.i++;
      this.ws();
      const expr = this.parseOr();
      this.ws();
      if (!this.eat(']')) this.fail('"]" diharapkan setelah filter');
      return { k: 'filter', expr };
    }
    const rest = this.s.slice(this.i);
    const sl = /^\s*(-?\d+)?\s*:\s*(-?\d+)?\s*(?::\s*(-?\d+)?)?\s*\]/.exec(rest);
    if (sl) {
      this.i += sl[0].length;
      return { k: 'slice', start: sl[1] !== undefined ? +sl[1] : undefined, end: sl[2] !== undefined ? +sl[2] : undefined, step: sl[3] !== undefined ? +sl[3] : 1 };
    }
    const names: Key[] = [];
    for (;;) {
      this.ws();
      const q = this.peek();
      if (q === "'" || q === '"') {
        this.i++;
        let out = '';
        while (this.i < this.s.length && this.s[this.i] !== q) {
          if (this.s[this.i] === '\\') this.i++;
          out += this.s[this.i++];
        }
        if (!this.eat(q)) this.fail('tanda kutip belum ditutup');
        names.push(out);
      } else {
        const m = /^-?\d+/.exec(this.s.slice(this.i));
        if (!m) this.fail('indeks atau nama diharapkan');
        this.i += m![0].length;
        names.push(Number(m![0]));
      }
      this.ws();
      if (this.eat(',')) continue;
      if (this.eat(']')) break;
      this.fail('"," atau "]" diharapkan');
    }
    return { k: 'names', names };
  }

  // ---- ekspresi filter ----
  parseOr(): Expr {
    let l = this.parseAnd();
    for (;;) { this.ws(); if (this.eat('||')) l = { t: 'bin', op: '||', l, r: this.parseAnd() }; else return l; }
  }
  parseAnd(): Expr {
    let l = this.parseCmp();
    for (;;) { this.ws(); if (this.eat('&&')) l = { t: 'bin', op: '&&', l, r: this.parseCmp() }; else return l; }
  }
  parseCmp(): Expr {
    const l = this.parseUnary();
    this.ws();
    for (const op of ['===', '!==', '==', '!=', '<=', '>=', '<', '>']) {
      if (this.eat(op)) return { t: 'bin', op: op.length === 3 ? op.slice(0, 2) : op, l, r: this.parseUnary() };
    }
    return l;
  }
  parseUnary(): Expr {
    this.ws();
    if (this.peek() === '!' && this.s[this.i + 1] !== '=') { this.i++; return { t: 'not', e: this.parseUnary() }; }
    if (this.eat('(')) { const e = this.parseOr(); this.ws(); if (!this.eat(')')) this.fail('")" diharapkan'); return e; }
    const c = this.peek();
    if (c === "'" || c === '"') {
      this.i++;
      let out = '';
      while (this.i < this.s.length && this.s[this.i] !== c) { if (this.s[this.i] === '\\') this.i++; out += this.s[this.i++]; }
      if (!this.eat(c)) this.fail('tanda kutip belum ditutup');
      return { t: 'lit', v: out };
    }
    const num = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(this.s.slice(this.i));
    if (num) { this.i += num[0].length; return { t: 'lit', v: Number(num[0]) }; }
    for (const [w, v] of [['true', true], ['false', false], ['null', null]] as const) {
      if (this.s.startsWith(w, this.i)) { this.i += w.length; return { t: 'lit', v }; }
    }
    if (c === '@' || c === '$') {
      this.i++;
      const keys: Key[] = [];
      for (;;) {
        if (this.peek() === '.') {
          this.i++;
          const m = /^[^.\[\]\s=!<>&|)]+/.exec(this.s.slice(this.i));
          if (!m) this.fail('nama properti kosong di filter');
          this.i += m![0].length; keys.push(m![0]);
        } else if (this.peek() === '[') {
          const sel = this.bracket();
          if (sel.k !== 'names' || sel.names.length !== 1) this.fail('hanya satu nama/indeks di dalam filter');
          keys.push(sel.names[0]);
        } else break;
      }
      return { t: 'path', keys, root: c === '$' };
    }
    return this.fail('ekspresi filter tidak dikenali');
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function getKey(v: unknown, k: Key): unknown {
  if (Array.isArray(v)) {
    if (k === 'length') return v.length;
    return typeof k === 'number' ? v[k < 0 ? v.length + k : k] : undefined;
  }
  if (isObj(v)) return Object.prototype.hasOwnProperty.call(v, String(k)) ? v[String(k)] : undefined;
  if (typeof v === 'string' && k === 'length') return v.length;
  return undefined;
}

function evalExpr(e: Expr, cur: unknown, root: unknown): unknown {
  switch (e.t) {
    case 'lit': return e.v;
    case 'path': return e.keys.reduce<unknown>((v, k) => (v === undefined ? undefined : getKey(v, k)), e.root ? root : cur);
    case 'not': return !evalExpr(e.e, cur, root);
    case 'bin': {
      if (e.op === '&&') return evalExpr(e.l, cur, root) && evalExpr(e.r, cur, root);
      if (e.op === '||') return evalExpr(e.l, cur, root) || evalExpr(e.r, cur, root);
      const a = evalExpr(e.l, cur, root) as any, b = evalExpr(e.r, cur, root) as any;
      switch (e.op) {
        case '==': return a === b;
        case '!=': return a !== b;
        case '<': return a !== undefined && b !== undefined && a < b;
        case '<=': return a !== undefined && b !== undefined && a <= b;
        case '>': return a !== undefined && b !== undefined && a > b;
        case '>=': return a !== undefined && b !== undefined && a >= b;
      }
    }
  }
  return undefined;
}

function children(n: Node): Node[] {
  if (Array.isArray(n.value)) return n.value.map((value, i) => ({ path: [...n.path, i], value }));
  if (isObj(n.value)) return Object.entries(n.value).map(([k, value]) => ({ path: [...n.path, k], value }));
  return [];
}

function descendants(n: Node): Node[] {
  const out: Node[] = [n];
  for (const c of children(n)) out.push(...descendants(c));
  return out;
}

function apply(sel: Selector, n: Node, root: unknown): Node[] {
  switch (sel.k) {
    case 'wild': return children(n);
    case 'names': {
      const out: Node[] = [];
      for (const k of sel.names) {
        const v = getKey(n.value, k);
        if (v === undefined) continue;
        const idx = Array.isArray(n.value) && typeof k === 'number' ? (k < 0 ? n.value.length + k : k) : k;
        out.push({ path: [...n.path, idx], value: v });
      }
      return out;
    }
    case 'slice': {
      if (!Array.isArray(n.value)) return [];
      const len = n.value.length, st = sel.step || 1;
      const norm = (x: number | undefined, d: number) => (x === undefined ? d : x < 0 ? Math.max(len + x, st > 0 ? 0 : -1) : Math.min(x, st > 0 ? len : len - 1));
      const out: Node[] = [];
      if (st > 0) for (let i = norm(sel.start, 0); i < norm(sel.end, len); i += st) out.push({ path: [...n.path, i], value: n.value[i] });
      else for (let i = norm(sel.start, len - 1); i > norm(sel.end, -1); i += st) out.push({ path: [...n.path, i], value: n.value[i] });
      return out;
    }
    case 'filter': return children(n).filter((c) => { const r = evalExpr(sel.expr, c.value, root); return r !== undefined && !!r; });
  }
}

export const formatPath = (p: Key[]) => '$' + p.map((k) => (typeof k === 'number' ? `[${k}]` : `['${k.replace(/'/g, "\\'")}']`)).join('');

export interface PathMatch { path: string; value: unknown }

export function jsonPath(data: unknown, expr: string): PathMatch[] {
  const p = new Parser(expr);
  const steps = p.parsePath();
  let cur: Node[] = [{ path: [], value: data }];
  for (const st of steps) {
    const next: Node[] = [];
    for (const n of cur) {
      const pool = st.descend ? descendants(n) : [n];
      for (const x of pool) next.push(...apply(st.sel, x, data));
    }
    cur = next;
  }
  return cur.map((n) => ({ path: formatPath(n.path), value: n.value }));
}

/** Pesan error JSON.parse -> baris:kolom bila mesin browser melaporkan posisi. */
export function describeJsonError(e: unknown, text: string): string {
  const msg = e instanceof Error ? e.message : String(e);
  const m = /position (\d+)/.exec(msg);
  if (m) {
    const before = text.slice(0, Number(m[1])).split('\n');
    return `${msg} (baris ${before.length}, kolom ${before[before.length - 1].length + 1})`;
  }
  const lc = /line (\d+) column (\d+)/.exec(msg);
  return lc ? `${msg} (baris ${lc[1]}, kolom ${lc[2]})` : msg;
}
