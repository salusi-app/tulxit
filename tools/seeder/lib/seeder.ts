// Generator seeder data palsu: pengguna menentukan kolom dan tipe datanya, hasilnya SQL INSERT / JSON / CSV / seeder Laravel.
// Memakai kamus data lokal yang sama dengan Generator → Data palsu. Sengaja TIDAK ada tipe NIK/NPWP/rekening bank.
import { CITIES, COMPANY_A, COMPANY_B, FIRST_F, FIRST_M, JOBS, LAST, PHONE_PREFIX, STREETS, mulberry32, seedFrom } from '../../generator/lib/fake';
import { generateLorem } from '../../generator/lib/lorem';

export type ColType =
  | 'autoinc' | 'uuid' | 'fullname' | 'firstname' | 'lastname' | 'email' | 'username' | 'phone' | 'address' | 'city' | 'province' | 'postal'
  | 'company' | 'job' | 'sentence' | 'paragraph' | 'int' | 'decimal' | 'price' | 'bool' | 'date' | 'datetime' | 'timestamp'
  | 'pick' | 'pattern' | 'constant' | 'url' | 'ip' | 'color' | 'null';
export const COL_GROUPS: { group: 'key' | 'person' | 'place' | 'text' | 'number' | 'time' | 'other'; types: ColType[] }[] = [
  { group: 'key', types: ['autoinc', 'uuid'] },
  { group: 'person', types: ['fullname', 'firstname', 'lastname', 'email', 'username', 'phone', 'company', 'job'] },
  { group: 'place', types: ['address', 'city', 'province', 'postal'] },
  { group: 'text', types: ['sentence', 'paragraph', 'pick', 'pattern', 'constant'] },
  { group: 'number', types: ['int', 'decimal', 'price', 'bool'] },
  { group: 'time', types: ['date', 'datetime', 'timestamp'] },
  { group: 'other', types: ['url', 'ip', 'color', 'null'] },
];
export const ALL_TYPES = COL_GROUPS.flatMap((g) => g.types);
export type Opts = Record<string, string>;
export interface Column { id: string; name: string; type: ColType; nullPct: number; opts: Opts }
export type Cell = string | number | boolean | null;
export type Format = 'sql' | 'json' | 'csv' | 'laravel';
export type Dialect = 'mysql' | 'postgres' | 'sqlite';

export const MAX_ROWS = 5000;
export const DEFAULT_NAME: Record<ColType, string> = {
  autoinc: 'id', uuid: 'uuid', fullname: 'nama', firstname: 'nama_depan', lastname: 'nama_belakang', email: 'email', username: 'username', phone: 'telepon', address: 'alamat', city: 'kota', province: 'provinsi', postal: 'kode_pos',
  company: 'perusahaan', job: 'jabatan', sentence: 'deskripsi', paragraph: 'catatan', int: 'jumlah', decimal: 'nilai', price: 'harga', bool: 'aktif', date: 'tanggal', datetime: 'created_at', timestamp: 'waktu', pick: 'status', pattern: 'kode', constant: 'konstan', url: 'url', ip: 'ip', color: 'warna', null: 'kosong',
};
export function defaultOpts(type: ColType): Opts {
  switch (type) {
    case 'autoinc': return { start: '1' };
    case 'int': return { min: '1', max: '100' };
    case 'decimal': return { min: '0', max: '1000', decimals: '2' };
    case 'price': return { min: '10000', max: '5000000' };
    case 'bool': return { truePct: '80' };
    case 'date': return { from: '2020-01-01', to: '2025-12-31' };
    case 'datetime': case 'timestamp': return { from: '2024-01-01', to: '2025-12-31' };
    case 'pick': return { list: 'pending, paid, shipped, done, cancelled' };
    case 'pattern': return { pattern: 'INV-{n:5}' };
    case 'constant': return { value: '' };
    default: return {};
  }
}
let uid = 0;
export const newColumn = (type: ColType, name?: string, opts?: Opts, nullPct = 0): Column => ({ id: `c${++uid}`, name: name ?? DEFAULT_NAME[type], type, nullPct, opts: { ...defaultOpts(type), ...opts } });

