// Uji ekspor/impor/hapus data (lib/backup.ts) dengan penyimpanan tiruan. Jalankan: npm run check:backup
import { eq, finish } from '../tools/formatter/check-util';
import { KEY_RE, MAX_KEYS, MAX_ROWS, MAX_VALUE_CHARS, applyBackup, backupFileName, collect, countOf, sanitizeSettings, summarize, validateBackup, wipeAll, type KV, type Rows } from './backup';
import type { StoreName } from './idb';

class MemKV implements KV {
  m = new Map<string, string>(); sets = 0; failAt = -1;
  keys() { return [...this.m.keys()]; } get(k: string) { return this.m.get(k) ?? null; } remove(k: string) { this.m.delete(k); }
  set(k: string, v: string) { if (++this.sets === this.failAt) throw new DOMException('quota', 'QuotaExceededError'); this.m.set(k, v); }
}
class MemRows implements Rows {
  s: Record<string, Map<string | number, unknown>> = { history: new Map(), documents: new Map(), projects: new Map(), holidays: new Map() };
  puts = 0; failAtPut = -1; failAlways = false;
  async all(n: StoreName) { return [...this.s[n].values()]; }
  async clear(n: StoreName) { this.s[n].clear(); }
  async putMany(n: StoreName, rows: unknown[]) { for (const r of rows as { id: string | number }[]) { if (this.failAlways || ++this.puts === this.failAtPut) throw new Error('disk penuh'); this.s[n].set(r.id, r); } }
}
const mk = () => {
  const kv = new MemKV(), rows = new MemRows();
  kv.m.set('tulxit:settings', JSON.stringify({ state: { theme: 'dark', lang: 'en', favorites: ['qr'], recent: ['diff'] }, version: 2 }));
  kv.m.set('tulxit:markdown:doc', '# hai'); kv.m.set('tulxit:diagram:doc', 'A -> B');
  kv.m.set('other:x', 'jangan disentuh'); kv.m.set('tulxit:bad key!', 'x'); kv.m.set('palugada:settings', '{"lama":1}');
  rows.s.documents.set('n1', { id: 'n1', tool: 'scratchpad', text: 'catatan' }); rows.s.projects.set('p1', { id: 'p1', name: 'proyek' }); rows.s.holidays.set(1, { id: 1, d: '2026-01-01' });
  return { kv, rows };
};
const snapshot = (kv: MemKV, rows: MemRows) => JSON.stringify([[...kv.m.entries()].sort(), Object.entries(rows.s).map(([k, v]) => [k, [...v.entries()]])]);

