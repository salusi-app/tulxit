// Uji lapisan penyimpanan (F0-13) di Chromium: migrasi IndexedDB v1->v2, riwayat dibatasi 50 per tool, kuota proaktif.
// Memakai IndexedDB sungguhan; navigator.storage dipalsukan hanya untuk uji ambang kuota.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname as _dn, join as _jn } from 'node:path';
import http from 'node:http';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
const HERE = _dn(fileURLToPath(import.meta.url)), BUILD = _jn(HERE, '.build');
let fail = 0;
const ok = (n, c, info = '') => { if (!c) fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(info).slice(0, 600)); };
const files = { '/page.html': ['text/html', readFileSync(_jn(BUILD, 'page.html'))], '/blank.html': ['text/html', '<!doctype html><title>blank</title>'], '/out.js': ['text/javascript', readFileSync(_jn(BUILD, 'out.js'))], '/app.css': ['text/css', readFileSync(_jn(BUILD, 'app.css'))] };
const srv = http.createServer((q, r) => { const f = files[q.url.split('?')[0]]; if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f[0] }); r.end(f[1]); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const base = `http://127.0.0.1:${srv.address().port}`;
const tmp = mkdtempSync(_jn(tmpdir(), 'sto-'));
const browser = await chromium.launch();
// Galat jaringan (Google Fonts di app.css) diabaikan agar uji tetap bisa jalan offline.
const page = async (ctx, url) => { const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED/.test(m.text()) && pg.errs.push(m.text())); await pg.goto(base + url); return pg; };
const settings = async (ctx) => { const pg = await page(ctx, '/page.html?t=settings'); await pg.waitForSelector('table[aria-label="Ringkasan data"]'); return pg; };
const info = (pg) => pg.evaluate(async () => {
  const db = await new Promise((res, rej) => { const r = indexedDB.open('tulxit'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const out = { version: db.version, stores: [...db.objectStoreNames].sort(), indexes: {}, rows: {} };
  for (const s of out.stores) { const t = db.transaction(s); const os = t.objectStore(s); out.indexes[s] = [...os.indexNames].sort(); out.rows[s] = await new Promise((r) => { const q = os.getAll(); q.onsuccess = () => r(q.result); }); }
  db.close(); return out;
});
const fresh = () => browser.newContext();
const stub = (ctx, cfg) => ctx.addInitScript((c) => { const st = { persisted: !!c.persisted, grant: !!c.grant }; Object.defineProperty(navigator, 'storage', { configurable: true, value: { estimate: async () => ({ usage: c.usage, quota: c.quota }), persisted: async () => st.persisted, persist: async () => { if (st.grant) st.persisted = true; return st.grant; } } }); }, cfg);

// ===== A. instalasi baru =====
{
  const ctx = await fresh(); const pg = await settings(ctx); const i = await info(pg);
  ok('A: DB baru versi 2 dengan 4 store', i.version === 2 && i.stores.join() === 'documents,history,holidays,projects', JSON.stringify(i.stores));
  ok('A: indeks history (tool, ts) dan documents (tool)', i.indexes.history.join() === 'tool,ts' && i.indexes.documents.join() === 'tool' && i.indexes.projects.length === 0, JSON.stringify(i.indexes));
  ok('A: tanpa error konsol', pg.errs.length === 0, pg.errs.join('|')); await ctx.close();
}

// ===== B. migrasi v1 -> v2 dengan data lama =====
{
  const ctx = await fresh(); const pg = await page(ctx, '/blank.html');
  await pg.evaluate(async () => {
    const db = await new Promise((res, rej) => { const r = indexedDB.open('tulxit', 1); r.onupgradeneeded = () => { for (const s of ['history', 'documents', 'projects', 'holidays']) r.result.createObjectStore(s, { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    await new Promise((res) => { const t = db.transaction(['history', 'documents', 'projects', 'holidays'], 'readwrite'); t.objectStore('history').put({ id: 'h1', tool: 'x', ts: 1, data: 'lama' }); t.objectStore('documents').put({ id: 'd1', tool: 'scratchpad', title: 'Catatan lama', content: 'isi' }); t.objectStore('projects').put({ id: 'p1', name: 'Proyek lama', files: [{ path: 'index.html', content: '<p>hai</p>' }] }); t.objectStore('holidays').put({ id: 1, d: '2026-12-25' }); t.oncomplete = res; });
    db.close();
  });
  const v1 = await info(pg); ok('B: setup DB v1 tanpa indeks', v1.version === 1 && v1.indexes.history.length === 0);
  await pg.close();
  const pg2 = await settings(ctx); const i = await info(pg2);
  ok('B: dimigrasi ke versi 2 dengan indeks baru', i.version === 2 && i.indexes.history.join() === 'tool,ts' && i.indexes.documents.join() === 'tool');
  ok('B: semua data lama utuh dan identik', JSON.stringify(i.rows.projects) === JSON.stringify(v1.rows.projects) && JSON.stringify(i.rows.documents) === JSON.stringify(v1.rows.documents) && JSON.stringify(i.rows.history) === JSON.stringify(v1.rows.history) && JSON.stringify(i.rows.holidays) === JSON.stringify(v1.rows.holidays));
  const r = await pg2.evaluate(async () => { const H = window.__lib.history; await H.addHistory('x', { baru: true }, 5); return (await H.listHistory('x')).map((e) => [e.ts, typeof e.data === 'string' ? e.data : 'obj']); });
  ok('B: riwayat lama bisa dibaca lewat indeks baru dan bercampur dengan yang baru', JSON.stringify(r) === '[[5,"obj"],[1,"lama"]]', JSON.stringify(r));
  const sumTxt = await pg2.locator('table[aria-label="Ringkasan data"]').innerText();
  ok('B: Pengaturan menampilkan jumlah baris setelah migrasi', /projects\s+1 baris/.test(sumTxt) && /documents\s+1 baris/.test(sumTxt), sumTxt);
  ok('B: tanpa error konsol', pg2.errs.length === 0, pg2.errs.join('|')); await ctx.close();
}

// ===== C. data dari versi lebih baru =====
{
  const ctx = await fresh(); const pg = await page(ctx, '/blank.html');
  await pg.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('tulxit', 5); r.onupgradeneeded = () => { r.result.createObjectStore('projects', { keyPath: 'id' }); }; r.onsuccess = () => { r.result.close(); res(); }; r.onerror = () => rej(r.error); }));
  await pg.close();
  const pg2 = await settings(ctx);
  const alertTxt = await pg2.locator('[role=alert]').first().innerText();
  ok('C: DB lebih baru -> pesan jelas di Pengaturan (bukan crash)', /versi Tulxit yang lebih baru/.test(alertTxt), alertTxt);
  const m = await pg2.evaluate(() => window.__lib.idb.openDb().then(() => '', (e) => e.message));
  ok('C: openDb menolak dengan pesan yang sama', /lebih baru/.test(m), m);
  ok('C: data tidak diubah (versi tetap 5)', (await pg2.evaluate(async () => { const db = await new Promise((r) => { const q = indexedDB.open('tulxit'); q.onsuccess = () => r(q.result); }); const v = db.version; db.close(); return v; })) === 5);
  await ctx.close();
}

// ===== D. riwayat dibatasi 50 per tool =====
{
  const ctx = await fresh(); const pg = await settings(ctx);
  const r = await pg.evaluate(async () => {
    const H = window.__lib.history; const out = {};
    for (let i = 1; i <= 60; i++) await H.addHistory('regex', { i, teks: `entri ${i} é😀` }, i);
    const rx = await H.listHistory('regex'); out.rxLen = rx.length; out.rxFirst = rx[0].ts; out.rxLast = rx[rx.length - 1].ts; out.rxData = rx[0].data;
    for (let i = 1; i <= 3; i++) await H.addHistory('curl', { c: i }, i);
    for (let i = 61; i <= 70; i++) await H.addHistory('regex', { i }, i);
    const rx2 = await H.listHistory('regex'); out.rx2 = [rx2.length, rx2[0].ts, rx2[rx2.length - 1].ts]; out.curl = (await H.listHistory('curl')).length;
    await Promise.all(Array.from({ length: 120 }, (_, i) => H.addHistory('url', { i }, i)));
    const u = await H.listHistory('url'); out.url = [u.length, Math.min(...u.map((e) => e.ts)), Math.max(...u.map((e) => e.ts)), new Set(u.map((e) => e.id)).size];
    const bad = async (f) => f().then(() => 'ok', (e) => e.message);
    out.bad = [await bad(() => H.addHistory('Bad Tool', 1)), await bad(() => H.addHistory('regex', 'x'.repeat(300000))), await bad(() => { const c = {}; c.c = c; return H.addHistory('regex', c); })];
    out.after = [(await H.listHistory('regex')).length];
    const del = await H.clearHistory('regex'); out.del = [del, (await H.listHistory('regex')).length, (await H.listHistory('curl')).length, (await H.listHistory('url')).length];
    const one = (await H.listHistory('curl'))[0]; await H.removeHistory(one.id); out.rm = (await H.listHistory('curl')).length;
    out.all = [await H.clearHistory(), (await H.listHistory('curl')).length, (await H.listHistory('url')).length];
    return out;
  });
  ok('D: 60 entri -> 50 tersisa, terbaru dulu, 10 terlama dibuang', r.rxLen === 50 && r.rxFirst === 60 && r.rxLast === 11, JSON.stringify(r));
  ok('D: isi entri utuh (unicode, objek)', r.rxData.i === 60 && r.rxData.teks === 'entri 60 é😀');
  ok('D: tool lain tidak terpengaruh pembuangan', r.curl === 3);
  ok('D: tetap 50 setelah menambah lagi, yang tersisa 21..70', JSON.stringify(r.rx2) === '[50,70,21]', JSON.stringify(r.rx2));
  ok('D: 120 penulisan paralel -> tepat 50 terbaru (70..119), id unik', JSON.stringify(r.url) === '[50,70,119,50]', JSON.stringify(r.url));
  ok('D: masukan buruk ditolak dengan pesan dan tidak tersimpan', /Nama tool tidak valid/.test(r.bad[0]) && /terlalu besar/.test(r.bad[1]) && /tidak bisa diserialisasi/.test(r.bad[2]) && r.after[0] === 50, JSON.stringify(r.bad));
  ok('D: clearHistory(tool) mengembalikan jumlah dan hanya menghapus tool itu', JSON.stringify(r.del) === '[50,0,3,50]', JSON.stringify(r.del));
  ok('D: removeHistory satu entri', r.rm === 2);
  ok('D: clearHistory() semua (2 curl + 50 url = 52)', JSON.stringify(r.all) === '[52,0,0]', JSON.stringify(r.all));
  ok('D: tanpa error konsol', pg.errs.length === 0, pg.errs.join('|')); await ctx.close();
}

// ===== E. kuota =====
const Q = 1_000_000_000;
{ // 10%: tidak ada banner
  const ctx = await fresh(); await stub(ctx, { usage: Q * 0.1, quota: Q, persisted: false, grant: false }); const pg = await settings(ctx);
  ok('E: 10% terpakai -> tanpa banner, persentase tampil', (await pg.locator('[data-testid=quota-banner]').count()) === 0 && /10%/.test(await pg.locator('text=Pemakaian penyimpanan browser').innerText()));
  ok('E: status penyimpanan permanen: belum aktif + tombol', /belum aktif/.test(await pg.locator('[data-testid=persist-state]').innerText()));
  await pg.click('button:has-text("Minta penyimpanan permanen")'); await pg.waitForSelector('.status.err');
  ok('E: izin ditolak -> pesan jelas, status tetap', /tidak memberi izin/.test(await pg.locator('.status.err').innerText()) && /belum aktif/.test(await pg.locator('[data-testid=persist-state]').innerText()));
  const okAdd = await pg.evaluate(() => window.__lib.history.addHistory('regex', 'x').then(() => 'ok', (e) => e.message));
  ok('E: tulis riwayat lolos saat ruang lega', okAdd === 'ok', okAdd); await ctx.close();
}
{ // izin diberikan
  const ctx = await fresh(); await stub(ctx, { usage: Q * 0.1, quota: Q, persisted: false, grant: true }); const pg = await settings(ctx);
  await pg.click('button:has-text("Minta penyimpanan permanen")'); await pg.waitForSelector('.status.ok');
  ok('E: izin diberikan -> status berubah aktif, tombol hilang', /Penyimpanan permanen aktif/.test(await pg.locator('.status.ok').innerText()) && /aktif \(browser tidak/.test(await pg.locator('[data-testid=persist-state]').innerText()) && (await pg.locator('button:has-text("Minta penyimpanan permanen")').count()) === 0); await ctx.close();
}
{ // 90%: peringatan
  const ctx = await fresh(); await stub(ctx, { usage: Q * 0.9, quota: Q }); const pg = await settings(ctx);
  const b = pg.locator('[data-testid=quota-banner]');
  ok('E: 90% -> banner peringatan (role=status)', (await b.count()) === 1 && /mulai menipis \(90% terpakai\)/.test(await b.innerText()) && (await b.getAttribute('role')) === 'status', await b.innerText().catch(() => 'tanpa banner'));
  const okAdd = await pg.evaluate(() => window.__lib.history.addHistory('regex', 'x').then(() => 'ok', (e) => e.message));
  ok('E: 90% masih boleh menulis data kecil', okAdd === 'ok', okAdd); await ctx.close();
}
{ // 97%: penuh
  const ctx = await fresh(); await stub(ctx, { usage: Q * 0.97, quota: Q }); const pg = await settings(ctx);
  const b = pg.locator('[data-testid=quota-banner]');
  ok('E: 97% -> banner penuh (role=alert)', (await b.count()) === 1 && /hampir penuh \(97% terpakai\)/.test(await b.innerText()) && (await b.getAttribute('role')) === 'alert');
  const r = await pg.evaluate(async () => { const m = await window.__lib.history.addHistory('regex', 'x').then(() => 'ok', (e) => e.message); return [m, (await window.__lib.history.listHistory('regex')).length]; });
  ok('E: 97% -> tulis riwayat ditolak dengan pesan jelas dan tidak ada yang tersimpan', /hampir penuh.*Pengaturan/.test(r[0]) && r[1] === 0, JSON.stringify(r));
  // impor ditolak sebelum menyentuh data
  await pg.evaluate(() => localStorage.setItem('tulxit:markdown:doc', '# asli'));
  const f = _jn(tmp, 'kecil.json'); writeFileSync(f, JSON.stringify({ app: 'tulxit', format: 1, local: { 'tulxit:markdown:doc': '# dari impor' } }));
  await pg.setInputFiles('input[aria-label="Berkas cadangan"]', f); await pg.waitForSelector('[role=region][aria-label="Pratinjau impor"]');
  const imp = pg.locator('.status.err:not([data-testid=quota-banner])');
  await pg.click('button:text-is("Impor sekarang")'); await imp.waitFor();
  ok('E: impor ditolak saat penyimpanan hampir penuh, data tidak berubah', /hampir penuh/.test(await imp.innerText()) && (await pg.evaluate(() => localStorage.getItem('tulxit:markdown:doc'))) === '# asli');
  ok('E: tanpa error konsol (selain yang diharapkan)', pg.errs.length === 0, pg.errs.join('|')); await ctx.close();
}
{ // Scratchpad: ruang lega vs penuh
  const ctx = await fresh(); await stub(ctx, { usage: Q * 0.1, quota: Q }); const pg = await page(ctx, '/page.html?t=scratchpad'); await pg.waitForSelector('#root *'); await pg.waitForTimeout(800);
  ok('E: Scratchpad tetap menyimpan catatan saat ruang lega', (await (await pg.evaluate(() => window.__lib.idb.idbAll('documents'))).length) >= 1, 'tidak ada catatan'); await ctx.close();
  const ctx2 = await fresh(); await stub(ctx2, { usage: Q * 0.97, quota: Q }); const pg2 = await page(ctx2, '/page.html?t=scratchpad'); await pg2.waitForSelector('#root *'); await pg2.waitForTimeout(800);
  const body = await pg2.locator('body').innerText();
  ok('E: Scratchpad menampilkan pesan kuota saat penyimpanan hampir penuh dan tidak menulis', /hampir penuh/.test(body) && (await pg2.evaluate(() => window.__lib.idb.idbAll('documents'))).length === 0, body.slice(0, 200)); await ctx2.close();
}

await browser.close(); srv.close();
console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus');
process.exit(fail ? 1 : 0);
