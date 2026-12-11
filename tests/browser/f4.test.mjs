import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname as _dn, join as _jn } from 'node:path';
const HERE = _dn(fileURLToPath(import.meta.url)), BUILD = _jn(HERE, '.build'), ROOT = _jn(HERE, '..', '..');
import http from 'node:http';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
let fail = 0;
const ok = (n, c, info = '') => { if (!c) fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(info).slice(0, 600)); };
const files = { '/page.html': ['text/html', readFileSync(_jn(BUILD, 'page.html'))], '/out.js': ['text/javascript', readFileSync(_jn(BUILD, 'out.js'))], '/app.css': ['text/css', readFileSync(_jn(BUILD, 'app.css'))] };
const srv = http.createServer((q, r) => { const f = files[q.url.split('?')[0]]; if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f[0] }); r.end(f[1]); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const base = `http://127.0.0.1:${srv.address().port}`;
const tmp = mkdtempSync(join(tmpdir(), 'f4-'));
const py = (code) => execFileSync('python3', ['-c', code], { cwd: tmp }).toString().trim();
const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
const open = async (t, init) => { const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && pg.errs.push(m.text())); if (init) await pg.addInitScript(init); await pg.goto(`${base}/page.html?t=${t}`); await pg.waitForSelector('#root *'); return pg; };
const dl = async (pg, click, name) => { const [d] = await Promise.all([pg.waitForEvent('download'), click()]); const p = join(tmp, name || d.suggestedFilename()); await d.saveAs(p); return { p, name: d.suggestedFilename() }; };
const noErr = (n, pg) => ok(`${n}: tanpa error konsol`, pg.errs.length === 0, pg.errs.join(' | '));

