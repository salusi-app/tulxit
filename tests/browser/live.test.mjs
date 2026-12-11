import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname as _dn, join as _jn } from 'node:path';
const HERE = _dn(fileURLToPath(import.meta.url)), BUILD = _jn(HERE, '.build'), ROOT = _jn(HERE, '..', '..');
import http from 'node:http';
import { readFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
let fail = 0;
const ok = (n, c, info = '') => { if (!c) fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(info).slice(0, 500)); };

const files = { '/page.html': ['text/html', readFileSync(_jn(BUILD, 'page.html'))], '/out.js': ['text/javascript', readFileSync(_jn(BUILD, 'out.js'))], '/app.css': ['text/css', readFileSync(_jn(BUILD, 'app.css'))] };
const srv = http.createServer((q, r) => { const f = files[q.url.split('?')[0]]; if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f[0] }); r.end(f[1]); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const base = `http://127.0.0.1:${srv.address().port}`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
const open = async (url = `${base}/page.html?t=livecode`) => { const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && pg.errs.push(m.text())); await pg.goto(url); await pg.waitForSelector('.lc'); return pg; };
const term = (pg) => pg.innerText('.lc-log');
const waitTerm = (pg, txt, t = 6000) => pg.waitForFunction((x) => document.querySelector('.lc-log')?.innerText.includes(x), txt, { timeout: t });

let pg = await open();
const fr = pg.frameLocator('iframe[title="Hasil render"]');
await fr.locator('h1').waitFor();
ok('pratinjau: h1 dari index.html + CSS di-inline', (await fr.locator('h1').innerText()).includes('Halo, Tulxit') && (await fr.locator('#out').evaluate((e) => getComputedStyle(e).color)) === 'rgb(48, 105, 224)');
await waitTerm(pg, 'app.js dimuat');
ok('terminal: console.log dari iframe', true);
await fr.locator('#btn').click();
await waitTerm(pg, 'klik ke-1');
ok('interaksi iframe -> console + DOM', (await fr.locator('#out').innerText()) === 'Diklik 1x');

// edit + auto-run
const ed = pg.locator('textarea[aria-label^="Editor"]');
await pg.click('button:has-text("app.js")');
await ed.fill("console.log('versi dua');\nconsole.warn('awas');\nconsole.error({a:1,b:[1,2]});\nconsole.info(new Map([[1,2]]), undefined, null);");
await waitTerm(pg, 'versi dua');
const t = await term(pg);
ok('auto-run + level + serialisasi objek/Map/undefined', t.includes('awas') && /"a": 1/.test(t) && t.includes('[Map]') && t.includes('undefined null') && !t.includes('app.js dimuat'), t);
ok('level warn/error diberi kelas', (await pg.locator('.lc-l.warn').count()) === 1 && (await pg.locator('.lc-l.error').count()) === 1);

// error runtime & promise
await ed.fill("setTimeout(() => nope(), 0);\nPromise.reject(new Error('gagal async'));");
await waitTerm(pg, 'nope is not defined');
ok('error runtime diteruskan', true);
await waitTerm(pg, 'Promise ditolak');
ok('unhandledrejection diteruskan', (await term(pg)).includes('gagal async'));

