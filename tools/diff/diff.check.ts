// Uji logika Diff Checker. Jalankan: npm run check:diff
import { eq, throws, finish } from '../formatter/check-util';
import { diffSeq, diffText, unifiedPatch, applyPatch, normalizeJson, sortKeysDeep, splitLines } from './lib/diff';
import { collapse, changeBlocks, cellParts, itemIndexOfRow, maxCols, showAll } from './lib/view';
import { tokenize } from '../codesnap/lib/highlight';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// panjang LCS lewat DP sebagai pembanding minimalitas
const lcs = (a: string[], b: string[]) => { const t = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0)); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) t[i][j] = a[i - 1] === b[j - 1] ? t[i - 1][j - 1] + 1 : Math.max(t[i - 1][j], t[i][j - 1]); return t[a.length][b.length]; };
const apply = (a: string[], b: string[]) => diffSeq(a, b).filter((o) => o.op !== 'del').map((o) => (o.op === 'eq' ? a[o.ai] : b[o.bi]));

// acak 500 kasus: hasil rekonstruksi = b, dan jumlah eq = LCS (diff minimal)
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
let bad = 0;
for (let t = 0; t < 500; t++) {
  const al = 'abcde'.slice(0, 2 + Math.floor(rnd() * 4));
  const a = Array.from({ length: Math.floor(rnd() * 14) }, () => al[Math.floor(rnd() * al.length)]);
  const b = Array.from({ length: Math.floor(rnd() * 14) }, () => al[Math.floor(rnd() * al.length)]);
  const ops = diffSeq(a, b);
  const eqN = ops.filter((o) => o.op === 'eq').length;
  const delOk = ops.filter((o) => o.op === 'del').length === a.length - eqN;
  if (apply(a, b).join('') !== b.join('') || eqN !== lcs(a, b) || !delOk) bad++;
}
eq('Myers: 500 kasus acak (rekonstruksi + minimal)', bad, 0);
eq('kosong vs kosong', diffSeq([], []).length, 0);
eq('a kosong', diffSeq([], ['x', 'y']).map((o) => o.op), ['add', 'add']);
eq('b kosong', diffSeq(['x'], []).map((o) => o.op), ['del']);
eq('identik', diffSeq(['a', 'b'], ['a', 'b']).every((o) => o.op === 'eq'), true);
eq('batas maxD -> ganti total', diffSeq(['a', 'b', 'c'], ['x', 'y', 'z'], undefined, 1).map((o) => o.op), ['del', 'del', 'del', 'add', 'add', 'add']);

// diff teks
const r = diffText('satu\ndua\ntiga\nempat', 'satu\nDUA\ntiga\nlima\nenam');
eq('ringkasan', [r.added, r.removed, r.identical], [3, 2, false]);
eq('tipe baris', r.rows.map((x) => x.type), ['eq', 'mod', 'eq', 'mod', 'add']);
eq('nomor baris kanan', r.rows.map((x) => x.right?.no), [1, 2, 3, 4, 5]);
eq('ignore case', diffText('Halo\nDunia', 'halo\ndunia', { ignoreCase: true }).identical, true);
eq('ignore whitespace', diffText('a   b\n  c', 'a b\nc', { ignoreWhitespace: true }).identical, true);
eq('tanpa ignore beda', diffText('a   b', 'a b').identical, false);
eq('CRLF = LF', diffText('a\r\nb\r\n', 'a\nb\n').identical, true);
eq('split trailing newline', [splitLines('a\nb\n'), splitLines(''), splitLines('\n')], [['a', 'b'], [], ['']]);

// segmen karakter
const m = diffText('const x = 10;', 'const y = 10;').rows[0];
eq('segmen kiri', m.left?.segs, [{ text: 'const ', changed: false }, { text: 'x', changed: true }, { text: ' = 10;', changed: false }]);
eq('segmen kanan', m.right?.segs?.filter((s) => s.changed).map((s) => s.text), ['y']);