// ================= WARNA =================
let pg = await open('color');
const hexRow = async () => (await pg.locator('tr:has(td:text-is("HEX")) td.mono').innerText());
ok('warna: HEX awal', (await hexRow()) === '#3069e0');
await pg.fill('input[placeholder^="#3069e0"]', 'tomato'); ok('warna: nama CSS -> #ff6347', (await hexRow()) === '#ff6347');
await pg.fill('input[placeholder^="#3069e0"]', 'zzz'); await pg.waitForSelector('[role=alert]'); ok('warna: tidak valid -> pesan', true);
await pg.fill('input[placeholder^="#3069e0"]', '#3069e0');
// bandingkan dengan Chromium: 148 nama + oklch/hsl/hwb acak, lewat piksel canvas
const cmp = await pg.evaluate(() => {
  const L = window.__color; const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d', { willReadFrequently: true });
  const px = (css) => { x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = css; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  let badNames = 0; for (const n of Object.keys(L.NAMED)) { const c = L.parseColor(n); const p = px(n); if (Math.abs(c.r - p[0]) > 0 || Math.abs(c.g - p[1]) > 0 || Math.abs(c.b - p[2]) > 0) badNames++; }
  let s = 11; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32; let worst = 0, n = 0, bad = [];
  const test = (css) => { const c = L.parseColor(css); const p = px(css); const d = Math.max(Math.abs(Math.round(c.r) - p[0]), Math.abs(Math.round(c.g) - p[1]), Math.abs(Math.round(c.b) - p[2])); worst = Math.max(worst, d); n++; if (d > 1) bad.push([css, [c.r, c.g, c.b].map(Math.round), p]); };
  for (let i = 0; i < 300; i++) { test(`oklch(${(0.3 + rnd() * 0.5).toFixed(3)} ${(rnd() * 0.12).toFixed(3)} ${Math.floor(rnd() * 360)})`); test(`hsl(${Math.floor(rnd() * 360)} ${Math.floor(rnd() * 100)}% ${Math.floor(rnd() * 100)}%)`); test(`hwb(${Math.floor(rnd() * 360)} ${Math.floor(rnd() * 50)}% ${Math.floor(rnd() * 50)}%)`); }
  return { names: Object.keys(L.NAMED).length, badNames, worst, n, bad: bad.slice(0, 3) };
});
ok(`warna: ${cmp.names} nama CSS persis sama dengan Chromium`, cmp.badNames === 0, JSON.stringify(cmp));
ok(`warna: ${cmp.n} oklch/hsl/hwb acak sama dengan Chromium (selisih maks ${cmp.worst} kanal)`, cmp.worst <= 1, JSON.stringify(cmp.bad));
await pg.click('role=tab[name="Kontras WCAG"]');
let t = await pg.innerText('body'); ok('kontras: #767676/putih = 4.54 lulus AA', t.includes('4.54 : 1') && !t.includes('Saran perbaikan'));
await pg.fill('input[placeholder^="#3069e0"] >> nth=0', '#777777');
await pg.waitForFunction(() => document.body.innerText.includes('4.48 : 1')); ok('kontras: #777 = 4.48 gagal AA + saran', (await pg.innerText('body')).includes('Saran perbaikan'));
await pg.click('button:has-text("Pakai") >> nth=0');
t = await pg.innerText('body'); const m = /(\d+\.\d+) : 1/.exec(t); ok('kontras: saran diterapkan -> ≥ 4.5', m && parseFloat(m[1]) >= 4.5, t.slice(0, 300));
await pg.click('role=tab[name="Palet"]');
ok('palet: 11 langkah skala + skema', (await pg.locator('.cl-sw').count()) >= 11 + 3);
await pg.click('button[aria-label="Salin variabel CSS"]'); const clip = await pg.evaluate(() => navigator.clipboard.readText());
ok('palet: salin variabel CSS', /^:root \{\n  --brand-50: #[0-9a-f]{6};/.test(clip) && (clip.match(/--brand-/g) ?? []).length === 11, clip.slice(0, 100));
noErr('warna', pg);

// ================= URL =================
pg = await open('url');
await pg.click('text=Contoh'); await pg.waitForSelector('.warn');
t = await pg.innerText('body');
ok('url: komponen & peringatan userinfo', t.includes('contoh.id') && t.includes('8443') && t.includes('userinfo') && t.includes('disembunyikan') && !t.includes(':pass@') );
ok('url: parameter berulang & decode', (await pg.locator('td.mono:text-is("ukuran")').count()) === 2 && t.includes('nasi goreng'));
await pg.click('role=tab[name="Encode / Decode"]'); await pg.fill('textarea[aria-label="Masukan"]', 'a b&c=é');
ok('url: encode', (await pg.inputValue('textarea[aria-label^="Hasil"]')) === 'a%20b%26c%3D%C3%A9');
await pg.click('role=tab[name="Decode"]'); await pg.fill('textarea[aria-label="Masukan"]', '%2525252F'); await pg.fill('input[aria-label="Maksimum lapis decode"]', '5');
await pg.waitForFunction(() => document.body.innerText.includes('4 lapis')); ok('url: decode bertingkat', (await pg.inputValue('textarea[aria-label^="Hasil"]')) === '/');
await pg.click('role=tab[name="Query builder"]');
const qb = await pg.inputValue('textarea[aria-label="URL hasil"]'); ok('url: query builder meng-encode', qb === 'https://api.contoh.id/cari?q=nasi%20goreng&kota=Jakarta%20Barat', qb);
await pg.click('role=tab[name="Cheat sheet HTTP"]'); await pg.fill('input[aria-label="Cari"]', '404');
t = await pg.innerText('.tw'); ok('url: cheat sheet filter 404', t.includes('Not Found') && !t.includes('Bad Gateway'));
await pg.click('role=tab[name="Header"]'); await pg.fill('input[aria-label="Cari"]', 'cors'); ok('url: cheat sheet header CORS', (await pg.innerText('.tw')).includes('Access-Control-Allow-Origin'));
noErr('url', pg);

// ================= QR =================
pg = await open('qr');
await pg.waitForSelector('.qr-box svg');
const svg1 = await pg.innerHTML('.qr-box');
await pg.fill('textarea[aria-label="Isi QR"]', 'Halo Dunia 👋 https://example.com/é');
await pg.waitForFunction((s) => document.querySelector('.qr-box').innerHTML !== s, svg1); ok('qr: SVG berubah mengikuti isi', true);
const d1 = await dl(pg, () => pg.click('button:has-text("PNG")'), 'qr.png');
const d2 = await dl(pg, () => pg.click('button:has-text("SVG")'), 'qr.svg');
const dec = py(`import cv2, sys\nfrom PIL import Image\nim = cv2.imread('${d1.p}', cv2.IMREAD_GRAYSCALE)\nprint(im.shape[0] == im.shape[1], cv2.QRCodeDetector().detectAndDecode(im)[0])`);
ok('qr: PNG unduhan dari browser terbaca OpenCV persis', dec === 'True Halo Dunia 👋 https://example.com/é', dec);
const sp = await ctx.newPage(); await sp.setViewportSize({ width: 700, height: 700 }); await sp.goto('file://' + d2.p); await sp.screenshot({ path: join(tmp, 'svg.png') }); await sp.close();
const svgDec = py(`import cv2\nim = cv2.imread('svg.png', cv2.IMREAD_GRAYSCALE)\nprint(cv2.QRCodeDetector().detectAndDecode(im)[0])`);
ok('qr: SVG unduhan (dirender Chromium) terbaca OpenCV', svgDec === 'Halo Dunia 👋 https://example.com/é', svgDec);
await pg.selectOption('select >> nth=0', 'wifi'); await pg.fill('input[aria-label="SSID"]', 'Rumah;Budi'); await pg.fill('input[aria-label="Password"]', 'p:ss');
await pg.click('button:has-text("Salin isi")'); const clipq = await pg.evaluate(() => navigator.clipboard.readText());
ok('qr: payload WiFi di-escape', clipq === 'WIFI:T:WPA;S:Rumah\\;Budi;P:p\\:ss;;', clipq);
await pg.selectOption('select >> nth=0', 'vcard'); await pg.fill('input[aria-label="Nama depan"]', ''); await pg.waitForFunction(() => document.querySelector('[role=alert]')?.textContent.includes('Nama wajib'));
ok('qr: validasi vCard', true);
await pg.selectOption('select >> nth=0', 'text'); await pg.fill('textarea[aria-label="Isi QR"]', 'x');
await pg.fill('input[aria-label="Warna kode"]', '#eeeeee').catch(() => {}); await pg.evaluate(() => { const i = document.querySelector('input[aria-label="Warna kode"]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '#eeeeee'); i.dispatchEvent(new Event('input', { bubbles: true })); });
await pg.waitForSelector('.warn'); ok('qr: peringatan kontras rendah', (await pg.innerText('.warn')).includes('Kontras'));
await pg.fill('textarea[aria-label="Isi QR"]', 'x'.repeat(4000)).catch(() => {}); await pg.waitForSelector('[role=alert]'); ok('qr: terlalu panjang -> pesan', (await pg.innerText('[role=alert]')).includes('terlalu panjang'));
await pg.click('role=tab[name="Baca QR"]');
ok('qr: tanpa BarcodeDetector -> penjelasan jujur', (await pg.innerText('.callout')).includes('belum didukung'));
noErr('qr', pg);
const pg2 = await open('qr', () => { window.BarcodeDetector = class { async detect() { return [{ rawValue: 'https://contoh.id/promo' }]; } }; });
await pg2.click('role=tab[name="Baca QR"]'); await pg2.setInputFiles('input[aria-label="Pilih gambar berisi QR"]', _jn(BUILD, 'fixtures', 'trans.png'));
await pg2.waitForSelector('[aria-label="Isi QR 1"]'); ok('qr: alur baca (BarcodeDetector tiruan; hanya menguji sambungan UI) + peringatan tautan', (await pg2.innerText('body')).includes('Periksa alamatnya') && (await pg2.locator('a:has-text("Buka tautan")').getAttribute('rel')).includes('noopener'));
await pg2.close();

// ================= SCRATCHPAD =================
pg = await open('scratchpad');
await pg.waitForSelector('textarea.sp-area'); ok('scratchpad: satu catatan awal', (await pg.locator('.sp-tab').count()) === 1);
await pg.fill('textarea.sp-area', 'halo\ndunia é😀');
await pg.waitForFunction(() => document.body.innerText.includes('tersimpan'), null, { timeout: 4000 }); ok('scratchpad: autosave + penghitung', (await pg.innerText('[role=status]')).includes('2 baris'));
await pg.click('button:has-text("Catatan baru")'); await pg.fill('textarea.sp-area', 'kedua'); await pg.waitForTimeout(800);
await pg.dblclick('.sp-tab.on button >> nth=0'); await pg.fill('input[aria-label^="Nama baru"]', 'Rencana'); await pg.press('input[aria-label^="Nama baru"]', 'Enter');
ok('scratchpad: ubah nama', (await pg.locator('.sp-tab').allInnerTexts()).some((x) => x.includes('Rencana')));
await pg.waitForTimeout(700);
await pg.reload(); await pg.waitForSelector('textarea.sp-area');
ok('scratchpad: tetap ada setelah reload (IndexedDB)', (await pg.locator('.sp-tab').count()) === 2 && (await pg.locator('.sp-tab button[role=tab]').allInnerTexts()).includes('Rencana'));
await pg.click('button[role=tab]:has-text("Catatan 1")'); ok('scratchpad: isi tersimpan utuh', (await pg.inputValue('textarea.sp-area')) === 'halo\ndunia é😀');
const ex = await dl(pg, () => pg.click('button:has-text("Ekspor semua")'), 'ex.json');
const exo = JSON.parse(readFileSync(ex.p, 'utf8')); ok('scratchpad: ekspor JSON', exo.kind === 'tulxit-scratchpad' && exo.notes.length === 2 && exo.notes[0].content === 'halo\ndunia é😀');
await pg.setInputFiles('input[aria-label="Impor catatan"]', ex.p); await pg.waitForFunction(() => document.body.innerText.includes('2 catatan diimpor'));
ok('scratchpad: impor menambah (tidak menimpa), judul unik', (await pg.locator('.sp-tab button[role=tab]').allInnerTexts()).sort().join('|') === ['Catatan 1', 'Catatan 1 (2)', 'Rencana', 'Rencana (2)'].join('|'));
writeFileSync(join(tmp, 'bad.json'), '{"kind":"lain"}'); await pg.setInputFiles('input[aria-label="Impor catatan"]', join(tmp, 'bad.json')); await pg.waitForSelector('[role=alert]');
ok('scratchpad: impor rusak -> pesan', (await pg.innerText('[role=alert]')).includes('bukan ekspor Scratchpad'));
await pg.click('button[aria-label^="Hapus Rencana (2)"]'); await pg.click('button[aria-label^="Klik lagi untuk menghapus Rencana (2)"]'); await pg.waitForFunction(() => document.querySelectorAll('.sp-tab').length === 3); ok('scratchpad: hapus dua langkah', true);
noErr('scratchpad', pg);

// ================= MIGRASI DATA LAMA (IndexedDB "palugada" -> "tulxit") =================
{
  const c2 = await browser.newContext(); const p = await c2.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && p.errs.push(m.text()));
  await p.goto(`${base}/page.html?t=url`); await p.waitForSelector('#root *');
  await p.evaluate(() => new Promise((res, rej) => { const r = indexedDB.open('palugada', 1); r.onupgradeneeded = () => { for (const s of ['history', 'documents', 'projects', 'holidays']) r.result.createObjectStore(s, { keyPath: 'id' }); }; r.onsuccess = () => { const t = r.result.transaction(['documents', 'projects'], 'readwrite'); t.objectStore('documents').put({ id: 'n1', tool: 'scratchpad', title: 'Catatan Lama', content: 'isi dari database lama', updated: 1, order: 0 }); t.objectStore('projects').put({ id: 'p1', name: 'proyek-lama', files: [{ path: 'index.html', content: 'x' }], updated: 2 }); t.oncomplete = () => { r.result.close(); res(); }; }; r.onerror = () => rej(r.error); }));
  await p.goto(`${base}/page.html?t=scratchpad`); await p.waitForSelector('textarea.sp-area');
  ok('migrasi: catatan dari database lama muncul (satu tab, isi utuh)', JSON.stringify(await p.locator('.sp-tab button[role=tab]').allInnerTexts()) === '["Catatan Lama"]' && (await p.inputValue('textarea.sp-area')) === 'isi dari database lama');
  let info; for (let i = 0; i < 30; i++) { info = await p.evaluate(async () => ({ dbs: (await indexedDB.databases()).map((d) => d.name).sort(), proj: await new Promise((res) => { const r = indexedDB.open('tulxit'); r.onsuccess = () => { const q = r.result.transaction('projects').objectStore('projects').getAll(); q.onsuccess = () => { r.result.close(); res(q.result.map((x) => x.name)); }; }; }) })); if (!info.dbs.includes('palugada')) break; await p.waitForTimeout(150); }
  ok('migrasi: semua store disalin (proyek ikut), database lama dihapus', JSON.stringify(info) === '{"dbs":["tulxit"],"proj":["proyek-lama"]}', JSON.stringify(info));
  ok('migrasi: tanpa error', p.errs.length === 0, p.errs.join('|')); await c2.close();
}

// ================= GENERATOR (password & data palsu) =================
pg = await open('generator');
await pg.click('role=tab[name="Password"]'); await pg.waitForSelector('.pw-row');
const pw = await pg.locator('.pw-row span').first().innerText(); ok('password: 20 karakter, 4 jenis', pw.length === 20 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw), pw);
ok('password: indikator kekuatan', (await pg.innerText('body')).includes('Sangat kuat'));
await pg.fill('input[aria-label="Panjang password"]', '8'); await pg.click('button:has-text("Buat")'); ok('password: panjang 8', (await pg.locator('.pw-row span').first().innerText()).length === 8);
await pg.fill('input[aria-label="Panjang password"]', '2'); await pg.click('button:has-text("Buat")'); await pg.waitForSelector('[role=alert]'); ok('password: panjang terlalu kecil -> pesan', (await pg.innerText('[role=alert]')).includes('Panjang minimal'));
await pg.click('role=tab[name="Passphrase (kata)"]'); await pg.waitForFunction(() => /^[a-z]+(-[a-z]+){4}$/.test(document.querySelector('.pw-row span')?.textContent ?? ''));
ok('password: passphrase 5 kata', true);
await pg.click('role=tab[name="Data palsu"]'); await pg.waitForSelector('textarea[aria-label="Hasil"]');
const j1 = await pg.inputValue('textarea[aria-label="Hasil"]'); ok('data palsu: JSON valid 20 baris', JSON.parse(j1).length === 20);
await pg.fill('input[aria-label="Seed"]', 'abc'); const a1 = await pg.inputValue('textarea[aria-label="Hasil"]'); await pg.fill('input[aria-label="Seed"]', 'xyz'); await pg.fill('input[aria-label="Seed"]', 'abc');
ok('data palsu: seed sama -> hasil sama', (await pg.inputValue('textarea[aria-label="Hasil"]')) === a1);
await pg.selectOption('select:has(option[value=ndjson])', 'sql'); await pg.fill('input[aria-label="Nama tabel"]', 'x; DROP'); await pg.waitForSelector('[role=alert]'); ok('data palsu: nama tabel berbahaya ditolak', (await pg.innerText('[role=alert]')).includes('Nama tabel'));
noErr('generator', pg);

// ================= GAMBAR =================
pg = await open('image');
await pg.setInputFiles('input[aria-label="Pilih gambar (pemilih berkas)"]', _jn(BUILD, 'fixtures', 'foto.jpg'));
await pg.waitForFunction(() => document.querySelector('tbody td:nth-child(4)')?.textContent.includes('×'), null, { timeout: 15000 });
let row = await pg.innerText('tbody tr'); ok('gambar: orientasi EXIF diterapkan (2000×1500 + orientasi 6 → 1500×2000)', row.includes('1500×2000'), row);
ok('gambar: hasil lebih kecil dari asli', /\(-\d+%\)/.test(row), row);
const w = await dl(pg, () => pg.click('button[aria-label^="Unduh foto.jpg"]'), 'out.webp');
ok('gambar: unduhan WebP asli, tanpa EXIF/GPS', py(`from PIL import Image\nim=Image.open('${w.p}')\nprint(im.format, im.size, len(im.getexif()), 'exif' in im.info)`) === 'WEBP (1500, 2000) 0 False', py(`from PIL import Image\nim=Image.open('${w.p}')\nprint(im.format, im.size, len(im.getexif()))`));
await pg.fill('input[aria-label^="Lebar maksimum"]', '500'); await pg.click('button:has-text("Terapkan ulang")');
await pg.waitForFunction(() => document.querySelector('tbody td:nth-child(4)')?.textContent.includes('500×667'), null, { timeout: 15000 }); ok('gambar: lebar maks 500 -> 500×667', true);
await pg.selectOption('select >> nth=0', 'png'); await pg.click('button:has-text("Terapkan ulang")');
await pg.waitForFunction(() => document.body.innerText.includes('memproses')).catch(() => {}); await pg.waitForFunction(() => !document.body.innerText.includes('memproses'), null, { timeout: 15000 });
const pn = await dl(pg, () => pg.click('button[aria-label^="Unduh foto.jpg"]'), 'out.png'); ok('gambar: PNG', py(`from PIL import Image\nprint(Image.open('${pn.p}').format)`) === 'PNG');
await pg.setInputFiles('input[aria-label="Pilih gambar (pemilih berkas)"]', _jn(BUILD, 'fixtures', 'trans.png')); await pg.selectOption('select >> nth=0', 'jpeg'); await pg.click('button:has-text("Terapkan ulang")');
await pg.waitForFunction(() => !document.body.innerText.includes('memproses'), null, { timeout: 15000 });
await pg.waitForFunction(() => document.querySelectorAll('tbody tr').length >= 2 && [...document.querySelectorAll('tbody tr')].slice(0,2).every((r) => r.textContent.includes('×')), null, { timeout: 15000 });
const jp = await dl(pg, () => pg.click('button[aria-label^="Unduh trans.png"]'), 'out.jpg');
ok('gambar: PNG transparan -> JPEG berlatar putih', py(`from PIL import Image\nim=Image.open('${jp.p}').convert('RGB')\nprint(im.getpixel((2,2)))`) === '(255, 255, 255)');
const zp = await dl(pg, () => pg.click('button:has-text("Unduh semua")'), 'gambar.zip'); ok('gambar: ZIP valid berisi 2 berkas', /No errors/.test(execFileSync('unzip', ['-t', zp.p]).toString()) && execFileSync('unzip', ['-Z1', zp.p]).toString().trim().split('\n').length === 2);
writeFileSync(join(tmp, 'bukan.txt'), 'halo'); await pg.setInputFiles('input[aria-label="Pilih gambar (pemilih berkas)"]', join(tmp, 'bukan.txt'));
ok('gambar: berkas bukan gambar dilewati dengan pesan', (await pg.innerText('body')).includes('Bukan gambar'));
// ganti format TANPA terapkan ulang: nama berkas hasil lama tidak boleh memakai ekstensi format baru
await pg.selectOption('select >> nth=0', 'png'); const stale = await dl(pg, () => pg.click('button[aria-label^="Unduh trans.png"]'), 'stale.bin');
ok('gambar: ekstensi unduhan mengikuti format saat diproses (bukan pilihan terbaru)', stale.name === 'trans.jpg', stale.name);
// Base64
await pg.click('role=tab[name="Base64"]'); await pg.setInputFiles('input[aria-label="Pilih gambar (pemilih berkas)"]', _jn(BUILD, 'fixtures', 'trans.png'));
await pg.waitForSelector('textarea[aria-label="Hasil Base64"]'); const b64 = await pg.inputValue('textarea[aria-label="Hasil Base64"]');
ok('base64: data URI = isi berkas', b64.startsWith('data:image/png;base64,') && Buffer.from(b64.split(',')[1], 'base64').equals(readFileSync(_jn(BUILD, 'fixtures', 'trans.png'))));
await pg.fill('textarea[aria-label="Tempel Base64 atau data URI"]', b64); await pg.waitForSelector('img[alt="Pratinjau hasil decode"]');
ok('base64: decode -> pratinjau + tipe terdeteksi', (await pg.innerText('[role=status]')).includes('PNG') && (await pg.locator('img[alt="Pratinjau hasil decode"]').evaluate((i) => i.complete && i.naturalWidth === 300)));
await pg.fill('textarea[aria-label="Tempel Base64 atau data URI"]', 'bukan base64!'); await pg.waitForSelector('[role=alert]'); ok('base64: tidak valid -> pesan', true);
await pg.fill('textarea[aria-label="Tempel Base64 atau data URI"]', 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>').toString('base64'));
await pg.waitForSelector('.warn'); ok('base64: SVG tidak dirender (mencegah skrip)', (await pg.locator('img[alt="Pratinjau hasil decode"]').count()) === 0);
// EXIF
await pg.click('role=tab[name="Metadata (EXIF)"]'); await pg.setInputFiles('input[aria-label="Pilih foto JPEG/PNG (pemilih berkas)"]', _jn(BUILD, 'fixtures', 'foto.jpg'));
await pg.waitForSelector('.warn'); t = await pg.innerText('body');
ok('exif: tabel tag + peringatan GPS', t.includes('KameraMerk') && t.includes('-6.208333') && t.includes('106.82') && t.includes('lokasi GPS'));
const cl = await dl(pg, () => pg.click('button:has-text("Hapus metadata")'), 'bersih.jpg');
ok('exif: hasil bersih (GPS/Make hilang, orientasi 6 dipertahankan, piksel identik)', py(`from PIL import Image\nimport numpy as np\na=Image.open('${_jn(BUILD, 'fixtures', 'foto.jpg')}');b=Image.open('${cl.p}')\ne=b.getexif()\nprint(e.get(0x0112), e.get(0x010f), e.get(0x8825), np.array_equal(np.array(a),np.array(b)))`) === '6 None None True');
await pg.setInputFiles('input[aria-label="Pilih foto JPEG/PNG (pemilih berkas)"]', _jn(BUILD, 'fixtures', 'trans.png')); await pg.waitForFunction(() => document.body.innerText.includes('Hapus metadata'));
noErr('gambar', pg);

await browser.close(); srv.close();
console.log(fail ? `\n${fail} GAGAL` : '\nSemua UI Fase 4 lulus');
process.exit(fail ? 1 : 0);
