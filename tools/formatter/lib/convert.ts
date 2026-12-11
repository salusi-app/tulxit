// Konversi JSON <-> YAML <-> XML <-> CSV <-> Properties <-> .env <-> TOML lewat nilai JS sebagai perantara.
import { describeJsonError } from './json';
import { parseEnv, parseToml, stringifyEnv, stringifyToml } from './envtoml';
import { beautifyXml, inferType, jsToXml, parseXml, xmlDeclaration, xmlToJs } from './xml';

export type Fmt = 'json' | 'yaml' | 'xml' | 'csv' | 'properties' | 'env' | 'toml';
export const FORMATS: { id: Fmt; label: string }[] = [
  { id: 'json', label: 'JSON' }, { id: 'yaml', label: 'YAML' }, { id: 'xml', label: 'XML' }, { id: 'csv', label: 'CSV' }, { id: 'properties', label: 'Properties' }, { id: 'env', label: '.env' }, { id: 'toml', label: 'TOML' },
];

export interface ConvertOptions { infer: boolean; indent: number | 'tab'; csvDelimiter?: string }
const indentStr = (i: number | 'tab') => (i === 'tab' ? '\t' : ' '.repeat(i));

// ---------- CSV ----------
export function detectDelimiter(text: string): string {
  const first = text.split(/\r?\n/, 1)[0] ?? '';
  const counts = [',', ';', '\t', '|'].map((d) => [d, first.split(d).length - 1] as const);
  const best = counts.reduce((a, b) => (b[1] > a[1] ? b : a));
  return best[1] > 0 ? best[0] : ',';
}

export function parseCsv(text: string, delim: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', i = 0, inQ = false, line = 1;
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  while (i < src.length) {
    const c = src[i];
    if (inQ) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i += 2; continue; } inQ = false; i++; continue; }
      if (c === '\n') line++;
      field += c; i++;
    } else if (c === '"' && field === '') { inQ = true; i++; }
    else if (c === delim) { row.push(field); field = ''; i++; }
    else if (c === '\r' || c === '\n') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = ''; i++; line++;
    } else { field += c; i++; }
  }
  if (inQ) throw new Error(`CSV tidak valid: tanda kutip yang dibuka di baris ${line} belum ditutup.`);
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

export function csvToValue(rows: string[][], infer: boolean): Record<string, unknown>[] {
  if (!rows.length) return [];
  const seen = new Map<string, number>();
  const head = rows[0].map((h) => {
    const n = (seen.get(h) ?? 0) + 1;
    seen.set(h, n);
    return n > 1 ? `${h}_${n}` : h;
  });
  return rows.slice(1).filter((r) => r.some((x) => x !== '')).map((r) => Object.fromEntries(head.map((h, i) => [h, infer ? inferType(r[i] ?? '') : (r[i] ?? '')])));
}

function flat(v: unknown, prefix: string, out: Record<string, string>) {
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const entries = Object.entries(v);
    if (!entries.length && prefix) out[prefix] = '';
    for (const [k, x] of entries) flat(x, prefix ? `${prefix}.${k}` : k, out);
  } else out[prefix || 'value'] = v === null || v === undefined ? '' : Array.isArray(v) ? JSON.stringify(v) : String(v);
}

export function stringifyCsv(rows: string[][], delim: string): string {
  const q = (s: string) => (s.includes(delim) || /["\r\n]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  return rows.map((r) => r.map(q).join(delim)).join('\n');
}

export function valueToCsv(value: unknown, delim: string): string {
  if (Array.isArray(value) && value.every((r) => Array.isArray(r))) return stringifyCsv(value.map((r) => (r as unknown[]).map((x) => (x === null || x === undefined ? '' : String(x)))), delim);
  const list = Array.isArray(value) ? value : [value];
  const flats = list.map((r) => { const o: Record<string, string> = {}; flat(r, '', o); return o; });
  const cols: string[] = [];
  for (const f of flats) for (const k of Object.keys(f)) if (!cols.includes(k)) cols.push(k);
  return stringifyCsv([cols, ...flats.map((f) => cols.map((c) => f[c] ?? ''))], delim);
}

// ---------- Properties ----------
const unescProp = (s: string) => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, g: string) => (g[0] === 'u' && g.length === 5 ? String.fromCharCode(parseInt(g.slice(1), 16)) : ({ t: '\t', n: '\n', r: '\r', f: '\f' } as Record<string, string>)[g] ?? g));

