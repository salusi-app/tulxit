// Uji password, passphrase, dan data palsu. Jalankan: npm run check:generator2
import { eq, throws, finish } from '../formatter/check-util';
import { randomInt, generatePassword, generatePassphrase, strength, SETS, type PwOptions } from './lib/password';
import { WORDS } from './lib/wordlist';
import { fakeRows, toCsv, toJson, toNdjson, toSql, FAKE_FIELDS, seedFrom } from './lib/fake';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// randomInt tanpa bias
{ const c = new Array(6).fill(0); for (let i = 0; i < 60000; i++) c[randomInt(6)]++; eq('randomInt(6) merata (±5%)', c.every((n) => Math.abs(n - 10000) < 500), true); }
eq('randomInt batas', [randomInt(1), (() => { for (let i = 0; i < 200; i++) { const v = randomInt(3); if (v < 0 || v > 2 || !Number.isInteger(v)) return false; } return true; })()], [0, true]);
throws('randomInt tidak valid', () => randomInt(0), /tidak valid/);

// password
const base: PwOptions = { length: 20, lower: true, upper: true, digits: true, symbols: true, noAmbiguous: false };
{ let bad = 0; for (let i = 0; i < 500; i++) { const p = generatePassword({ ...base, length: 4 + (i % 30) }).value; if (!/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/[0-9]/.test(p) || !/[^A-Za-z0-9]/.test(p) || p.length !== 4 + (i % 30)) bad++; } eq('500 password memuat tiap jenis & panjang tepat (panjang 4–33)', bad, 0); }
eq('tanpa ambigu', Array.from({ length: 300 }, () => generatePassword({ ...base, noAmbiguous: true }).value).every((p) => !/[Il1O0o|`'"]/.test(p)), true);
eq('hanya digit', /^\d{12}$/.test(generatePassword({ ...base, length: 12, lower: false, upper: false, symbols: false }).value), true);
eq('simbol kustom', Array.from({ length: 100 }, () => generatePassword({ ...base, lower: false, upper: false, digits: false, symbolSet: '#$' }).value).every((p) => /^[#$]+$/.test(p)), true);
eq('entropi: 20 karakter, pool 86, tidak melebihi batas atas log2(pool)*20', ((r) => [r.pool, r.bits <= Math.floor(20 * Math.log2(86)), r.bits >= 124])(generatePassword(base)), [SETS.lower.length + SETS.upper.length + SETS.digits.length + SETS.symbols.length, true, true]);
eq('entropi digit 12 = 39 bit', generatePassword({ ...base, length: 12, lower: false, upper: false, symbols: false }).bits >= 38 && generatePassword({ ...base, length: 12, lower: false, upper: false, symbols: false }).bits <= 39, true);
eq('semua unik (1000)', new Set(Array.from({ length: 1000 }, () => generatePassword(base).value)).size, 1000);
{ const idx = new Map([...new Set([...SETS.lower, ...SETS.upper, ...SETS.digits, ...SETS.symbols])].map((c, i) => [c, i])); const f = new Array(idx.size).fill(0); let n = 0; for (let i = 0; i < 3000; i++) for (const ch of generatePassword({ ...base, length: 30 }).value) { f[idx.get(ch)!]++; n++; } const exp = n / idx.size; eq('distribusi karakter wajar (tiap karakter 50%–150% dari rata-rata)', f.every((x) => x > exp * 0.5 && x < exp * 1.5), true); }
throws('tanpa set', () => generatePassword({ ...base, lower: false, upper: false, digits: false, symbols: false }), /minimal satu jenis/);
throws('panjang kurang', () => generatePassword({ ...base, length: 3 }), /Panjang minimal 4/);
throws('panjang kelebihan', () => generatePassword({ ...base, length: 300 }), /maksimal 256/);

// passphrase + daftar kata
eq('daftar kata: unik, a–z, 3–8 huruf', [new Set(WORDS).size === WORDS.length, WORDS.every((w) => /^[a-z]{3,8}$/.test(w)), WORDS.length >= 256], [true, true, true]);
console.log(`  INFO daftar kata: ${WORDS.length} kata = ${Math.log2(WORDS.length).toFixed(2)} bit/kata`);
{ const p = generatePassphrase({ words: 5, separator: '-', capitalize: false, number: false }); eq('passphrase 5 kata', [p.value.split('-').length, p.value.split('-').every((w) => WORDS.includes(w)), p.bits], [5, true, Math.floor(5 * Math.log2(WORDS.length))]); }
{ const p = generatePassphrase({ words: 4, separator: ' ', capitalize: true, number: true }); eq('kapital + angka', [p.value.split(' ').every((w) => /^[A-Z]/.test(w)), /\d/.test(p.value), p.bits > Math.floor(4 * Math.log2(WORDS.length))], [true, true, true]); }
throws('kata terlalu sedikit', () => generatePassphrase({ words: 2, separator: '-', capitalize: false, number: false }), /3–20/);
eq('strength', [20, 45, 70, 100].map((b) => strength(b).label), ['Lemah', 'Sedang', 'Kuat', 'Sangat kuat']);

// data palsu
const all = [...FAKE_FIELDS];
const a = fakeRows(50, all, 'seed1'), b = fakeRows(50, all, 'seed1'), c = fakeRows(50, all, 'seed2');
eq('deterministik: seed sama -> sama persis', JSON.stringify(a), JSON.stringify(b));
eq('seed beda -> beda', JSON.stringify(a) === JSON.stringify(c), false);
eq('seed numerik = seed teks lewat hash', JSON.stringify(fakeRows(3, ['nama'], seedFrom('x'))), JSON.stringify(fakeRows(3, ['nama'], 'x')));
eq('kolom terpilih saja, urut sesuai pilihan', Object.keys(fakeRows(2, ['kota', 'nama'], 1)[0]), ['kota', 'nama']);
eq('format kolom', a.every((r) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(String(r.id)) && /@example\.(com|org)$/.test(String(r.email)) && /^08\d{10}$/.test(String(r.telepon)) && /^\d{5}$/.test(String(r.kode_pos)) && /^(19[6-9]\d|200\d)-\d\d-\d\d$/.test(String(r.tanggal_lahir)) && typeof r.aktif === 'boolean' && Number.isInteger(r.saldo)), true);
eq('tanggal lahir valid kalender', a.every((r) => { const d = new Date(String(r.tanggal_lahir) + 'T00:00:00Z'); return d.toISOString().startsWith(String(r.tanggal_lahir)); }), true);
eq('tidak ada NIK/NPWP/rekening', (FAKE_FIELDS as readonly string[]).some((f) => /nik|npwp|rekening|ktp/i.test(f)), false);
eq('beragam (50 baris: >30 nama unik)', new Set(a.map((r) => r.nama)).size > 30, true);
throws('jumlah di luar batas', () => fakeRows(1001, all, 1), /1–1\.000/);
throws('tanpa kolom', () => fakeRows(1, [], 1), /minimal satu/);

// format: diverifikasi dengan parser sungguhan (python csv, sqlite3, json)
const tricky = [{ nama: 'A "B", C', alamat: 'baris1\nbaris2', n: 5, aktif: true, x: "O'Brien; DROP TABLE t;--" }];
const dir = mkdtempSync(join(tmpdir(), 'fk-'));
const p = (name: string) => join(dir, name).replace(/\\/g, '/');
writeFileSync(join(dir, 'a.csv'), toCsv(a)); writeFileSync(join(dir, 't.csv'), toCsv(tricky as never));
writeFileSync(join(dir, 'a.sql'), 'CREATE TABLE pengguna (' + all.map((f) => `${f} TEXT`).join(', ') + ');\n' + toSql(a, 'pengguna'));
writeFileSync(join(dir, 't.sql'), 'CREATE TABLE t (nama, alamat, n, aktif, x);\n' + toSql(tricky as never, 't'));
writeFileSync(join(dir, 'a.json'), toJson(a)); writeFileSync(join(dir, 'a.ndjson'), toNdjson(a));
const out = execFileSync('python3', ['-c', `
import csv, sqlite3, json
r = list(csv.reader(open('${p('a.csv')}', newline='', encoding='utf-8')))
print(len(r), len(r[0]))
t = list(csv.reader(open('${p('t.csv')}', newline='', encoding='utf-8')))
print(json.dumps(t[1], ensure_ascii=False))
db = sqlite3.connect(':memory:'); db.executescript(open('${p('a.sql')}', encoding='utf-8').read())
print(db.execute('select count(*), count(distinct id) from pengguna').fetchone())
db2 = sqlite3.connect(':memory:'); db2.executescript(open('${p('t.sql')}', encoding='utf-8').read())
print(json.dumps(db2.execute('select * from t').fetchone(), ensure_ascii=False), db2.execute('select count(*) from t').fetchone())
print(len(json.load(open('${p('a.json')}'))), len([json.loads(l) for l in open('${p('a.ndjson')}')]))
`]).toString().trim().split(/\r?\n/);
eq('CSV: 51 baris x 15 kolom terbaca parser python', out[0], '51 15');
eq('CSV: kutip, koma, newline tetap utuh', JSON.parse(out[1]), ['A "B", C', 'baris1\nbaris2', '5', 'true', "O'Brien; DROP TABLE t;--"]);
eq('SQL: 50 baris masuk ke SQLite, id unik', out[2], '(50, 50)');
eq('SQL: tanda kutip di-escape, bukan injeksi', [JSON.parse(out[3].split(' (')[0]), out[3].endsWith('(1,)')], [['A "B", C', 'baris1\nbaris2', 5, 1, "O'Brien; DROP TABLE t;--"], true]);
eq('JSON & NDJSON 50 entri', out[4], '50 50');
throws('nama tabel berbahaya', () => toSql(a, 'x; DROP TABLE y'), /Nama tabel/);
finish();