export const PRESETS: Record<'users' | 'products' | 'orders', { table: string; make: () => Column[] }> = {
  users: { table: 'users', make: () => [newColumn('autoinc'), newColumn('fullname', 'nama'), newColumn('email'), newColumn('phone'), newColumn('city'), newColumn('date', 'tanggal_lahir', { from: '1960-01-01', to: '2005-12-31' }), newColumn('bool', 'aktif'), newColumn('datetime', 'created_at')] },
  products: { table: 'products', make: () => [newColumn('autoinc'), newColumn('pattern', 'sku', { pattern: 'SKU-{a:3}-{d:4}' }), newColumn('pick', 'nama_produk', { list: 'Kopi Arabika, Teh Melati, Gula Aren, Madu Hutan, Keripik Singkong, Sambal Roa' }), newColumn('price', 'harga'), newColumn('int', 'stok', { min: '0', max: '500' }), newColumn('bool', 'aktif'), newColumn('datetime', 'created_at')] },
  orders: { table: 'orders', make: () => [newColumn('autoinc'), newColumn('pattern', 'kode', { pattern: 'INV-{n:5}' }), newColumn('fullname', 'pelanggan'), newColumn('price', 'total'), newColumn('pick', 'status'), newColumn('datetime', 'dibayar_pada', {}, 20), newColumn('datetime', 'created_at')] },
};

export const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;
const num = (s: string | undefined, label: string): number => { const n = Number((s ?? '').trim()); if ((s ?? '').trim() === '' || !Number.isFinite(n)) throw new Error(`${label}: angka tidak valid.`); return n; };
const isoDay = (s: string | undefined, label: string): number => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s ?? '').trim());
  const t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
  if (!m || Number.isNaN(t) || new Date(t).getUTCDate() !== +m[3]) throw new Error(`${label}: tanggal harus berformat YYYY-MM-DD.`);
  return t;
};
export const splitList = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

/** Kembalikan daftar masalah (kosong = valid). Pesan memuat nama kolom agar mudah dicari. */
export function validate(table: string, cols: Column[], count: number): string[] {
  const e: string[] = [];
  if (!IDENT.test(table)) e.push(`Nama tabel "${table}" tidak valid (huruf, angka, garis bawah; tidak diawali angka).`);
  if (!Number.isInteger(count) || count < 1 || count > MAX_ROWS) e.push(`Jumlah baris harus bilangan bulat 1–${MAX_ROWS.toLocaleString('id-ID')}.`);
  if (!cols.length) e.push('Tambahkan minimal satu kolom.');
  const seen = new Set<string>();
  for (const c of cols) {
    if (!IDENT.test(c.name)) e.push(`Nama kolom "${c.name}" tidak valid (huruf, angka, garis bawah; tidak diawali angka).`);
    else if (seen.has(c.name.toLowerCase())) e.push(`Nama kolom "${c.name}" dipakai lebih dari sekali.`);
    seen.add(c.name.toLowerCase());
    if (!(c.nullPct >= 0 && c.nullPct <= 100)) e.push(`${c.name}: persen NULL harus 0–100.`);
    try { compile(c); } catch (x) { e.push(`${c.name}: ${(x as Error).message.replace(/^[^:]*: /, '')}`); }
  }
  return e;
}

type Person = { first: string; last: string; female: boolean };
type Place = (typeof CITIES)[number];
interface Ctx { r: () => number; ri: (n: number) => number; i: number; person: Person; place: Place }
type Gen = (x: Ctx) => Cell;
const pad = (n: number, w: number) => String(n).padStart(w, '0');
const slugOf = (p: Person) => `${p.first}.${p.last}`.toLowerCase().replace(/[^a-z.]/g, '');
const ALNUM = 'abcdefghijklmnopqrstuvwxyz0123456789', UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function expandPattern(p: string, n: number, r: () => number): string {
  return p.replace(/\{(n|d|a|x)(?::(\d{1,3}))?\}/g, (_m, k: string, len?: string) => {
    const L = len ? Number(len) : undefined;
    if (k === 'n') return L ? pad(n, L) : String(n);
    const l = L ?? (k === 'd' ? 4 : k === 'a' ? 3 : 6);
    let s = ''; for (let j = 0; j < l; j++) s += k === 'd' ? String(Math.floor(r() * 10)) : k === 'a' ? UP[Math.floor(r() * 26)] : ALNUM[Math.floor(r() * 36)];
    return s;
  });
}