function setPath(root: Record<string, unknown>, key: string, value: unknown): boolean {
  const tokens = [...key.matchAll(/([^.\[\]]+)|\[(\d+)\]/g)].map((m) => (m[2] !== undefined ? Number(m[2]) : m[1]));
  if (!tokens.length || tokens.join('.') .length === 0) return false;
  let cur: any = root;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i], last = i === tokens.length - 1;
    if (last) { if (cur[t] !== undefined && typeof cur[t] === 'object') return false; cur[t] = value; return true; }
    if (cur[t] === undefined) cur[t] = typeof tokens[i + 1] === 'number' ? [] : {};
    else if (typeof cur[t] !== 'object' || cur[t] === null) return false;
    if (typeof tokens[i + 1] === 'number' !== Array.isArray(cur[t])) return false;
    cur = cur[t];
  }
  return true;
}

export function parseProperties(text: string, infer: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].replace(/^[ \t\f]+/, '');
    if (!line || line[0] === '#' || line[0] === '!') continue;
    while (/(^|[^\\])(\\\\)*\\$/.test(line) && i + 1 < lines.length) line = line.slice(0, -1) + lines[++i].replace(/^[ \t\f]+/, '');
    let k = 0;
    while (k < line.length && !/[=:\s]/.test(line[k])) k += line[k] === '\\' ? 2 : 1;
    const key = unescProp(line.slice(0, k));
    let rest = line.slice(k).replace(/^[ \t\f]*[=:]?[ \t\f]*/, '');
    rest = unescProp(rest);
    const val = infer ? inferType(rest) : rest;
    if (!setPath(out, key, val)) out[key] = val;
  }
  return out;
}

export function stringifyProperties(value: unknown): string {
  if (!value || typeof value !== 'object') throw new Error('Properties membutuhkan objek atau array di tingkat teratas.');
  const lines: string[] = [];
  const escKey = (s: string) => s.replace(/\\/g, '\\\\').replace(/([ =:#!])/g, '\\$1');
  const escVal = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t').replace(/^ /, '\\ ');
  const walk = (v: unknown, path: string) => {
    if (Array.isArray(v)) { if (!v.length) lines.push(`${path}=`); v.forEach((x, i) => walk(x, `${path}[${i}]`)); }
    else if (v && typeof v === 'object') { const e = Object.entries(v); if (!e.length && path) lines.push(`${path}=`); for (const [k, x] of e) walk(x, path ? `${path}.${escKey(k)}` : escKey(k)); }
    else lines.push(`${path}=${v === null || v === undefined ? '' : escVal(String(v))}`);
  };
  walk(value, '');
  return lines.join('\n');
}

// ---------- YAML (library `yaml`, dimuat lazy) ----------
async function yamlLib() { return (await import('yaml')) as typeof import('yaml'); }

export function yamlErrorText(e: { message: string; linePos?: readonly { line: number; col: number }[] }): string {
  const first = e.message.split('\n')[0];
  return /line \d+/.test(first) || !e.linePos?.[0] ? first : `${first} (baris ${e.linePos[0].line}, kolom ${e.linePos[0].col})`;
}

export async function parseYaml(text: string): Promise<unknown> {
  const { parseDocument } = await yamlLib();
  const doc = parseDocument(text);
  if (doc.errors.length) throw new Error(yamlErrorText(doc.errors[0] as any));
  return doc.toJS();
}

// ---------- Pipeline ----------
export async function parseAs(fmt: Fmt, text: string, o: ConvertOptions): Promise<unknown> {
  if (!text.trim()) throw new Error('Input kosong.');
  switch (fmt) {
    case 'json': try { return JSON.parse(text); } catch (e) { throw new Error(describeJsonError(e, text)); }
    case 'yaml': return parseYaml(text);
    case 'xml': return xmlToJs(parseXml(text), o.infer);
    case 'csv': { const d = o.csvDelimiter || detectDelimiter(text); return csvToValue(parseCsv(text, d), o.infer); }
    case 'properties': return parseProperties(text, o.infer);
    case 'env': return parseEnv(text, o.infer);
    case 'toml': return parseToml(text);
  }
}

export async function stringifyAs(fmt: Fmt, value: unknown, o: ConvertOptions): Promise<string> {
  switch (fmt) {
    case 'json': return JSON.stringify(value, null, o.indent === 'tab' ? '\t' : o.indent);
    case 'yaml': { const { stringify } = await yamlLib(); return stringify(value, { indent: o.indent === 'tab' ? 2 : o.indent, lineWidth: 0 }).replace(/\n$/, ''); }
    case 'xml': return `${xmlDeclaration}\n${beautifyXml(jsToXml(value), indentStr(o.indent))}`;
    case 'csv': return valueToCsv(value, o.csvDelimiter || ',');
    case 'properties': return stringifyProperties(value);
    case 'env': return stringifyEnv(value);
    case 'toml': return stringifyToml(value);
  }
}

export async function convert(from: Fmt, to: Fmt, text: string, o: ConvertOptions): Promise<string> {
  return stringifyAs(to, await parseAs(from, text, o), o);
}