(async () => {
  // --- collect / ekspor
  const { kv, rows } = mk();
  const b = await collect(kv, rows, new Date('2026-11-24T10:00:00Z'));
  eq('collect: hanya kunci tulxit yang valid (tanpa other:/palugada:/bad key)', Object.keys(b.local), ['tulxit:diagram:doc', 'tulxit:markdown:doc', 'tulxit:settings']);
  eq('collect: meta', [b.app, b.format, b.exportedAt], ['tulxit', 1, '2026-11-24T10:00:00.000Z']);
  eq('collect: isi store', [b.idb.documents.length, b.idb.projects.length, b.idb.holidays.length, b.idb.history.length], [1, 1, 1, 0]);
  eq('nama berkas', backupFileName(new Date('2026-11-24T10:00:00Z')), 'tulxit-backup-2026-11-24.json');
  eq('KEY_RE', ['tulxit:a', 'tulxit:a:b-c_d.e', 'tulxit:', 'tulxit:a b', 'x:tulxit:a', 'tulxit:__proto__'].map((k) => KEY_RE.test(k)), [true, true, false, false, false, true]);

  // --- validate: bolak-balik lewat JSON
  const v = validateBackup(JSON.parse(JSON.stringify(b)));
  eq('validate: round-trip tanpa peringatan', v.ok && v.warnings, []);
  eq('validate: isi sama', v.ok && v.backup.local, b.local);
  eq('countOf', v.ok && countOf(v.backup), { keys: 3, rows: 3 });
  const bad = (x: unknown) => { const r = validateBackup(x); return r.ok ? 'OK' : r.error; };
  eq('validate: bukan objek', [bad(null), bad([]), bad('x'), bad(5)].every((e) => /bukan cadangan/.test(e)), true);
  eq('validate: app salah', /bukan cadangan Tulxit/.test(bad({ app: 'lain', format: 1 })), true);
  eq('validate: format tidak dikenal', [/tidak dikenal/.test(bad({ app: 'tulxit', format: 0 })), /tidak dikenal/.test(bad({ app: 'tulxit' })), /tidak dikenal/.test(bad({ app: 'tulxit', format: 1.5 }))], [true, true, true]);
  eq('validate: format lebih baru ditolak dengan saran', /lebih baru/.test(bad({ app: 'tulxit', format: 2 })), true);
  eq('validate: local/idb bukan objek', [/local/.test(bad({ app: 'tulxit', format: 1, local: [] })), /idb/.test(bad({ app: 'tulxit', format: 1, idb: 'x' }))], [true, true]);
  eq('validate: store bukan daftar', /rusak/.test(bad({ app: 'tulxit', format: 1, idb: { documents: {} } })), true);
  eq('validate: minimal sah (tanpa local/idb)', validateBackup({ app: 'tulxit', format: 1 }).ok, true);
  {
    const raw = JSON.parse(JSON.stringify({ app: 'tulxit', format: 1, local: { 'tulxit:ok': 'a', 'bukan:tulxit': 'b', 'tulxit:num': 5, 'tulxit:big': 'x'.repeat(MAX_VALUE_CHARS + 1), 'tulxit:ba d': 'x' },
      idb: { documents: [{ id: 'a' }, { nama: 'tanpa id' }, 7, null, { id: {} }, { id: 5 }], evil: [{ id: 1 }], history: [] } }).replace('"bukan:tulxit"', '"__proto__"'));
    eq('setup: __proto__ benar-benar properti sendiri', Object.prototype.hasOwnProperty.call(raw.local, '__proto__'), true);
    const r = validateBackup(raw);
    eq('validate: bagian buruk dibuang dengan peringatan', r.ok && [Object.keys(r.backup.local), r.backup.idb.documents.length, r.warnings.length], [['tulxit:ok'], 2, 6]);
    eq('validate: __proto__ tidak mencemari', ({} as Record<string, unknown>).c, undefined);
  }
  eq('validate: terlalu banyak kunci', /Terlalu banyak kunci/.test(bad({ app: 'tulxit', format: 1, local: Object.fromEntries(Array.from({ length: MAX_KEYS + 1 }, (_, i) => [`tulxit:k${i}`, 'x'])) })), true);
  eq('validate: terlalu banyak baris', /terlalu besar/.test(bad({ app: 'tulxit', format: 1, idb: { history: Array.from({ length: MAX_ROWS + 1 }, (_, i) => ({ id: i })) } })), true);

  // --- sanitizeSettings
  const ss = (s: string) => { const r = sanitizeSettings(s); return r === null ? null : JSON.parse(r); };
  eq('settings: nilai buruk dinormalkan', ss(JSON.stringify({ state: { theme: '<script>', lang: 'fr', favorites: ['a', 5, null, 'x'.repeat(100)], recent: 'x' }, version: 'x' })), { state: { theme: 'system', lang: 'en', favorites: ['a'], recent: [] }, version: 2 });
  eq('settings: nilai baik dipertahankan + field lain', ss(JSON.stringify({ state: { theme: 'light', lang: 'en', favorites: ['qr'], recent: [], masaDepan: 1 }, version: 3 })), { state: { theme: 'light', lang: 'en', favorites: ['qr'], recent: [], masaDepan: 1 }, version: 3 });
  eq('settings: rusak -> null', [sanitizeSettings('bukan json'), sanitizeSettings('[]'), sanitizeSettings('{}'), sanitizeSettings('{"state":5}')], [null, null, null, null]);
  eq('validate: pengaturan rusak dibuang + peringatan', (() => { const r = validateBackup({ app: 'tulxit', format: 1, local: { 'tulxit:settings': 'rusak' } }); return r.ok && [Object.keys(r.backup.local).length, r.warnings.length]; })(), [0, 1]);
  eq('favorit dibatasi 200', ss(JSON.stringify({ state: { favorites: Array.from({ length: 500 }, (_, i) => `t${i}`) } })).state.favorites.length, 200);

  // --- apply: merge
  {
    const t = mk(); const bk = validateBackup({ app: 'tulxit', format: 1, local: { 'tulxit:markdown:doc': '# baru', 'tulxit:codesnap:doc': '{}' }, idb: { documents: [{ id: 'n2', text: 'dua' }, { id: 'n1', text: 'ditimpa' }], holidays: [{ id: 2, d: 'x' }] } });
    if (!bk.ok) throw new Error('setup');
    const r = await applyBackup(bk.backup, 'merge', t.kv, t.rows);
    eq('merge: hasil hitungan', r, { keys: 2, rows: 3 });
    eq('merge: kunci sama ditimpa, lainnya tetap', [t.kv.m.get('tulxit:markdown:doc'), t.kv.m.get('tulxit:diagram:doc'), t.kv.m.has('tulxit:codesnap:doc'), t.kv.m.get('other:x')], ['# baru', 'A -> B', true, 'jangan disentuh']);
    eq('merge: baris digabung per id', [t.rows.s.documents.size, (t.rows.s.documents.get('n1') as { text: string }).text, t.rows.s.projects.size, t.rows.s.holidays.size], [2, 'ditimpa', 1, 2]);
  }
  // --- apply: replace
  {
    const t = mk(); const bk = validateBackup({ app: 'tulxit', format: 1, local: { 'tulxit:markdown:doc': '# baru' }, idb: { projects: [{ id: 'p9' }] } });
    if (!bk.ok) throw new Error('setup');
    await applyBackup(bk.backup, 'replace', t.kv, t.rows);
    eq('replace: semua kunci tulxit: diganti isi cadangan; kunci lain (other:, palugada:) tidak disentuh', [[...t.kv.m.keys()].sort()], [['other:x', 'palugada:settings', 'tulxit:markdown:doc']]);
    eq('replace: store diganti', [t.rows.s.documents.size, [...t.rows.s.projects.keys()], t.rows.s.holidays.size], [0, ['p9'], 0]);
  }
  // --- rollback
  {
    const t = mk(); const before = snapshot(t.kv, t.rows);
    const bk = validateBackup({ app: 'tulxit', format: 1, local: { 'tulxit:a': '1', 'tulxit:b': '2', 'tulxit:c': '3' }, idb: { projects: [{ id: 'x' }] } });
    if (!bk.ok) throw new Error('setup');
    t.kv.sets = 0; t.kv.failAt = 3; // set ke-3 (kunci ketiga) gagal sekali: kuota
    const err = await applyBackup(bk.backup, 'replace', t.kv, t.rows).then(() => '', (e) => String(e.message));
    t.kv.failAt = -1;
    eq('rollback (kuota di tengah impor): pesan jelas', [/Impor gagal/.test(err), /penyimpanan browser penuh/.test(err), /dipulihkan/.test(err)], [true, true, true]);
    eq('rollback: keadaan identik dengan sebelum impor', snapshot(t.kv, t.rows), before);
  }
  {
    const t = mk(); const before = snapshot(t.kv, t.rows);
    const bk = validateBackup({ app: 'tulxit', format: 1, local: { 'tulxit:a': '1' }, idb: { documents: [{ id: 'a' }, { id: 'b' }], projects: [{ id: 'x' }] } });
    if (!bk.ok) throw new Error('setup');
    t.rows.puts = 0; t.rows.failAtPut = 2; // baris ke-2 gagal sekali
    const err = await applyBackup(bk.backup, 'merge', t.kv, t.rows).then(() => '', (e) => String(e.message));
    t.rows.failAtPut = -1;
    eq('rollback IndexedDB (merge)', [/disk penuh/.test(err), /dipulihkan/.test(err), snapshot(t.kv, t.rows)], [true, true, before]);
  }
  {
    const t = mk(); const bk = validateBackup({ app: 'tulxit', format: 1, local: {}, idb: { documents: [{ id: 'a' }] } });
    if (!bk.ok) throw new Error('setup');
    t.rows.failAlways = true; // impor gagal DAN pemulihan gagal
    const err = await applyBackup(bk.backup, 'replace', t.kv, t.rows).then(() => '', (e) => String(e.message));
    eq('rollback gagal: pesan jujur', [/tidak lengkap/.test(err), /cadangan Anda/.test(err)], [true, true]);
  }
  // --- wipe
  {
    const t = mk(); const r = await wipeAll(t.kv, t.rows);
    eq('wipe: hitungan', r, { keys: 5, rows: 3 });
    eq('wipe: kunci tulxit/palugada hilang, lainnya utuh', [...t.kv.m.keys()], ['other:x']);
    eq('wipe: semua store kosong', Object.values(t.rows.s).map((m) => m.size), [0, 0, 0, 0]);
    eq('wipe berulang aman', await wipeAll(t.kv, t.rows), { keys: 0, rows: 0 });
  }
  // --- summarize
  {
    const t = mk(); const s = await summarize(t.kv, t.rows);
    eq('summarize', [s.local.map((x) => x.key), s.local.find((x) => x.key === 'tulxit:markdown:doc')!.chars, s.counts], [['palugada:settings', 'tulxit:bad key!', 'tulxit:diagram:doc', 'tulxit:markdown:doc', 'tulxit:settings'], 5, { history: 0, documents: 1, projects: 1, holidays: 1 }]);
  }
  // --- ekspor -> hapus -> impor memulihkan persis
  {
    const t = mk(); const exp = JSON.stringify(await collect(t.kv, t.rows)); const keep = snapshot(t.kv, t.rows);
    await wipeAll(t.kv, t.rows);
    const v2 = validateBackup(JSON.parse(exp)); if (!v2.ok) throw new Error('setup');
    await applyBackup(v2.backup, 'replace', t.kv, t.rows);
    const after = await collect(t.kv, t.rows), orig = JSON.parse(exp);
    eq('ekspor -> hapus -> impor: data tulxit pulih persis', [after.local, after.idb], [orig.local, orig.idb]);
    void keep;
  }
  finish();
})();
