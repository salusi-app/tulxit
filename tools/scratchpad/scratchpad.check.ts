// Uji logika Scratchpad. Jalankan: npm run check:scratchpad  (IndexedDB diuji di Chromium)
import { eq, throws, finish } from '../formatter/check-util';
import { stats, uniqueTitle, exportNotes, parseImport, mergeImport, MAX_NOTES, MAX_NOTE_CHARS, type Note } from './lib/notes';

eq('stats', [stats(''), stats('a b  c\nd'), stats('satu\r\ndua\r\n')], [{ chars: 0, words: 0, lines: 0 }, { chars: 8, words: 4, lines: 2 }, { chars: 11, words: 2, lines: 3 }]);
eq('uniqueTitle', [uniqueTitle('A', []), uniqueTitle('A', ['A']), uniqueTitle('A', ['A', 'A (2)']), uniqueTitle('  ', ['Catatan'])], ['A', 'A (2)', 'A (3)', 'Catatan (2)']);
const mk = (i: number, t = `N${i}`): Note => ({ id: `id${i}`, tool: 'scratchpad', title: t, content: `isi ${i} é😀\n\ttab`, updated: 1000 + i, order: i });
const ex = exportNotes([mk(0), mk(1)], new Date('2026-11-21T00:00:00Z'));
eq('ekspor: bentuk', ((o) => [o.kind, o.version, o.exported, o.notes.length, Object.keys(o.notes[0])])(JSON.parse(ex)), ['tulxit-scratchpad', 1, '2026-11-21T00:00:00.000Z', 2, ['title', 'content', 'updated']]);
eq('ekspor tidak membocorkan id/tool/order', /"id"|"tool"|"order"/.test(ex), false);
eq('bolak-balik (unicode, tab, newline)', parseImport(ex).map((n) => n.content), [mk(0).content, mk(1).content]);
eq('impor berkas ekspor lama (sebelum rebranding) tetap diterima', parseImport('{"kind":"palugada-scratchpad","version":1,"notes":[{"title":"Lama","content":"isi","updated":5}]}'), [{ title: 'Lama', content: 'isi', updated: 5 }]);
throws('bukan JSON', () => parseImport('{x'), /bukan JSON/);
throws('bukan ekspor kita', () => parseImport('{"a":1}'), /bukan ekspor Scratchpad/);
throws('versi lain', () => parseImport('{"kind":"tulxit-scratchpad","version":2,"notes":[]}'), /tidak didukung/);
throws('notes bukan array', () => parseImport('{"kind":"tulxit-scratchpad","version":1,"notes":{}}'), /Daftar catatan/);
throws('catatan rusak', () => parseImport('{"kind":"tulxit-scratchpad","version":1,"notes":[{"title":1,"content":"x"}]}'), /ke-1 rusak/);
throws('terlalu banyak', () => parseImport(JSON.stringify({ kind: 'tulxit-scratchpad', version: 1, notes: Array.from({ length: MAX_NOTES + 1 }, () => ({ title: 'a', content: '' })) })), /maksimal/);
throws('terlalu besar', () => parseImport(JSON.stringify({ kind: 'tulxit-scratchpad', version: 1, notes: [{ title: 'a', content: 'x'.repeat(MAX_NOTE_CHARS + 1) }] })), /terlalu besar/);
eq('field asing dibuang, judul dipotong, updated tak valid -> 0', parseImport(JSON.stringify({ kind: 'tulxit-scratchpad', version: 1, notes: [{ title: 'x'.repeat(200), content: 'c', updated: 'kemarin', evil: '<script>' }] })), [{ title: 'x'.repeat(80), content: 'c', updated: 0 }]);
{
  let n = 0; const gen = () => `new${n++}`;
  const merged = mergeImport([mk(0, 'A'), mk(1, 'B')], [{ title: 'A', content: 'x', updated: 5 }, { title: 'A', content: 'y', updated: 0 }], gen, 9999);
  eq('merge: judul unik, id baru, order lanjut, tidak menimpa', merged.map((m) => [m.id, m.title, m.order, m.updated]), [['id0', 'A', 0, 1000], ['id1', 'B', 1, 1001], ['new0', 'A (2)', 2, 5], ['new1', 'A (3)', 3, 9999]]);
  throws('merge melebihi batas', () => mergeImport(Array.from({ length: 49 }, (_, i) => mk(i)), [{ title: 'a', content: '', updated: 0 }, { title: 'b', content: '', updated: 0 }], gen), /maksimal/);
}
finish();
