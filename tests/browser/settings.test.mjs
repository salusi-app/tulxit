// Uji halaman Pengaturan (ekspor/impor/hapus + tema) di Chromium dengan localStorage dan IndexedDB sungguhan.
// Catatan: rute Next (/settings/, 404.html) tidak ikut diuji di sini karena harness memakai bundel esbuild, bukan build Next.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname as _dn, join as _jn } from 'node:path';
import http from 'node:http';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
const HERE = _dn(fileURLToPath(import.meta.url)), BUILD = _jn(HERE, '.build');
let fail = 0;
const ok = (n, c, info = '') => { if (!c) fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(info).slice(0, 600)); };
const files = { '/page.html': ['text/html', readFileSync(_jn(BUILD, 'page.html'))], '/out.js': ['text/javascript', readFileSync(_jn(BUILD, 'out.js'))], '/app.css': ['text/css', readFileSync(_jn(BUILD, 'app.css'))] };
const srv = http.createServer((q, r) => { const f = files[q.url.split('?')[0]]; if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f[0] }); r.end(f[1]); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const base = `http://127.0.0.1:${srv.address().port}`;
const tmp = mkdtempSync(_jn(tmpdir(), 'set-'));
const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true });
// Galat jaringan (Google Fonts di app.css) diabaikan agar uji tetap bisa jalan offline.
const open = async () => { const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED/.test(m.text()) && pg.errs.push(m.text())); await pg.goto(`${base}/page.html?t=settings`); await pg.waitForSelector('h1:text-is("Pengaturan")'); await pg.waitForSelector('table[aria-label="Ringkasan data"]'); return pg; };
const STORES = ['history', 'documents', 'projects', 'holidays'];
// Baca/tulis langsung ke penyimpanan browser (tidak lewat kode aplikasi)
const dump = (pg) => pg.evaluate(async (stores) => {
  const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
  const db = await new Promise((res, rej) => { const r = indexedDB.open('tulxit'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const idb = {}; for (const s of stores) idb[s] = await new Promise((res) => { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => res(q.result.sort((a, b) => String(a.id).localeCompare(String(b.id)))); });
  db.close(); return { ls, idb };
}, STORES);
const seed = (pg) => pg.evaluate(async () => {
  localStorage.setItem('tulxit:markdown:doc', '# draf saya'); localStorage.setItem('tulxit:diagram:doc', 'A -> B : seed'); localStorage.setItem('other:keep', 'jangan disentuh');
  const db = await new Promise((res, rej) => { const r = indexedDB.open('tulxit'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  await new Promise((res, rej) => { const t = db.transaction(['documents', 'projects', 'holidays'], 'readwrite'); t.objectStore('documents').put({ id: 'n1', tool: 'scratchpad', text: 'catatan satu' }); t.objectStore('documents').put({ id: 'n2', tool: 'scratchpad', text: 'catatan dua' }); t.objectStore('projects').put({ id: 'p1', name: 'Proyek', files: [] }); t.objectStore('holidays').put({ id: 1, d: '2026-12-25' }); t.oncomplete = res; t.onerror = () => rej(t.error); });
  db.close();
});
const clickReload = async (pg, sel) => { await Promise.all([pg.waitForEvent('load'), pg.click(sel)]); await pg.waitForSelector('table[aria-label="Ringkasan data"]'); };
const saveJson = (name, obj) => { const p = _jn(tmp, name); writeFileSync(p, typeof obj === 'string' ? obj : JSON.stringify(obj)); return p; };

let pg = await open();
ok('settings: ringkasan kosong awal (0 baris)', (await pg.locator('table[aria-label="Ringkasan data"] td:has-text("0 baris")').count()) === 4);
// tema dan bahasa
await pg.check('input[name=tema][value=dark]'); await pg.waitForTimeout(100);
let d = await dump(pg);
ok('settings: pilih tema Gelap tersimpan di tulxit:settings', JSON.parse(d.ls['tulxit:settings']).state.theme === 'dark');
await pg.check('input[name=bahasa][value=en]'); await pg.waitForTimeout(100);
ok('settings: bahasa tersimpan', JSON.parse((await dump(pg)).ls['tulxit:settings']).state.lang === 'en');
await pg.reload(); await pg.waitForSelector('table[aria-label="Ringkasan data"]');
ok('settings: pilihan tema/bahasa bertahan setelah reload', (await pg.isChecked('input[name=tema][value=dark]')) && (await pg.isChecked('input[name=bahasa][value=en]')));

// siapkan data lalu muat ulang untuk melihat ringkasan
await seed(pg); await pg.reload(); await pg.waitForSelector('table[aria-label="Ringkasan data"]');
const tbl = await pg.locator('table[aria-label="Ringkasan data"]').innerText();
ok('settings: ringkasan menampilkan kunci dan jumlah baris', /tulxit:markdown:doc/.test(tbl) && /tulxit:diagram:doc/.test(tbl) && /tulxit:settings/.test(tbl) && /documents\s+2 baris/.test(tbl) && /projects\s+1 baris/.test(tbl) && !/other:keep/.test(tbl), tbl);

// ekspor
const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('button:has-text("Ekspor semua data")')]);
const expPath = _jn(tmp, 'export.json'); await dl.saveAs(expPath);
const exp = JSON.parse(readFileSync(expPath, 'utf8'));
ok('ekspor: nama berkas tulxit-backup-YYYY-MM-DD.json', /^tulxit-backup-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
ok('ekspor: header format', exp.app === 'tulxit' && exp.format === 1 && !isNaN(Date.parse(exp.exportedAt)));
await pg.evaluate(() => localStorage.setItem('palugada:sisa', 'lama'));
ok('ekspor: kunci tulxit ikut; other: tidak', exp.local['tulxit:markdown:doc'] === '# draf saya' && exp.local['tulxit:diagram:doc'] === 'A -> B : seed' && !('other:keep' in exp.local) && 'tulxit:settings' in exp.local, Object.keys(exp.local).join());
ok('ekspor: baris IndexedDB lengkap', exp.idb.documents.length === 2 && exp.idb.projects.length === 1 && exp.idb.holidays.length === 1 && exp.idb.history.length === 0);
await pg.waitForSelector('text=Cadangan diunduh');

// hapus: konfirmasi bertingkat
await pg.click('button:has-text("Hapus semua data…")');
const wipeBtn = pg.locator('button:text-is("Hapus permanen")');
ok('hapus: tombol permanen nonaktif sebelum konfirmasi', await wipeBtn.isDisabled());
await pg.fill('input[aria-label="Ketik HAPUS untuk konfirmasi"]', 'hapus');
ok('hapus: huruf kecil tidak cukup', await wipeBtn.isDisabled());
await pg.fill('input[aria-label="Ketik HAPUS untuk konfirmasi"]', 'HAPUS');
ok('hapus: aktif setelah mengetik HAPUS', await wipeBtn.isEnabled());
await pg.click('button:text-is("Batal")'); ok('hapus: batal menutup konfirmasi', (await pg.locator('input[aria-label="Ketik HAPUS untuk konfirmasi"]').count()) === 0);
await pg.click('button:has-text("Hapus semua data…")'); await pg.fill('input[aria-label="Ketik HAPUS untuk konfirmasi"]', 'HAPUS');
await clickReload(pg, 'button:text-is("Hapus permanen")');
d = await dump(pg);
ok('hapus: semua kunci tulxit:/palugada: (termasuk sisa versi lama) hilang, kunci lain utuh', !Object.keys(d.ls).some((k) => k.startsWith('tulxit:') || k.startsWith('palugada:')) && d.ls['other:keep'] === 'jangan disentuh', JSON.stringify(Object.keys(d.ls)));
ok('hapus: semua store IndexedDB kosong', STORES.every((s) => d.idb[s].length === 0));

// impor (ganti semua) dari berkas ekspor tadi
await pg.setInputFiles('input[aria-label="Berkas cadangan"]', expPath);
await pg.waitForSelector('[role=region][aria-label="Pratinjau impor"]');
const prev = await pg.locator('[role=region][aria-label="Pratinjau impor"]').innerText();
ok('impor: pratinjau menampilkan jumlah', /Berisi 3 kunci dan 4 baris data/.test(prev), prev);
await pg.click('button:text-is("Batal")'); ok('impor: batal menutup pratinjau', (await pg.locator('[role=region][aria-label="Pratinjau impor"]').count()) === 0);
await pg.setInputFiles('input[aria-label="Berkas cadangan"]', expPath); await pg.waitForSelector('[role=region][aria-label="Pratinjau impor"]');
await pg.check('input[name=mode]:nth-of-type(1) >> nth=1');
ok('impor: mode ganti semua menampilkan peringatan', (await pg.locator('.status.err:has-text("menghapus data")').count()) === 1);
await clickReload(pg, 'button:text-is("Impor sekarang")');
const d2 = await dump(pg);
ok('impor: data tulxit pulih persis seperti ekspor', d2.ls['tulxit:markdown:doc'] === '# draf saya' && d2.ls['tulxit:diagram:doc'] === 'A -> B : seed' && JSON.stringify(d2.idb.documents) === JSON.stringify(exp.idb.documents) && d2.idb.projects.length === 1 && d2.idb.holidays[0].d === '2026-12-25');
ok('impor: tema/bahasa dari cadangan diterapkan', JSON.parse(d2.ls['tulxit:settings']).state.theme === 'dark' && (await pg.isChecked('input[name=tema][value=dark]')));
ok('impor: kunci non-tulxit tetap utuh', d2.ls['other:keep'] === 'jangan disentuh');

// impor gabungkan: item lama yang tidak ada di cadangan dipertahankan
await pg.evaluate(() => localStorage.setItem('tulxit:codesnap:doc', '{"c":"x"}'));
const small = saveJson('small.json', { app: 'tulxit', format: 1, local: { 'tulxit:markdown:doc': '# dari cadangan kecil' }, idb: { documents: [{ id: 'n3', text: 'tiga' }] } });
await pg.setInputFiles('input[aria-label="Berkas cadangan"]', small); await pg.waitForSelector('[role=region][aria-label="Pratinjau impor"]');
await clickReload(pg, 'button:text-is("Impor sekarang")');
const d3 = await dump(pg);
ok('impor gabungkan: kunci sama ditimpa, kunci lain dipertahankan', d3.ls['tulxit:markdown:doc'] === '# dari cadangan kecil' && d3.ls['tulxit:codesnap:doc'] === '{"c":"x"}' && d3.ls['tulxit:diagram:doc'] === 'A -> B : seed');
ok('impor gabungkan: baris digabung per id', d3.idb.documents.map((r) => r.id).join() === 'n1,n2,n3');

// berkas buruk
const errOf = async (p) => { await pg.setInputFiles('input[aria-label="Berkas cadangan"]', p); await pg.waitForSelector('.status.err'); return pg.locator('.status.err').first().innerText(); };
ok('impor: bukan JSON -> pesan', /bukan JSON/.test(await errOf(saveJson('x.json', 'halo bukan json'))));
ok('impor: JSON bukan cadangan -> pesan', /bukan cadangan Tulxit/.test(await errOf(saveJson('y.json', { foo: 1 }))));
ok('impor: format lebih baru -> pesan', /lebih baru/.test(await errOf(saveJson('z.json', { app: 'tulxit', format: 9 }))));
ok('impor: berkas terlalu besar -> pesan (tanpa dibaca)', /terlalu besar/.test(await errOf(saveJson('big.json', Buffer.alloc(51 * 1024 * 1024, 32).toString()))));
ok('impor: berkas buruk tidak mengubah data', JSON.stringify((await dump(pg)).ls) === JSON.stringify(d3.ls));
// berkas berbahaya: pengaturan jahat dan kunci aneh disaring
const evil = saveJson('evil.json', { app: 'tulxit', format: 1, local: { 'tulxit:settings': JSON.stringify({ state: { theme: '<img src=x onerror=window.__pwn=1>', lang: 'zz', favorites: ['qr', { x: 1 }], recent: 'x' }, version: 2 }), 'tulxit:ok': 'a', 'bukan:tulxit': 'b', 'tulxit:a b': 'c' }, idb: { documents: [{ id: 'e1' }, { tanpa: 'id' }], hacked: [{ id: 1 }] } });
await pg.setInputFiles('input[aria-label="Berkas cadangan"]', evil); await pg.waitForSelector('[role=region][aria-label="Pratinjau impor"]');
const wtxt = await pg.locator('[role=region][aria-label="Pratinjau impor"]').innerText();
ok('impor jahat: peringatan ditampilkan', /diabaikan/.test(wtxt) && /Berisi 2 kunci dan 1 baris/.test(wtxt), wtxt);
await clickReload(pg, 'button:text-is("Impor sekarang")');
const d4 = await dump(pg); const s4 = JSON.parse(d4.ls['tulxit:settings']).state;
ok('impor jahat: pengaturan dinormalkan', s4.theme === 'system' && s4.lang === 'en' && JSON.stringify(s4.favorites) === '["qr"]' && Array.isArray(s4.recent), JSON.stringify(s4));
ok('impor jahat: kunci/store/baris tidak valid tidak masuk', !('bukan:tulxit' in d4.ls) && !('tulxit:a b' in d4.ls) && d4.ls['tulxit:ok'] === 'a' && d4.idb.documents.some((r) => r.id === 'e1') && (await pg.evaluate(() => window.__pwn)) === undefined);
ok('settings: tanpa error konsol', pg.errs.length === 0, pg.errs.join(' | '));
await pg.close();

await browser.close(); srv.close();
console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus');
process.exit(fail ? 1 : 0);
