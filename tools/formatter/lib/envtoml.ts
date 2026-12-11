// Parser dan penulis .env dan TOML (subset TOML 1.0 yang lengkap untuk config sehari-hari). Tanpa dependensi.
import { inferType } from './xml';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);

// ============================ .env ============================
function setNested(root: Obj, parts: string[], value: unknown): boolean {
  let cur: Obj = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (cur[p] === undefined) cur[p] = {};
    if (!isObj(cur[p])) return false;
    cur = cur[p] as Obj;
  }
  const last = parts[parts.length - 1];
  if (isObj(cur[last])) return false;
  cur[last] = value;
  return true;
}

/** Parse .env: `KEY=value`, `export KEY=value`, kutip ganda (escape + multibaris) atau tunggal, komentar `#`. Kunci dengan `__` jadi objek bersarang. */
export function parseEnv(text: string, infer = true): Obj {
  const out: Obj = {};
  const src = text.replace(/\r\n?/g, '\n').split('\n');
  for (let i = 0; i < src.length; i++) {
    let line = src[i].trim();
    if (!line || line[0] === '#') continue;
    line = line.replace(/^export\s+/, '');
    const eq = line.indexOf('=');
    if (eq < 0) throw new Error(`.env tidak valid (baris ${i + 1}): tidak ada tanda "=".`);
    const key = line.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(key)) throw new Error(`.env tidak valid (baris ${i + 1}): nama variabel "${key}" tidak sah.`);
    let rest = line.slice(eq + 1).replace(/^[ \t]+/, '');
    let value: string | unknown;
    if (rest[0] === '"') {
      let buf = '', j = 1, closed = false, ln = rest;
      for (;;) {
        while (j < ln.length) {
          const c = ln[j];
          if (c === '\\' && j + 1 < ln.length) { const n = ln[j + 1]; buf += n === 'n' ? '\n' : n === 'r' ? '\r' : n === 't' ? '\t' : n; j += 2; continue; }
          if (c === '"') { closed = true; break; }
          buf += c; j++;
        }
        if (closed || i + 1 >= src.length) break;
        buf += '\n'; ln = src[++i]; j = 0;
      }
      if (!closed) throw new Error(`.env tidak valid (baris ${i + 1}): tanda kutip ganda belum ditutup.`);
      value = buf;
    } else if (rest[0] === "'") {
      const end = rest.indexOf("'", 1);
      if (end < 0) throw new Error(`.env tidak valid (baris ${i + 1}): tanda kutip tunggal belum ditutup.`);
      value = rest.slice(1, end);
    } else {
      rest = rest.replace(/\s+#.*$/, '').trim();
      value = infer ? inferType(rest) : rest;
    }
    const parts = key.includes('__') ? key.split('__').filter(Boolean) : [key];
    if (!setNested(out, parts.length ? parts : [key], value)) out[key] = value;
  }
  return out;
}

