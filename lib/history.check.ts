// Uji bagian murni riwayat (lib/history.ts): pembuangan entri terlama, validasi masukan. Bagian IndexedDB (transaksi, indeks,
// migrasi, konkurensi) diuji di Chromium oleh tests/browser/storage.test.mjs. Jalankan: npm run check:history
import { eq, finish } from '../tools/formatter/check-util';
import { MAX_ENTRY_BYTES, MAX_HISTORY_PER_TOOL, TOOL_RE, addHistory, overflowIds } from './history';

const mk = (n: number, ts = (i: number) => i) => Array.from({ length: n }, (_, i) => ({ id: `id${i}`, ts: ts(i) }));
const msg = (p: Promise<unknown>) => p.then(() => '', (e) => String(e.message));

(async () => {
  eq('batas default 50', MAX_HISTORY_PER_TOOL, 50);
  eq('overflowIds: di bawah/sama dengan batas -> kosong', [overflowIds(mk(10)), overflowIds(mk(50)), overflowIds([])], [[], [], []]);
  eq('overflowIds: 60 entri -> 10 terlama dibuang', overflowIds(mk(60)).sort(), Array.from({ length: 10 }, (_, i) => `id${i}`).sort());
  eq('overflowIds: urutan masukan tidak berpengaruh', overflowIds(mk(60).reverse()).length, 10);
  eq('overflowIds: yang dibuang benar-benar yang terlama', (() => { const e = mk(60, (i) => (i * 7919) % 1000); const drop = new Set(overflowIds(e)); const keepMin = Math.min(...e.filter((x) => !drop.has(x.id)).map((x) => x.ts)); return e.filter((x) => drop.has(x.id)).every((x) => x.ts <= keepMin); })(), true);
  eq('overflowIds: ts sama -> deterministik, jumlah tepat', (() => { const e = mk(55, () => 5); const a = overflowIds(e), b = overflowIds([...e].reverse()); return [a.length, JSON.stringify(a) === JSON.stringify(b)]; })(), [5, true]);
  eq('overflowIds: max kustom', [overflowIds(mk(5), 2).length, overflowIds(mk(5), 0).length], [3, 5]);

  eq('TOOL_RE', ['regex', 'json-code', 'a', 'a1-b2', 'Regex', '1abc', '', 'a b', 'a_b', 'x'.repeat(32), '../x'].map((t) => TOOL_RE.test(t)), [true, true, true, true, false, false, false, false, false, false, false]);

  // validasi terjadi SEBELUM menyentuh IndexedDB (di Node tidak ada indexedDB; bila tersentuh, pesan akan berbeda)
  eq('addHistory: tool tidak valid', /Nama tool tidak valid/.test(await msg(addHistory('Bad Tool', 'x'))), true);
  eq('addHistory: data undefined', /kosong/.test(await msg(addHistory('regex', undefined))), true);
  eq('addHistory: terlalu besar', /terlalu besar.*200 KB/.test(await msg(addHistory('regex', 'x'.repeat(MAX_ENTRY_BYTES + 1)))), true);
  const circ: Record<string, unknown> = {}; circ.me = circ;
  eq('addHistory: melingkar -> pesan khusus (bukan "terlalu besar")', await msg(addHistory('regex', circ)), 'Isi riwayat tidak bisa diserialisasi (mis. objek melingkar).');
  eq('addHistory: BigInt', /tidak bisa diserialisasi/.test(await msg(addHistory('regex', 10n))), true);
  eq('addHistory: tepat di batas ukuran lolos validasi (gagal baru di IndexedDB)', await msg(addHistory('regex', 'x'.repeat(MAX_ENTRY_BYTES - 2))).then((m) => /terlalu besar|tidak valid|kosong/.test(m)), false);
  finish();
})();
