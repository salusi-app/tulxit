// Uji logika Regex Tester. Jalankan: npm run check:regex
import { eq, finish } from '../formatter/check-util';
import { execRegexSync, explainRegex, COMMON_PATTERNS, JAVA_DIFFS } from './lib/engine';

const run = (pattern: string, text: string, flags = 'g', replacement?: string) => execRegexSync({ pattern, flags, text, replacement });
const ok = (r: ReturnType<typeof run>) => { if (!r.ok) throw new Error(r.error); return r; };

// dasar
let r = ok(run('\\d+', 'a1 b22 c333'));
eq('semua cocok', r.matches.map((m) => [m.text, m.index, m.end]), [['1', 1, 2], ['22', 4, 6], ['333', 8, 11]]);
r = ok(run('\\d+', 'a1 b22', ''));
eq('tanpa g: satu cocok', r.matches.length, 1);
eq('flag i', ok(run('abc', 'ABC abc', 'gi')).matches.length, 2);
eq('flag m', ok(run('^\\w', 'ab\ncd\nef', 'gm')).matches.map((m) => m.text), ['a', 'c', 'e']);
eq('flag s', ok(run('a.b', 'a\nb', 'gs')).matches.length, 1);
eq('tanpa s', ok(run('a.b', 'a\nb', 'g')).matches.length, 0);
eq('flag u emoji', ok(run('^.$', '😀', 'u')).matches.length, 1);
eq('flag y sticky', ok(run('a', 'aab', 'gy')).matches.length, 2);

// grup
r = ok(run('(?<tahun>\\d{4})-(?<bulan>\\d{2})', 'tgl 2026-11'));
eq('grup bernama+nomor', r.matches[0].groups.map((g) => [g.index, g.name, g.value]), [[1, 'tahun', '2026'], [2, 'bulan', '11']]);
r = ok(run('(a)|(b)', 'b'));
eq('grup tak ikut = undefined', r.matches[0].groups.map((g) => g.value), [undefined, 'b']);
r = ok(run('(?<x>a)(?<y>a)', 'aa'));
eq('nama grup dengan nilai sama tetap benar', r.matches[0].groups.map((g) => g.name), ['x', 'y']);

// cocokan kosong tidak loop
r = ok(run('x*', 'abc'));
eq('cocokan kosong berhenti', r.matches.length, 4);
eq('batas maksimum', ok(execRegexSync({ pattern: 'a', flags: 'g', text: 'a'.repeat(100), maxMatches: 10 })).truncated, true);

// replace
eq('replace $1', ok(run('(\\w+)@(\\w+)', 'a@b c@d', 'g', '$2:$1')).replaced, 'b:a d:c');
eq('replace bernama', ok(run('(?<k>\\d+)', 'x12', 'g', '<$<k>>')).replaced, 'x<12>');
eq('replace tanpa g hanya pertama', ok(run('a', 'aaa', '', 'b')).replaced, 'baa');

// error
const bad = run('(', 'x');
eq('pola salah -> error', !bad.ok && /Invalid|Unterminated|parenthes/i.test(bad.error), true);
const bad2 = run('a', 'a', 'gz');
eq('flag salah -> error', bad2.ok, false);

// pola umum cocok dengan sampelnya
for (const p of COMMON_PATTERNS) eq(`pola umum: ${p.name}`, ok(run(p.pattern, p.sample, p.flags)).matches.length > 0, true);
eq('IPv4 menolak 300.1.1.1', ok(run(COMMON_PATTERNS[2].pattern, '300.1.1.1', 'g')).matches.length === 0 || ok(run(COMMON_PATTERNS[2].pattern, '300.1.1.1', 'g')).matches.every((m) => m.text !== '300.1.1.1'), true);
eq('email sampel', ok(run(COMMON_PATTERNS[0].pattern, COMMON_PATTERNS[0].sample, 'g')).matches.map((m) => m.text), ['budi@contoh.co.id', 'ani.w+tag@mail.example.com']);

// penjelasan
const ex = explainRegex('^(?<tahun>\\d{4})-(?:0[1-9]|1[0-2])$');
eq('explain token kunci', ex.map((e) => e.token), ['^', '(?<tahun>', '\\d', '{4}', ')', '-', '(?:', '0', '[1-9]', '|', '1', '[0-2]', ')', '$']);
eq('explain kelas', explainRegex('[^a-z0-9_]')[0].desc, 'satu karakter APA SAJA KECUALI: a–z, 0–9, "_"');
eq('explain kuantifier lazy', explainRegex('a+?').map((e) => e.desc), ['karakter "a" secara harfiah', 'satu kali atau lebih (lazy: sesedikit mungkin)']);
eq('explain {n,m}', explainRegex('a{2,5}')[1].desc, '2 sampai 5 kali');
eq('explain gabung literal', explainRegex('abc')[0].desc, 'teks "abc" secara harfiah');
eq('explain depth', explainRegex('(a(b))').map((e) => e.depth), [0, 1, 1, 2, 1, 0]);
eq('explain backref & lookbehind', explainRegex('(?<=\\$)\\1').map((e) => e.desc.slice(0, 20)), ['lookbehind positif: ', 'karakter "$" secara ', 'akhir grup', 'backreference ke gru']);
eq('daftar beda Java ada', JAVA_DIFFS.length >= 10, true);

// catastrophic backtracking harus bisa dikenali lewat waktu (uji logika; timeout asli di worker browser)
const t = Date.now(); ok(run('^(a+)+$', 'a'.repeat(18) + 'b')); 
eq('backtracking kecil tetap selesai', Date.now() - t < 5000, true);
finish();