export function stringifyEnv(value: unknown): string {
  if (!isObj(value)) throw new Error('.env membutuhkan objek di tingkat teratas.');
  const lines: string[] = [];
  const seg = (s: string) => s.replace(/[^A-Za-z0-9_]/g, '_').toUpperCase();
  const quote = (s: string) => (s === '' ? '' : /[\s#'"$`\\=]/.test(s) ? `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t')}"` : s);
  const walk = (v: unknown, path: string) => {
    if (Array.isArray(v)) { if (!v.length) lines.push(`${path}=`); v.forEach((x, i) => walk(x, `${path}_${i}`)); }
    else if (isObj(v)) { const e = Object.entries(v); if (!e.length && path) lines.push(`${path}=`); for (const [k, x] of e) walk(x, path ? `${path}_${seg(k)}` : seg(k)); }
    else lines.push(`${path}=${v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : quote(String(v))}`);
  };
  walk(value, '');
  return lines.join('\n');
}

// ============================ TOML ============================
class TomlParser {
  p = 0;
  constructor(private s: string) {}
  get line() { let n = 1; for (let i = 0; i < this.p && i < this.s.length; i++) if (this.s[i] === '\n') n++; return n; }
  err(m: string): never { throw new Error(`TOML tidak valid (baris ${this.line}): ${m}`); }
  peek(n = 0) { return this.s[this.p + n]; }
  ws() { while (this.p < this.s.length && (this.s[this.p] === ' ' || this.s[this.p] === '\t')) this.p++; }
  comment() { if (this.peek() === '#') while (this.p < this.s.length && this.s[this.p] !== '\n') this.p++; }
  skipAll() { for (;;) { this.ws(); this.comment(); const c = this.peek(); if (c === '\n' || c === '\r') this.p++; else break; } }
  endLine() { this.ws(); this.comment(); const c = this.peek(); if (c === undefined) return; if (c === '\r') this.p++; if (this.peek() === '\n') this.p++; else if (this.peek() !== undefined) this.err(`karakter tak terduga "${this.peek()}"`); }

  keyPath(): string[] {
    const parts: string[] = [];
    for (;;) {
      this.ws();
      const c = this.peek();
      if (c === '"') parts.push(this.basicString());
      else if (c === "'") parts.push(this.literalString());
      else { const m = /^[A-Za-z0-9_-]+/.exec(this.s.slice(this.p, this.p + 256)); if (!m) this.err('nama kunci tidak sah'); parts.push(m![0]); this.p += m![0].length; }
      this.ws();
      if (this.peek() === '.') this.p++; else break;
    }
    return parts;
  }

  basicString(): string {
    if (this.s.startsWith('"""', this.p)) return this.multiBasic();
    this.p++;
    let out = '';
    for (;;) {
      const c = this.peek();
      if (c === undefined || c === '\n') this.err('string belum ditutup');
      this.p++;
      if (c === '"') return out;
      if (c === '\\') out += this.escape(); else out += c;
    }
  }
  escape(): string {
    const c = this.peek(); this.p++;
    switch (c) {
      case 'b': return '\b'; case 't': return '\t'; case 'n': return '\n'; case 'f': return '\f'; case 'r': return '\r';
      case '"': return '"'; case '\\': return '\\';
      case 'u': case 'U': {
        const len = c === 'u' ? 4 : 8, hex = this.s.slice(this.p, this.p + len);
        if (!new RegExp(`^[0-9a-fA-F]{${len}}$`).test(hex)) this.err('escape \\u tidak sah');
        this.p += len; return String.fromCodePoint(parseInt(hex, 16));
      }
      default: return this.err(`escape "\\${c ?? ''}" tidak dikenal`);
    }
  }
  multiBasic(): string {
    this.p += 3;
    if (this.peek() === '\r') this.p++;
    if (this.peek() === '\n') this.p++;
    let out = '';
    for (;;) {
      if (this.p >= this.s.length) this.err('string multibaris belum ditutup');
      if (this.s.startsWith('"""', this.p)) { let e = 3; while (this.s[this.p + e] === '"' && e < 5) e++; out += '"'.repeat(e - 3); this.p += e; return out; }
      const c = this.s[this.p++];
      if (c === '\\') {
        if (/[ \t]*\r?\n/.test(this.s.slice(this.p, this.p + 40)) && /^[ \t]*\r?\n/.test(this.s.slice(this.p))) { while (/[ \t\r\n]/.test(this.peek() ?? 'x')) this.p++; }
        else out += this.escape();
      } else out += c;
    }
  }
  literalString(): string {
    if (this.s.startsWith("'''", this.p)) {
      this.p += 3;
      if (this.peek() === '\r') this.p++;
      if (this.peek() === '\n') this.p++;
      const end = this.s.indexOf("'''", this.p);
      if (end < 0) this.err('string literal multibaris belum ditutup');
      const out = this.s.slice(this.p, end); this.p = end + 3; return out;
    }
    this.p++;
    const end = this.s.indexOf("'", this.p);
    const nl = this.s.indexOf('\n', this.p);
    if (end < 0 || (nl >= 0 && nl < end)) this.err('string literal belum ditutup');
    const out = this.s.slice(this.p, end); this.p = end + 1; return out;
  }

  value(): unknown {
    this.ws();
    const c = this.peek();
    if (c === '"') return this.basicString();
    if (c === "'") return this.literalString();
    if (c === '[') {
      this.p++;
      const arr: unknown[] = [];
      for (;;) {
        this.skipAll();
        if (this.peek() === ']') { this.p++; return arr; }
        arr.push(this.value());
        this.skipAll();
        if (this.peek() === ',') { this.p++; continue; }
        if (this.peek() === ']') { this.p++; return arr; }
        this.err('array: butuh "," atau "]"');
      }
    }
    if (c === '{') {
      this.p++;
      const o: Obj = {};
      this.ws();
      if (this.peek() === '}') { this.p++; return o; }
      for (;;) {
        this.ws();
        const path = this.keyPath();
        this.ws();
        if (this.peek() !== '=') this.err('butuh "=" setelah kunci');
        this.p++;
        this.assign(o, path, this.value());
        this.ws();
        if (this.peek() === ',') { this.p++; continue; }
        if (this.peek() === '}') { this.p++; return o; }
        this.err('inline table: butuh "," atau "}"');
      }
    }
    const m = /^[^,\]}#\n\r]+/.exec(this.s.slice(this.p));
    if (!m) return this.err('nilai kosong');
    const tok = m[0].trim();
    this.p += m[0].length;
    if (tok === 'true') return true;
    if (tok === 'false') return false;
    if (/^\d{4}-\d{2}-\d{2}([Tt ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?([Zz]|[+-]\d{2}:\d{2})?)?$/.test(tok) || /^\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(tok)) return tok;
    if (/^[+-]?inf$/.test(tok)) return tok[0] === '-' ? -Infinity : Infinity;
    if (/^[+-]?nan$/.test(tok)) return NaN;
    if (/^[+-]?(0|[1-9][0-9_]*)$/.test(tok) && !/__|_$/.test(tok)) return Number(tok.replace(/_/g, ''));
    if (/^0x[0-9a-fA-F_]+$/.test(tok)) return parseInt(tok.slice(2).replace(/_/g, ''), 16);
    if (/^0o[0-7_]+$/.test(tok)) return parseInt(tok.slice(2).replace(/_/g, ''), 8);
    if (/^0b[01_]+$/.test(tok)) return parseInt(tok.slice(2).replace(/_/g, ''), 2);
    if (/^[+-]?(0|[1-9][0-9_]*)(\.[0-9][0-9_]*)?([eE][+-]?[0-9_]+)?$/.test(tok) && !/__|_$|_[eE.]|[eE.]_/.test(tok)) return Number(tok.replace(/_/g, ''));
    return this.err(`nilai tidak dikenal: ${tok}`);
  }

  assign(target: Obj, path: string[], v: unknown) {
    let cur = target;
    for (let i = 0; i < path.length - 1; i++) {
      const k = path[i];
      if (cur[k] === undefined) cur[k] = {};
      const n = cur[k];
      if (Array.isArray(n) && n.length && isObj(n[n.length - 1])) cur = n[n.length - 1] as Obj;
      else if (isObj(n)) cur = n;
      else this.err(`kunci "${k}" sudah dipakai sebagai nilai`);
    }
    const last = path[path.length - 1];
    if (Object.prototype.hasOwnProperty.call(cur, last)) this.err(`kunci "${path.join('.')}" didefinisikan dua kali`);
    cur[last] = v;
  }

  table(root: Obj, path: string[], isArray: boolean): Obj {
    let cur = root;
    for (let i = 0; i < path.length; i++) {
      const k = path[i], last = i === path.length - 1;
      if (last && isArray) {
        if (cur[k] === undefined) cur[k] = [];
        if (!Array.isArray(cur[k])) this.err(`"${path.join('.')}" bukan array tabel`);
        const o: Obj = {}; (cur[k] as unknown[]).push(o); return o;
      }
      if (cur[k] === undefined) cur[k] = {};
      const n = cur[k];
      if (Array.isArray(n) && n.length && isObj(n[n.length - 1])) cur = n[n.length - 1] as Obj;
      else if (isObj(n)) cur = n;
      else this.err(`kunci "${k}" sudah dipakai sebagai nilai`);
    }
    return cur;
  }

  parse(): Obj {
    const root: Obj = {};
    let cur = root;
    for (;;) {
      this.skipAll();
      if (this.p >= this.s.length) return root;
      if (this.peek() === '[') {
        const isArr = this.peek(1) === '[';
        this.p += isArr ? 2 : 1;
        const path = this.keyPath();
        this.ws();
        if (isArr ? !this.s.startsWith(']]', this.p) : this.peek() !== ']') this.err(`header ${isArr ? '[[' : '['} tidak ditutup`);
        this.p += isArr ? 2 : 1;
        cur = this.table(root, path, isArr);
        this.endLine();
      } else {
        const path = this.keyPath();
        this.ws();
        if (this.peek() !== '=') this.err('butuh "=" setelah kunci');
        this.p++;
        this.assign(cur, path, this.value());
        this.endLine();
      }
    }
  }
}

export function parseToml(text: string): Obj { return new TomlParser(text.replace(/^\uFEFF/, '')).parse(); }

const tomlKey = (k: string) => (/^[A-Za-z0-9_-]+$/.test(k) ? k : tomlStr(k));
function tomlStr(s: string): string {
  return '"' + s.replace(/[\\"\u0000-\u001f\u007f]/g, (c) => (c === '\\' ? '\\\\' : c === '"' ? '\\"' : c === '\n' ? '\\n' : c === '\t' ? '\\t' : c === '\r' ? '\\r' : c === '\b' ? '\\b' : c === '\f' ? '\\f' : '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))) + '"';
}
function tomlVal(v: unknown): string {
  if (typeof v === 'string') return tomlStr(v);
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number') return Number.isNaN(v) ? 'nan' : v === Infinity ? 'inf' : v === -Infinity ? '-inf' : String(v);
  if (typeof v === 'bigint') return v.toString();
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return `[${v.map(tomlVal).join(', ')}]`;
  if (isObj(v)) { const e = Object.entries(v).filter(([, x]) => x !== null && x !== undefined); return e.length ? `{ ${e.map(([k, x]) => `${tomlKey(k)} = ${tomlVal(x)}`).join(', ')} }` : '{}'; }
  return '""';
}

export function stringifyToml(value: unknown): string {
  if (!isObj(value)) throw new Error('TOML membutuhkan objek di tingkat teratas.');
  const out: string[] = [];
  const emit = (o: Obj, path: string[]) => {
    const simple: [string, unknown][] = [], tables: [string, Obj][] = [], arrTables: [string, Obj[]][] = [];
    for (const [k, v] of Object.entries(o)) {
      if (isObj(v)) tables.push([k, v]);
      else if (Array.isArray(v) && v.length && v.every(isObj)) arrTables.push([k, v as Obj[]]);
      else simple.push([k, v]);
    }
    for (const [k, v] of simple) out.push(v === null || v === undefined ? `# ${tomlKey(k)} = null (TOML tidak punya null)` : `${tomlKey(k)} = ${tomlVal(v)}`);
    for (const [k, v] of tables) {
      const p = [...path, k], hasOwn = Object.values(v).some((x) => !isObj(x) && !(Array.isArray(x) && x.length && x.every(isObj)));
      if (hasOwn || !Object.keys(v).length) { if (out.length) out.push(''); out.push(`[${p.map(tomlKey).join('.')}]`); }
      emit(v, p);
    }
    for (const [k, arr] of arrTables) {
      const p = [...path, k];
      for (const item of arr) { if (out.length) out.push(''); out.push(`[[${p.map(tomlKey).join('.')}]]`); emit(item, p); }
    }
  };
  emit(value, []);
  return out.join('\n');
}
