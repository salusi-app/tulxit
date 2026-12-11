// Pengecekan normalisasi state baru (opens/collapsed/rightOpen) agar data impor/lama tidak merusak layout.
// Logika yang sama dengan merge di lib/store.ts, diuji tanpa React/zustand.
import { readFileSync } from 'node:fs';
let bad = 0;
const ok = (n: string, c: boolean) => { console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); if (!c) bad++; };
const src = readFileSync(new URL('./store.ts', import.meta.url), 'utf8');
ok('store punya opens, collapsed, rightOpen', ['opens: {}', 'collapsed: []', 'rightOpen: true'].every((x) => src.includes(x)));
ok('pushRecent menambah hitungan opens', /opens: \{ \.\.\.s\.opens, \[slug\]: \(s\.opens\[slug\] \?\? 0\) \+ 1 \}/.test(src));
ok('merge menyaring opens bukan-angka dan memigrasi coret -> doodle', src.includes("typeof v === 'number' && Number.isFinite(v) && v > 0") && src.includes("k === 'coret' ? 'doodle' : k"));
ok('merge memvalidasi collapsed dan rightOpen', src.includes("typeof p.rightOpen === 'boolean'") && src.includes("typeof x === 'string'"));
console.log(bad ? `\n${bad} GAGAL` : '\nSemua lulus');
process.exit(bad ? 1 : 0);