/** Ubah definisi kolom jadi fungsi pembuat nilai; melempar Error bila opsi tidak valid. */
export function compile(c: Column): Gen {
  const o = c.opts;
  switch (c.type) {
    case 'autoinc': { const s = num(o.start, 'Mulai dari'); if (!Number.isInteger(s)) throw new Error('Mulai dari: harus bilangan bulat.'); return (x) => s + x.i; }
    case 'uuid': return (x) => { const b = Array.from({ length: 16 }, () => x.ri(256)); b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80; const h = b.map((v) => v.toString(16).padStart(2, '0')).join(''); return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`; };
    case 'fullname': return (x) => `${x.person.first} ${x.person.last}`;
    case 'firstname': return (x) => x.person.first;
    case 'lastname': return (x) => x.person.last;
    case 'email': return (x) => `${slugOf(x.person)}${x.ri(100)}@${x.ri(2) ? 'example.com' : 'example.org'}`;
    case 'username': return (x) => `${slugOf(x.person).replace('.', '_')}${x.ri(1000)}`;
    case 'phone': return (x) => `${PHONE_PREFIX[x.ri(PHONE_PREFIX.length)]}${pad(x.ri(100000000), 8)}`;
    case 'address': return (x) => `Jl. ${STREETS[x.ri(STREETS.length)]} No. ${1 + x.ri(200)}, RT ${pad(1 + x.ri(12), 2)}/RW ${pad(1 + x.ri(10), 2)}`;
    case 'city': return (x) => x.place[0];
    case 'province': return (x) => x.place[1];
    case 'postal': return (x) => `${x.place[2]}${pad(x.ri(1000), 3)}`;
    case 'company': return (x) => `PT ${COMPANY_A[x.ri(COMPANY_A.length)]} ${COMPANY_B[x.ri(COMPANY_B.length)]}`;
    case 'job': return (x) => JOBS[x.ri(JOBS.length)];
    case 'sentence': return (x) => generateLorem({ lang: 'id', unit: 'sentences', count: 1, classicStart: false, html: false }, x.r);
    case 'paragraph': return (x) => generateLorem({ lang: 'id', unit: 'paragraphs', count: 1, classicStart: false, html: false }, x.r);
    case 'int': { const a = Math.ceil(num(o.min, 'Minimum')), b = Math.floor(num(o.max, 'Maksimum')); if (a > b) throw new Error('Maksimum: harus ≥ minimum.'); return (x) => a + Math.floor(x.r() * (b - a + 1)); }
    case 'decimal': {
      const a = num(o.min, 'Minimum'), b = num(o.max, 'Maksimum'), d = num(o.decimals, 'Desimal');
      if (a > b) throw new Error('Maksimum: harus ≥ minimum.');
      if (!Number.isInteger(d) || d < 0 || d > 8) throw new Error('Desimal: 0–8.');
      return (x) => Number((a + x.r() * (b - a)).toFixed(d));
    }
    case 'price': { const a = num(o.min, 'Minimum'), b = num(o.max, 'Maksimum'); if (a > b) throw new Error('Maksimum: harus ≥ minimum.'); const step = b - a >= 10000 ? 500 : 1; return (x) => Math.min(b, Math.max(a, Math.round((a + x.r() * (b - a)) / step) * step)); }
    case 'bool': { const p = num(o.truePct, '% true'); if (p < 0 || p > 100) throw new Error('% true: 0–100.'); return (x) => x.r() * 100 < p; }
    case 'date': case 'datetime': case 'timestamp': {
      const a = isoDay(o.from, 'Dari'), b = isoDay(o.to, 'Sampai');
      if (a > b) throw new Error('Sampai: harus sama atau setelah "Dari".');
      const end = b + 86399000;
      return (x) => {
        if (c.type === 'date') return new Date(a + Math.floor(x.r() * ((b - a) / 86400000 + 1)) * 86400000).toISOString().slice(0, 10);
        const t = new Date(Math.floor((a + x.r() * (end - a)) / 1000) * 1000);
        return c.type === 'timestamp' ? Math.floor(t.getTime() / 1000) : t.toISOString().slice(0, 19).replace('T', ' ');
      };
    }
    case 'pick': { const l = splitList(o.list ?? ''); if (!l.length) throw new Error('Daftar pilihan: isi minimal satu nilai (pisahkan dengan koma).'); return (x) => l[x.ri(l.length)]; }
    case 'pattern': { const p = o.pattern ?? ''; if (!p) throw new Error('Pola: tidak boleh kosong.'); return (x) => expandPattern(p, x.i + 1, x.r); }
    case 'constant': { const v = o.value ?? ''; return () => v; }
    case 'url': return (x) => `https://example.com/${slugOf(x.person)}/${1 + x.ri(9999)}`;
    case 'ip': return (x) => `10.${x.ri(256)}.${x.ri(256)}.${1 + x.ri(254)}`;
    case 'color': return (x) => '#' + Array.from({ length: 6 }, () => '0123456789abcdef'[x.ri(16)]).join('');
    case 'null': return () => null;
  }
}

export interface Generated { names: string[]; rows: Cell[][] }
export function generate(table: string, cols: Column[], count: number, seed: string): Generated {
  const errs = validate(table, cols, count);
  if (errs.length) throw new Error(errs[0]);
  const r = mulberry32(seedFrom(seed));
  const ri = (n: number) => Math.floor(r() * n);
  const gens = cols.map(compile);
  const rows: Cell[][] = [];
  for (let i = 0; i < count; i++) {
    const female = r() < 0.5;
    const person: Person = { female, first: (female ? FIRST_F : FIRST_M)[ri((female ? FIRST_F : FIRST_M).length)], last: LAST[ri(LAST.length)] };
    const x: Ctx = { r, ri, i, person, place: CITIES[ri(CITIES.length)] };
    rows.push(cols.map((c, k) => {
      const v = gens[k](x);
      if (c.nullPct > 0 && c.type !== 'autoinc' && r() * 100 < c.nullPct) return null;
      return v;
    }));
  }
  return { names: cols.map((c) => c.name), rows };
}

// ---------- keluaran ----------
const sqlStr = (s: string, d: Dialect) => `'${(d === 'mysql' ? s.replace(/\\/g, '\\\\') : s).replace(/'/g, "''")}'`;
const sqlVal = (v: Cell, d: Dialect) => (v === null ? 'NULL' : typeof v === 'boolean' ? (d === 'sqlite' ? (v ? '1' : '0') : v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? String(v) : sqlStr(v, d));
export function toSqlInsert(table: string, g: Generated, d: Dialect, batch = 100): string {
  const q = (n: string) => (d === 'mysql' ? `\`${n}\`` : `"${n}"`);
  const head = `INSERT INTO ${q(table)} (${g.names.map(q).join(', ')}) VALUES\n`;
  const out: string[] = [];
  for (let i = 0; i < g.rows.length; i += batch) out.push(head + g.rows.slice(i, i + batch).map((r) => `  (${r.map((v) => sqlVal(v, d)).join(', ')})`).join(',\n') + ';');
  return out.join('\n\n') + '\n';
}
export const toJsonRows = (g: Generated) => JSON.stringify(g.rows.map((r) => Object.fromEntries(g.names.map((n, i) => [n, r[i]]))), null, 2) + '\n';
const csvCell = (v: Cell) => { if (v === null) return ''; const s = String(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsvRows = (g: Generated) => [g.names.join(','), ...g.rows.map((r) => r.map(csvCell).join(','))].join('\r\n') + '\r\n';
const phpStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const phpVal = (v: Cell) => (v === null ? 'null' : typeof v === 'boolean' ? String(v) : typeof v === 'number' ? String(v) : phpStr(v));
export const studly = (t: string) => t.split(/[^A-Za-z0-9]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
export function toLaravel(table: string, g: Generated, chunk = 100): string {
  const calls: string[] = [];
  for (let i = 0; i < g.rows.length; i += chunk) {
    const rows = g.rows.slice(i, i + chunk).map((r) => `            [${g.names.map((n, k) => `${phpStr(n)} => ${phpVal(r[k])}`).join(', ')}],`).join('\n');
    calls.push(`        DB::table(${phpStr(table)})->insert([\n${rows}\n        ]);`);
  }
  return `<?php\n\nnamespace Database\\Seeders;\n\nuse Illuminate\\Database\\Seeder;\nuse Illuminate\\Support\\Facades\\DB;\n\nclass ${studly(table)}Seeder extends Seeder\n{\n    public function run(): void\n    {\n${calls.join('\n\n')}\n    }\n}\n`;
}
export function render(table: string, g: Generated, format: Format, dialect: Dialect): { code: string; filename: string; mime: string } {
  switch (format) {
    case 'sql': return { code: toSqlInsert(table, g, dialect), filename: `${table}.sql`, mime: 'application/sql' };
    case 'json': return { code: toJsonRows(g), filename: `${table}.json`, mime: 'application/json' };
    case 'csv': return { code: toCsvRows(g), filename: `${table}.csv`, mime: 'text/csv' };
    case 'laravel': return { code: toLaravel(table, g), filename: `${studly(table)}Seeder.php`, mime: 'text/x-php' };
  }
}