// REPL
await ed.fill("window.nilai = 41; document.title = 'Judul Uji';");
await pg.waitForTimeout(900);
const repl = pg.locator('input[aria-label="REPL JavaScript"]');
const run = async (c) => { await repl.fill(c); await repl.press('Enter'); await pg.waitForTimeout(150); };
await run('nilai + 1'); await run('document.title'); await run('({x:[1,2]})'); await run('Promise.resolve(7)'); await run('undefinedVar'); await run('throw new Error("boom")');
const rt = await term(pg);
ok('REPL: angka, string, objek, promise', rt.includes('← 42') && rt.includes('← "Judul Uji"') && /← \{\s*"x": \[/.test(rt) && rt.includes('← 7'), rt);
ok('REPL: error dilaporkan', rt.includes('ReferenceError') && rt.includes('boom'), rt);
await repl.press('ArrowUp'); ok('REPL: riwayat panah atas', (await repl.inputValue()) === 'throw new Error("boom")');

// isolasi sandbox
await run("try { parent.document.title } catch (e) { e.name }");
await run("try { localStorage.x = 1; 'tembus' } catch (e) { e.name }");
await run("(() => { try { return String(document.cookie) } catch (e) { return e.name } })()");
const iso = await term(pg);
ok('sandbox: tidak bisa membaca parent', iso.includes('← "SecurityError"'), iso.slice(-300));
ok('sandbox: localStorage terblokir', (iso.match(/SecurityError/g) ?? []).length >= 2, iso.slice(-300));
// pesan palsu dari halaman utama (bukan dari iframe) harus diabaikan
await pg.evaluate(() => window.postMessage({ tulxit: 1, type: 'console', data: { level: 'log', text: 'PALSU-DARI-HALAMAN' } }, '*'));
await pg.waitForTimeout(300);
ok('pesan palsu dari bukan-iframe diabaikan', !(await term(pg)).includes('PALSU-DARI-HALAMAN'));

// file ops
await pg.click('text=+ File baru'); await pg.fill('input[aria-label="Nama file baru"]', '../x'); await pg.press('input[aria-label="Nama file baru"]', 'Enter');
ok('file: nama tidak valid -> pesan', (await pg.innerText('[role=alert]')).includes('tidak valid'));
await pg.fill('input[aria-label="Nama file baru"]', 'util.js'); await pg.press('input[aria-label="Nama file baru"]', 'Enter');
ok('file: tambah & aktif', (await pg.locator('.lc-file.on').innerText()).includes('util.js'));
await pg.click('text=+ File baru'); await pg.fill('input[aria-label="Nama file baru"]', 'util.js'); await pg.press('input[aria-label="Nama file baru"]', 'Enter');
ok('file: duplikat ditolak', (await pg.innerText('[role=alert]')).includes('sudah ada'));
await pg.press('input[aria-label="Nama file baru"]', 'Escape');
await pg.dblclick('button.lc-name:has-text("util.js")'); await pg.fill('input[aria-label="Nama baru untuk util.js"]', 'helper.js'); await pg.press('input[aria-label="Nama baru untuk util.js"]', 'Enter');
ok('file: ubah nama', (await pg.locator('.lc-name').allInnerTexts()).includes('helper.js'));
await pg.click('button[aria-label="Hapus helper.js"]');
ok('file: hapus butuh klik kedua', (await pg.locator('.lc-name').allInnerTexts()).includes('helper.js'));
await pg.click('button[aria-label^="Klik lagi untuk menghapus helper.js"]');
ok('file: terhapus', !(await pg.locator('.lc-name').allInnerTexts()).includes('helper.js'));
// file hilang
await pg.click('button.lc-name:has-text("index.html")');
await pg.locator('textarea[aria-label^="Editor"]').fill('<!doctype html><title>t</title><script src="hilang.js"></script><p id="p">ok</p>');
await waitTerm(pg, 'File tidak ditemukan: hilang.js');
ok('file hilang -> peringatan di terminal', true);

// Tab di editor
await pg.locator('textarea[aria-label^="Editor"]').fill('x'); await pg.locator('textarea[aria-label^="Editor"]').press('Tab');
ok('Tab menyisipkan 2 spasi', (await pg.locator('textarea[aria-label^="Editor"]').inputValue()) === 'x  ');
await pg.locator('textarea[aria-label^="Editor"]').press('Escape'); await pg.locator('textarea[aria-label^="Editor"]').press('Tab');
ok('Esc lalu Tab melepas fokus dari editor', (await pg.locator('textarea[aria-label^="Editor"]').inputValue()) === 'x  ');

// splitter
const sx = pg.locator('.lc-sep-x'), sy = pg.locator('.lc-sep-y');
const v0 = Number(await sx.getAttribute('aria-valuenow'));
await sx.focus(); await sx.press('ArrowRight');
ok('splitter x: keyboard +3', Number(await sx.getAttribute('aria-valuenow')) === v0 + 3);
const b = await sx.boundingBox(), rbox = await pg.locator('.lc').boundingBox();
await pg.mouse.move(b.x + 4, b.y + 100); await pg.mouse.down(); await pg.mouse.move(rbox.x + rbox.width * 0.4, b.y + 100, { steps: 5 }); await pg.mouse.up();
const vx = Number(await sx.getAttribute('aria-valuenow'));
ok('splitter x: drag mouse ke ~40%', vx >= 38 && vx <= 42, vx);
await pg.mouse.move(rbox.x + rbox.width * 0.4 + 4, b.y + 100); await pg.mouse.down(); await pg.mouse.move(rbox.x + 2, b.y + 100, { steps: 3 }); await pg.mouse.up();
ok('splitter x: dibatasi minimum 30', Number(await sx.getAttribute('aria-valuenow')) === 30);
const y0 = Number(await sy.getAttribute('aria-valuenow')); await sy.focus(); await sy.press('ArrowUp');
ok('splitter y: keyboard -3', Number(await sy.getAttribute('aria-valuenow')) === y0 - 3);
ok('grid mengikuti variabel', (await pg.locator('.lc').evaluate((e) => e.style.getPropertyValue('--lc-left'))).startsWith('30'));

// simpan -> IndexedDB -> buka lagi
await pg.fill('input[aria-label="Nama proyek"]', 'uji-simpan');
await pg.click('button[aria-label="Simpan"]');
await pg.waitForFunction(() => document.querySelector('[role=status]')?.textContent.includes('disimpan'));
ok('simpan ke IndexedDB', true);
const idbCount = await pg.evaluate(() => new Promise((res) => { const r = indexedDB.open('tulxit'); r.onsuccess = () => { const q = r.result.transaction('projects').objectStore('projects').getAll(); q.onsuccess = () => res(q.result.map((x) => [x.name, x.files.length])); }; }));
ok('IndexedDB berisi proyek, store lain ada', JSON.stringify(idbCount) === '[["uji-simpan",3]]' || idbCount.length === 1, JSON.stringify(idbCount));
const stores = await pg.evaluate(() => new Promise((res) => { const r = indexedDB.open('tulxit'); r.onsuccess = () => res([...r.result.objectStoreNames].sort()); }));
ok('store sesuai PRD', JSON.stringify(stores) === '["documents","history","holidays","projects"]', JSON.stringify(stores));
await pg.close();
pg = await open();
await pg.click('button[aria-label="Buka"]');
ok('Buka: daftar proyek tersimpan setelah reload', (await pg.innerText('[aria-label="Proyek tersimpan"]')).includes('uji-simpan'));
await pg.click('button.link-btn:has-text("uji-simpan")');
await pg.waitForFunction(() => document.querySelector('[role=status]')?.textContent.includes('dibuka'));
ok('proyek dibuka kembali (3 file, nama)', (await pg.inputValue('input[aria-label="Nama proyek"]')) === 'uji-simpan' && (await pg.locator('.lc-name').count()) === 3);

// ZIP
const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('button[aria-label="ZIP"]')]);
const zp = join(mkdtempSync(join(tmpdir(), 'lcz-')), dl.suggestedFilename()); await dl.saveAs(zp);
ok('ZIP: nama file & valid', dl.suggestedFilename() === 'uji-simpan.zip' && /No errors/.test(execFileSync('unzip', ['-t', zp]).toString()));
ok('ZIP: isi file sama', execFileSync('unzip', ['-p', zp, 'app.js']).toString().includes('window.nilai = 41'));