// patch unified: bolak-balik dan kompatibel dengan `patch`/`git apply`
const A = Array.from({ length: 30 }, (_, i) => `baris ${i + 1}`).join('\n') + '\n';
const B = A.replace('baris 3\n', 'baris tiga\n').replace('baris 25\n', 'baris 25\nbaris 25b\n').replace('baris 28\n', '');
const p = unifiedPatch(diffText(A, B), 'a/f.txt', 'b/f.txt');
eq('patch bolak-balik', applyPatch(A, p), B);
eq('patch dua hunk', (p.match(/^@@/gm) ?? []).length, 2);
eq('patch identik kosong', unifiedPatch(diffText('a', 'a')), '');
const dir = mkdtempSync(join(tmpdir(), 'dc-'));
writeFileSync(join(dir, 'f.txt'), A); writeFileSync(join(dir, 'x.patch'), p);
try { execFileSync('patch', ['-p1', '--dry-run', '-i', 'x.patch'], { cwd: dir, stdio: 'pipe' }); eq('GNU patch menerima patch', true, true); execFileSync('patch', ['-p1', '-i', 'x.patch'], { cwd: dir }); eq('hasil GNU patch = B', execFileSync('cat', [join(dir, 'f.txt')]).toString(), B); }
catch (e) { eq('GNU patch menerima patch', String(e), 'ok'); }
// patch sampai file kosong / mulai dari kosong
eq('patch dari kosong', applyPatch('', unifiedPatch(diffText('', 'x\ny\n'))), 'x\ny\n');