// share link
await pg.fill('input[aria-label="Nama proyek"]', 'bagi');
await pg.locator('textarea[aria-label^="Editor"]').fill('<!doctype html><title>t</title><h1 id="h">dari tautan</h1><script>console.log("jalan-dari-tautan")</script>');
await pg.click('button.lc-name:has-text("style.css")'); await pg.click('button.lc-name:has-text("index.html")');
await pg.click('button[aria-label="Bagikan"]');
await pg.waitForFunction(() => document.querySelector('[role=status]')?.textContent.includes('Tautan disalin'));
const link = await pg.evaluate(() => navigator.clipboard.readText());
ok('share: tautan memuat #p=', /#p=[\w-]+$/.test(link), link.slice(0, 120));
const pg2 = await open(link.replace('#', '?t=livecode#'));
ok('share: banner & belum dijalankan', (await pg2.innerText('.warn')).includes('belum dijalankan') && (await pg2.locator('iframe').getAttribute('srcdoc') ?? '') === '');
ok('share: isi proyek termuat, hash dibersihkan', (await pg2.inputValue('input[aria-label="Nama proyek"]')) === 'bagi' && !(await pg2.evaluate(() => location.hash)));
await pg2.click('button:has-text("Jalankan")');
await pg2.frameLocator('iframe').locator('#h').waitFor();
await waitTerm(pg2, 'jalan-dari-tautan');
ok('share: berjalan setelah klik Jalankan', true);
const pg3 = await open(`${base}/page.html?t=livecode#p=rusak!!`);
ok('share: tautan rusak -> pesan & starter', (await pg3.innerText('[role=alert]')).includes('tidak valid') && (await pg3.locator('.lc-name').count()) === 3);

// hapus proyek tersimpan
await pg.click('button[aria-label="Buka"]'); await pg.click('button[aria-label="Hapus uji-simpan"]');
await pg.waitForFunction(() => document.body.innerText.includes('Belum ada proyek tersimpan'));
ok('hapus proyek tersimpan', true);

// konsol halaman bersih
for (const p of [pg, pg2, pg3]) ok('tanpa error konsol/halaman', p.errs.length === 0, p.errs.join(' | '));
await pg.close(); await pg2.close(); await pg3.close();

// ---- COOP/COEP (F3-08): perilaku header pada halaman Livecode
const png = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
const other = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'image/gif' }); r.end(png); });
await new Promise((res) => other.listen(0, '127.0.0.1', res));
const imgUrl = `http://localhost:${other.address().port}/p.gif`; // origin berbeda (host berbeda)
for (const mode of ['require-corp', 'credentialless', 'none']) {
  const s2 = http.createServer((q, r) => { const h = { 'content-type': 'text/html' }; if (mode !== 'none') { h['Cross-Origin-Opener-Policy'] = 'same-origin'; h['Cross-Origin-Embedder-Policy'] = mode; } r.writeHead(200, h); r.end(`<!doctype html><img id="a" src="${imgUrl}"><iframe id="f" sandbox="allow-scripts" srcdoc='<img id="b" src="${imgUrl}">'></iframe>`); });
  await new Promise((res) => s2.listen(0, '127.0.0.1', res));
  const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${s2.address().port}/`); await p.waitForTimeout(700);
  const r = await p.evaluate(() => ({ iso: crossOriginIsolated, main: document.getElementById('a').naturalWidth }));
  const inner = await p.frame({ url: /about:srcdoc/ })?.evaluate(() => document.getElementById('b').naturalWidth).catch(() => -1);
  console.log(`INFO COEP=${mode}: crossOriginIsolated=${r.iso}, gambar lintas-origin di halaman=${r.main ? 'dimuat' : 'DIBLOKIR'}, di iframe srcdoc=${inner ? 'dimuat' : 'DIBLOKIR'}`);
  globalThis[`coep_${mode}`] = { ...r, inner };
  await p.close(); s2.close();
}
ok('COEP require-corp: halaman terisolasi tetapi gambar lintas-origin diblokir', (globalThis['coep_require-corp'].iso === true && !globalThis['coep_require-corp'].main));
ok('COEP credentialless: terisolasi dan gambar lintas-origin dimuat', globalThis['coep_credentialless'].iso === true && !!globalThis['coep_credentialless'].main);
ok('tanpa COEP: tidak terisolasi, gambar dimuat', globalThis['coep_none'].iso === false && !!globalThis['coep_none'].main);

other.close(); srv.close(); await browser.close();
console.log(fail ? `\n${fail} GAGAL` : '\nSemua Livecode UI lulus');
process.exit(fail ? 1 : 0);