// normalisasi
eq('urut key dalam', normalizeJson('{"b":1,"a":{"d":1,"c":2}}', true), '{\n  "a": {\n    "c": 2,\n    "d": 1\n  },\n  "b": 1\n}');
eq('urut key array tak diubah', JSON.stringify(sortKeysDeep({ z: [3, 1, { b: 1, a: 2 }] })), '{"z":[3,1,{"a":2,"b":1}]}');
eq('JSON beda urut key jadi sama', diffText(normalizeJson('{"a":1,"b":2}', true), normalizeJson('{"b":2,"a":1}', true)).identical, true);
throws('JSON rusak', () => normalizeJson('{a:1}', true), /JSON tidak valid/);
// performa: 5000 baris dengan sedikit perubahan
const big = Array.from({ length: 5000 }, (_, i) => `l${i}`);
const big2 = big.slice(); big2[100] = 'x'; big2.splice(2500, 3); big2.push('akhir');
const t0 = Date.now(); const br = diffText(big.join('\n'), big2.join('\n'));
eq('5000 baris cepat & benar', [Date.now() - t0 < 2000, br.removed, br.added], [true, 4, 2]);
// --- tampilan: lipat, blok perubahan, penggabungan token
{
  const a = Array.from({ length: 40 }, (_, i) => `l${i}`), b = a.slice(); b[5] = 'X'; b[6] = 'Y'; b[30] = 'Z';
  const r = diffText(a.join('\n'), b.join('\n')); const rows = r.rows;
  const c0 = collapse(rows, 3);
  eq('collapse: 2 gap (di antara dan setelah blok)', c0.filter((i) => i.kind === 'gap').map((g: any) => [g.from, g.to, g.n]), [[0, 2, 2], [10, 27, 17], [34, 40, 6]]);
  eq('collapse: tanpa kehilangan baris (rows + gap.n = total)', c0.reduce((n, i) => n + (i.kind === 'row' ? 1 : i.n), 0), rows.length);
  const g = c0.find((i) => i.kind === 'gap' && i.n === 17) as any;
  const c1 = collapse(rows, 3, new Set([g.from]));
  eq('collapse: gap dibuka -> baris tampil berurutan', [c1.filter((i) => i.kind === 'gap').length, c1.filter((i) => i.kind === 'row').map((i: any) => i.idx).every((x, k, arr) => k === 0 || x === arr[k - 1] + 1 || c1.some((y) => y.kind === 'gap'))], [2, true]);
  eq('collapse: dibuka penuh = semua baris', collapse(rows, 3, new Set(c0.filter((i) => i.kind === 'gap').map((i: any) => i.from))).length, rows.length);
  eq('showAll', showAll(rows).length, rows.length);
  eq('collapse: tanpa perubahan -> satu gap', collapse(diffText('a\nb\nc', 'a\nb\nc').rows, 3).map((i: any) => i.kind), ['gap']);
  eq('collapse: kosong', collapse([], 3), []);
  const cb = changeBlocks(rows);
  eq('changeBlocks: 2 blok (5-6 dan 30)', [cb.starts.length, cb.starts.map((s) => rows[s].left?.no ?? rows[s].right?.no)], [2, [6, 31]]);
  eq('changeBlocks: blockOf', [cb.blockOf[0], cb.blockOf[cb.starts[0]], cb.blockOf[cb.starts[0] + 1], cb.blockOf[cb.starts[1]]], [-1, 0, 0, 1]);
  eq('changeBlocks: kosong / identik', [changeBlocks([]).starts, changeBlocks(diffText('a', 'a').rows).starts], [[], []]);
  eq('changeBlocks: ganti beberapa baris berurutan = satu blok; dipisah baris sama = dua', [changeBlocks(diffText('a\nb\nc', 'a\nx\ny').rows).starts.length, changeBlocks(diffText('a\nb\nc', 'a\nc\nd').rows).starts.length], [1, 2]);
  eq('itemIndexOfRow', [itemIndexOfRow(c0, cb.starts[0]) >= 0, itemIndexOfRow(c0, 15)], [true, -1]);
  eq('maxCols', [maxCols(rows), maxCols(diffText('x'.repeat(900), 'y').rows), maxCols([])], [3, 400, 0]);

  const toks = (s: string, l: string) => tokenize(s, l)[0];
  const joined = (p: ReturnType<typeof cellParts>) => p.map((x) => x.s).join('');
  const line = 'const a = "hi"; // c';
  const p1 = cellParts(line, undefined, toks(line, 'javascript'));
  eq('cellParts: teks utuh + tipe token', [joined(p1), p1.filter((x) => x.t === 'keyword').map((x) => x.s), p1.filter((x) => x.t === 'string').map((x) => x.s)], [line, ['const'], ['"hi"']]);
  const segs = [{ text: 'const a = "', changed: false }, { text: 'hi', changed: true }, { text: '"; // c', changed: false }];
  const p2 = cellParts(line, segs, toks(line, 'javascript'));
  eq('cellParts: sorotan memotong token string, teks utuh', [joined(p2), p2.filter((x) => x.changed).map((x) => [x.s, x.t])], [line, [['hi', 'string']]]);
  eq('cellParts: tanpa token/segs', cellParts('abc'), [{ s: 'abc', changed: false, t: 'text' }]);
  eq('cellParts: kosong', cellParts(''), []);
  eq('cellParts: token tak cocok diabaikan', cellParts('abc', undefined, [{ t: 'keyword', s: 'xyz' }]), [{ s: 'abc', changed: false, t: 'text' }]);
  eq('cellParts: hanya segs', cellParts('abcd', [{ text: 'ab', changed: false }, { text: 'cd', changed: true }]).map((x) => [x.s, x.changed]), [['ab', false], ['cd', true]]);
  eq('cellParts: unicode/emoji utuh', joined(cellParts('é😀x', [{ text: 'é😀', changed: true }, { text: 'x', changed: false }], toks('é😀x', 'javascript'))), 'é😀x');
  // tokenisasi per file selaras dengan baris diff (multi-baris: komentar blok)
  const src = '/* a\nb */\nconst x = 1;'; const tl = tokenize(src, 'javascript');
  eq('token per baris selaras dengan splitLines', tl.map((l) => l.map((t) => t.s).join('')), splitLines(src));
}
finish();
