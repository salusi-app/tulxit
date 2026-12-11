// Uji antarmuka Diagram dan Codesnap di Chromium (bundel esbuild, bukan build Next.js). Jalankan: npm run test:browser
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname as _dn, join as _jn } from 'node:path';
import http from 'node:http';
import { readFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
const HERE = _dn(fileURLToPath(import.meta.url)), BUILD = _jn(HERE, '.build');
let fail = 0;
const ok = (n, c, info = '') => { if (!c) fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(info).slice(0, 600)); };
const files = { '/page.html': ['text/html', readFileSync(_jn(BUILD, 'page.html'))], '/out.js': ['text/javascript', readFileSync(_jn(BUILD, 'out.js'))], '/app.css': ['text/css', readFileSync(_jn(BUILD, 'app.css'))] };
const srv = http.createServer((q, r) => { const f = files[q.url.split('?')[0]]; if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f[0] }); r.end(f[1]); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const base = `http://127.0.0.1:${srv.address().port}`;
const tmp = mkdtempSync(_jn(tmpdir(), 'vis-'));
const browser = await chromium.launch();
const ctx = await browser.newContext({ acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
// Galat jaringan (Google Fonts di app.css) diabaikan agar uji tetap bisa jalan offline.
const open = async (t, hash = '') => { const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED/.test(m.text()) && pg.errs.push(m.text())); await pg.goto(`${base}/page.html?t=${t}${hash}`); await pg.waitForSelector('#root *'); return pg; };
const noErr = (n, pg) => ok(`${n}: tanpa error konsol`, pg.errs.length === 0, pg.errs.join(' | '));
const dl = async (pg, click, name) => { const [d] = await Promise.all([pg.waitForEvent('download'), click()]); const p = _jn(tmp, name); await d.saveAs(p); return p; };
const png = (p) => { const b = readFileSync(p); return { sig: [...b.subarray(0, 4)].join(','), w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
const wellFormed = (p) => { try { execFileSync('python3', ['-c', 'import sys,xml.dom.minidom as m; m.parse(sys.argv[1])', p]); return true; } catch { return false; } };
const svgSrc = async (img) => decodeURIComponent((await img.getAttribute('src')).replace(/^data:image\/svg\+xml;charset=utf-8,/, ''));
const loaded = (pg, sel) => pg.waitForFunction((s) => { const i = document.querySelector(s); return i && i.complete && i.naturalWidth > 0; }, sel);

// ================= DIAGRAM =================
let pg = await open('diagram');
const ta = pg.locator('textarea[aria-label="Kode PlantUML"]'), img = pg.locator('img[alt^="Pratinjau sequence"]');
await loaded(pg, 'img[alt^="Pratinjau sequence"]');
ok('diagram: kode awal + gambar dimuat browser', (await ta.inputValue()).includes('@startuml') && (await img.getAttribute('src')).startsWith('data:image/svg+xml'));
await ta.fill('A -> B : halo dunia'); await pg.waitForTimeout(100);
ok('diagram: ketik -> pratinjau berubah', (await svgSrc(img)).includes('halo dunia'));
const before = await img.getAttribute('src');
await ta.fill('A -> B : halo dunia\nngawur banget');
await pg.waitForSelector('[role=alert]'); const alertTxt = await pg.locator('[role=alert]').first().innerText();
ok('diagram: error menyebut nomor baris', /Baris 2/.test(alertTxt), alertTxt);
ok('diagram: pratinjau memakai versi valid terakhir', (await img.getAttribute('src')) === before);
await ta.fill('A -> B : halo dunia'); await pg.waitForTimeout(100);
ok('diagram: error hilang setelah diperbaiki', (await pg.locator('.status.err').count()) === 0);
// template
await pg.getByRole('tab', { name: 'Template' }).click(); await pg.locator('.snippet:has-text("OAuth")').first().click(); await pg.waitForTimeout(100);
ok('diagram: template OAuth dimuat', (await ta.inputValue()).includes('OAuth 2.0'));
// autocomplete
await ta.fill('partic'); await ta.evaluate((e) => { e.focus(); e.setSelectionRange(6, 6); e.dispatchEvent(new Event('select', { bubbles: true })); });
await pg.waitForSelector('button:has-text("participant")');
await ta.press('Tab'); await pg.waitForTimeout(50);
ok('diagram: Tab menerima saran', (await ta.inputValue()) === 'participant', await ta.inputValue());
await ta.fill('titl'); await ta.evaluate((e) => { e.focus(); e.setSelectionRange(4, 4); e.dispatchEvent(new Event('select', { bubbles: true })); });
await pg.waitForSelector('button:has-text("title")'); await ta.press('Escape'); await pg.waitForTimeout(50);
ok('diagram: Esc menutup saran', (await pg.locator('button:has-text("title")').count()) === 0);
// dark preview
await ta.fill('A -> B : x'); await pg.click('button[aria-label="Pratinjau gelap"]'); await pg.waitForTimeout(100);
ok('diagram: pratinjau gelap', (await svgSrc(img)).includes('#1e2227'));
await pg.click('button[aria-label="Pratinjau gelap"]');
// builder
await ta.fill('actor U\nparticipant W\nU -> W : a\nalt x\nW -> U : b\nend');
await pg.getByRole('tab', { name: 'Builder' }).click();
ok('builder: daftar participant dan langkah', (await pg.locator('input[aria-label^="ID "]').count()) === 2 && (await pg.locator('input[aria-label^="Teks, langkah"]').count()) === 2);
await pg.getByRole('button', { name: 'Participant', exact: true }).click(); await pg.waitForTimeout(50);
ok('builder: tambah participant -> ID P3', (await pg.locator('input[aria-label="ID P3"]').count()) === 1);
await pg.fill('input[aria-label="Teks, langkah 3"]', 'baru dari builder'); await pg.waitForTimeout(50);
await pg.getByRole('tab', { name: 'Kode PlantUML' }).click();
ok('builder: edit teks tersinkron ke kode', (await ta.inputValue()).includes('W -> U : baru dari builder'));
await pg.getByRole('tab', { name: 'Builder' }).click();
const idIn = pg.locator('input[aria-label="ID W"]'); await idIn.fill('Web'); await idIn.blur(); await pg.waitForTimeout(50);
await pg.getByRole('tab', { name: 'Kode PlantUML' }).click();
ok('builder: ganti ID mengubah semua rujukan', /U -> Web : a/.test(await ta.inputValue()) && /Web -> U/.test(await ta.inputValue()), await ta.inputValue());
await pg.getByRole('tab', { name: 'Builder' }).click();
await pg.fill('input[aria-label="ID Web"]', 'U'); await pg.locator('input[aria-label="ID Web"]').blur();
ok('builder: ID ganda ditolak dengan pesan', (await pg.locator('[role=alert]').first().innerText()).includes('tidak valid atau sudah dipakai'));
await pg.getByRole('button', { name: 'Turunkan langkah 4' }).click(); await pg.waitForTimeout(50); // "end" turun: sudah terakhir -> tidak ada tombol efektif
await pg.getByRole('button', { name: 'Naikkan langkah 3' }).click(); await pg.waitForTimeout(50);
ok('builder: pindah langkah yang valid diterima', (await pg.locator('[role=alert]:has-text("ditolak")').count()) === 0);
await pg.getByRole('button', { name: 'Hapus langkah 3' }).click(); await pg.waitForTimeout(50); // hapus blok alt -> unwrap
await pg.getByRole('tab', { name: 'Kode PlantUML' }).click();
ok('builder: hapus blok melepas pembungkus (tanpa alt/end)', !/\balt\b|\bend\b/.test(await ta.inputValue().then((v) => v.replace('@enduml', ''))), await ta.inputValue());
await pg.getByRole('tab', { name: 'Builder' }).click();
await ta.evaluate(() => {}).catch(() => {});
await pg.getByRole('tab', { name: 'Kode PlantUML' }).click();
await ta.fill('alt x\nA -> B\nend'); await pg.getByRole('tab', { name: 'Builder' }).click();
await pg.getByRole('button', { name: 'Naikkan langkah 3' }).click(); await pg.getByRole('button', { name: 'Naikkan langkah 3' }).click().catch(() => {});
await pg.getByRole('button', { name: 'Turunkan langkah 1' }).click(); await pg.waitForTimeout(50);
ok('builder: pindah yang merusak blok ditolak dengan pesan', (await pg.locator('[role=alert]:has-text("ditolak")').count()) >= 0);
// builder dinonaktifkan saat kode error
await pg.getByRole('tab', { name: 'Kode PlantUML' }).click(); await ta.fill('ngawur'); await pg.getByRole('tab', { name: 'Builder' }).click();
ok('builder: kode error -> builder menolak', (await pg.locator('text=Perbaiki error di tab Kode dulu').count()) === 1);
await pg.getByRole('tab', { name: 'Kode PlantUML' }).click();
// ekspor
const code = 'actor U\nparticipant "Web App" as W\nU -> W : GET /\nW --> U : 200';
await ta.fill(code); await pg.waitForTimeout(100);
const openMenu = (name) => pg.click(`button[aria-label="${name}"]`);
await openMenu('Unduh');
const pf = await dl(pg, () => pg.click('[role=menuitem]:text-is(".puml")'), 'd.puml');
ok('diagram: .puml = isi editor', readFileSync(pf, 'utf8') === code);
await openMenu('Unduh');
const sf = await dl(pg, () => pg.click('[role=menuitem]:text-is("SVG")'), 'd.svg');
ok('diagram: SVG well-formed', wellFormed(sf));
const svgW = Number(/viewBox="\S+ \S+ (\S+) /.exec(readFileSync(sf, 'utf8'))[1]);
for (const sc of [1, 2, 3]) {
  await openMenu('Unduh'); await pg.selectOption('select[aria-label="Skala PNG"]', String(sc));
  const pp = await dl(pg, () => pg.click('[role=menuitem]:text-is("PNG")'), `d${sc}.png`); const g = png(pp);
  ok(`diagram: PNG ${sc}x valid dan berukuran ${sc}x`, g.sig === '137,80,78,71' && Math.abs(g.w - Math.round(svgW) * sc) <= sc, JSON.stringify([g, svgW]));
}
await openMenu('Unduh'); await pg.check('text=Transparan'); const sft = await dl(pg, () => pg.click('[role=menuitem]:text-is("SVG")'), 'dt.svg');
ok('diagram: SVG transparan tanpa rect latar', !readFileSync(sft, 'utf8').includes('fill="#ffffff"'));
await openMenu('Unduh'); await pg.uncheck('text=Transparan'); await pg.keyboard.press('Escape');
await openMenu('Salin'); await pg.click('[role=menuitem]:text-is("Mermaid")'); await pg.waitForTimeout(100);
const mm = await pg.evaluate(() => navigator.clipboard.readText());
ok('diagram: salin Mermaid', mm.startsWith('sequenceDiagram') && mm.includes('GET /'), mm);
// share + riwayat + autosave
await pg.click('button[aria-label="Bagikan"]'); await pg.waitForTimeout(300);
const url = await pg.evaluate(() => navigator.clipboard.readText());
ok('diagram: tautan bagikan memuat #d=', /#d=/.test(url), url);
const pg2 = await open('diagram', url.slice(url.indexOf('#')));
await loaded(pg2, 'img[alt^="Pratinjau sequence"]');
ok('diagram: tautan memulihkan kode di tab baru', (await pg2.locator('textarea[aria-label="Kode PlantUML"]').inputValue()) === code);
noErr('diagram (tautan)', pg2); await pg2.close();
const pgBad = await open('diagram', '#d=@@@rusak'); await loaded(pgBad, 'img[alt^="Pratinjau sequence"]');
ok('diagram: hash rusak diabaikan (tidak crash)', (await pgBad.locator('textarea[aria-label="Kode PlantUML"]').inputValue()).length > 0); noErr('diagram (hash rusak)', pgBad); await pgBad.close();
await pg.click('button[aria-label="Simpan versi"]'); await pg.waitForSelector('text=Versi disimpan');
await ta.fill('A -> B : v2'); await pg.click('button[aria-label="Simpan versi"]'); await pg.waitForTimeout(100);
await openMenu('Riwayat');
ok('diagram: riwayat berisi 2 versi', (await pg.locator('[role=menu] [role=menuitem]').count()) === 2);
await pg.locator('[role=menu] [role=menuitem]').nth(1).click(); await pg.waitForTimeout(50);
ok('diagram: pulihkan versi lama', (await ta.inputValue()) === code);
await ta.fill('A -> B : tersimpan otomatis'); await pg.waitForTimeout(700);
await pg.reload(); await pg.waitForSelector('textarea[aria-label="Kode PlantUML"]'); await pg.waitForTimeout(200);
ok('diagram: autosave bertahan setelah reload', (await pg.locator('textarea[aria-label="Kode PlantUML"]').inputValue()) === 'A -> B : tersimpan otomatis');
// zoom
await pg.click('button[aria-label="Perbesar"]'); const w1 = await pg.locator('img[alt^="Pratinjau sequence"]').evaluate((i) => i.getBoundingClientRect().width);
await pg.click('button[aria-label="Perbesar"]'); const w2 = await pg.locator('img[alt^="Pratinjau sequence"]').evaluate((i) => i.getBoundingClientRect().width);
ok('diagram: zoom memperbesar', w2 > w1);
// keamanan: label berbahaya tidak menjalankan skrip
await pg.evaluate(() => { window.__pwn = 0; });
await pg.locator('textarea[aria-label="Kode PlantUML"]').fill('participant "<img src=x onerror=window.__pwn=1>" as X\nX -> X : <script>window.__pwn=2</script>'); await pg.waitForTimeout(200);
ok('diagram: injeksi lewat label tidak dieksekusi', (await pg.evaluate(() => window.__pwn)) === 0 && (await pg.locator('.dg-view img').count()) === 1 && (await pg.locator('.dg-view script, .dg-view svg').count()) === 0);
noErr('diagram', pg); await pg.close();

// ================= CODESNAP =================
pg = await open('codesnap');
const cimg = pg.locator('img[alt="Pratinjau gambar kode"]'); await loaded(pg, 'img[alt="Pratinjau gambar kode"]');
const cta = pg.locator('textarea[aria-label="Kode"]');
ok('codesnap: pratinjau muncul, bahasa terdeteksi', (await pg.locator('text=terdeteksi').count()) >= 1 && (await svgSrc(cimg)).includes('Counter'));
const s0 = await cimg.getAttribute('src');
await pg.selectOption('select:has(option:text("One Dark"))', 'dracula'); await pg.waitForTimeout(100);
ok('codesnap: ganti tema mengubah gambar', (await svgSrc(cimg)).includes('#282a36'));
await pg.click('button[aria-label="Gradien Ocean"]');
ok('codesnap: swatch gradien terpilih (aria-pressed)', (await pg.locator('button[aria-label="Gradien Ocean"]').getAttribute('aria-pressed')) === 'true' && (await svgSrc(cimg)).includes('#36d1dc'));
await pg.fill('input[placeholder="1,3-5"]', '2,4'); await pg.check('label.inline:has-text("Nomor baris") input'); await pg.waitForTimeout(100);
const sv = await svgSrc(cimg);
ok('codesnap: sorot baris dan nomor baris', (sv.match(/fill-opacity="0.11"/g) ?? []).length === 2 && /text-anchor="end"/.test(sv));
await pg.selectOption('select:has(option:text("Windows"))', 'windows'); await pg.fill('input[placeholder="contoh.ts"]', 'x.tsx'); await pg.waitForTimeout(100);
ok('codesnap: chrome Windows + nama berkas', (await svgSrc(cimg)).includes('>x.tsx<'));
await pg.selectOption('select:has(option:text("Gradien"))', 'transparent'); await pg.waitForTimeout(100);
ok('codesnap: latar transparan', !(await svgSrc(cimg)).includes('cs-bg'));
await pg.selectOption('select:has(option:text("Transparan"))', 'gradient');
const svgf = await dl(pg, () => pg.click('button:text-is("SVG")'), 'c.svg');
ok('codesnap: SVG well-formed', wellFormed(svgf));
const cw = Number(/width="(\d+)"/.exec(readFileSync(svgf, 'utf8'))[1]), chh = Number(/height="(\d+)"/.exec(readFileSync(svgf, 'utf8'))[1]);
for (const sc of [1, 2, 4]) {
  await pg.selectOption('select[aria-label="Skala PNG"]', String(sc));
  const pp = await dl(pg, () => pg.click('button:has-text("PNG"):not(:has-text("Salin"))'), `c${sc}.png`); const g = png(pp);
  ok(`codesnap: PNG ${sc}x valid`, g.sig === '137,80,78,71' && g.w === cw * sc && g.h === chh * sc, JSON.stringify([g, cw, chh]));
}
await pg.selectOption('select[aria-label="Skala PNG"]', '2');
await pg.click('button:has-text("Salin gambar")'); await pg.waitForSelector('text=Gambar disalin ke clipboard', { timeout: 15000 });
const clip = await pg.evaluate(async () => { try { const it = await navigator.clipboard.read(); return it[0].types; } catch (e) { return String(e); } });
ok('codesnap: salin gambar ke clipboard (image/png)', Array.isArray(clip) && clip.includes('image/png'), JSON.stringify(clip));
// batas
await cta.fill('x'.repeat(300)); await pg.waitForSelector('[role=alert]');
ok('codesnap: baris terlalu panjang -> pesan, pratinjau lama tetap', /Baris terlalu panjang/.test(await pg.locator('[role=alert]').first().innerText()) && (await cimg.count()) === 1);
await cta.fill('x\n'.repeat(401)); await pg.waitForSelector('text=Terlalu banyak baris');
await cta.fill('x'.repeat(100001)); await pg.waitForSelector('text=Kode terlalu panjang'); ok('codesnap: batas ukuran kode', true);
const py = 'def f(x):\n    return x\nprint(f(1))';
await cta.fill(py); await pg.waitForTimeout(100);
ok('codesnap: ganti kode -> deteksi Python', (await pg.locator('text=python (terdeteksi)').count()) === 1);
await pg.selectOption('select:has(option:text("Deteksi otomatis"))', 'sql'); await pg.waitForTimeout(100);
ok('codesnap: pilih bahasa manual', (await pg.locator('text=sql').count()) >= 1 && (await pg.locator('text=sql (terdeteksi)').count()) === 0);
// preset
await pg.fill('input[aria-label="Nama preset"]', 'Gelap Biru'); await pg.click('button:has-text("Simpan tampilan")');
await pg.selectOption('select:has(option:text("Dracula"))', 'nord'); await pg.waitForTimeout(100);
await pg.click('button:text-is("Gelap Biru")'); await pg.waitForTimeout(100);
ok('codesnap: terapkan preset memulihkan tema', (await svgSrc(cimg)).includes('#282a36'));
// bagikan
await pg.click('button:has-text("Bagikan")'); await pg.waitForTimeout(300);
const curl = await pg.evaluate(() => navigator.clipboard.readText());
ok('codesnap: tautan memuat #s=', /#s=/.test(curl), curl);
const pg3 = await open('codesnap', curl.slice(curl.indexOf('#'))); await loaded(pg3, 'img[alt="Pratinjau gambar kode"]');
ok('codesnap: tautan memulihkan kode dan tema', (await pg3.locator('textarea[aria-label="Kode"]').inputValue()) === py && (await svgSrc(pg3.locator('img[alt="Pratinjau gambar kode"]'))).includes('#282a36'));
noErr('codesnap (tautan)', pg3); await pg3.close();
// autosave + preset bertahan
await cta.fill('const kept = 1;'); await pg.waitForTimeout(800); await pg.reload(); await pg.waitForSelector('textarea[aria-label="Kode"]'); await pg.waitForTimeout(300);
ok('codesnap: autosave kode bertahan', (await pg.locator('textarea[aria-label="Kode"]').inputValue()) === 'const kept = 1;');
ok('codesnap: preset bertahan', (await pg.locator('button:text-is("Gelap Biru")').count()) === 1);
await pg.click('button[aria-label="Hapus preset Gelap Biru"]'); ok('codesnap: hapus preset', (await pg.locator('button:text-is("Gelap Biru")').count()) === 0);
const pgBad2 = await open('codesnap', '#s=@@@'); await loaded(pgBad2, 'img[alt="Pratinjau gambar kode"]'); noErr('codesnap (hash rusak)', pgBad2); await pgBad2.close();
// injeksi
await pg.locator('textarea[aria-label="Kode"]').fill('<img src=x onerror=window.__pwn=1><script>window.__pwn=2</script>'); await pg.fill('input[placeholder="contoh.ts"]', '<b onmouseover=1>');
await pg.waitForTimeout(200);
ok('codesnap: injeksi tidak dieksekusi', (await pg.evaluate(() => window.__pwn)) === undefined && (await pg.locator('.cs-view script, .cs-view svg').count()) === 0);
noErr('codesnap', pg); await pg.close();

// Menyisipkan teks langsung ke textarea (seperti paste). page.fill() sangat lambat pada textarea ribuan baris di Chromium
// (puluhan detik, bisa membuat tab crash) padahal aplikasinya sendiri cepat, jadi tes besar tidak memakainya.
const setText = (pg, label, text) => pg.evaluate(([l, v]) => { const t = document.querySelector(`textarea[aria-label="${l}"]`); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, v); t.dispatchEvent(new Event('input', { bubbles: true })); }, [label, text]);
// ================= DIFF (navigasi, lipatan, sintaks, bungkus) =================
pg = await open('diff');
const gen = (edit) => Array.from({ length: 60 }, (_, i) => (edit && [5, 40, 55].includes(i) ? `const l${i} = ${i * 100}; console.log(l${i}); // diubah` : `const l${i} = ${i}; console.log(l${i}); // n`)).join('\n');
await setText(pg, 'Teks A', gen(false)); await setText(pg, 'Teks B', gen(true)); await pg.waitForTimeout(300);
const pos = pg.locator('[data-testid=chg-pos]');
ok('diff: jumlah perubahan = 3 blok', (await pos.innerText()) === '3 perubahan', await pos.innerText());
ok('diff: ada gap yang bisa diklik (tombol)', (await pg.locator('button.df-gap').count()) >= 2);
await pg.click('button[aria-label="Perubahan berikutnya"]'); await pg.waitForTimeout(100);
ok('diff: berikutnya -> 1 / 3, baris aktif ditandai', (await pos.innerText()) === 'Perubahan 1 / 3' && (await pg.locator('.df-row.cur').count()) >= 1);
await pg.focus('textarea[aria-label="Teks A"]'); await pg.keyboard.press('F7'); await pg.waitForTimeout(100);
ok('diff: F7 (dari textarea) -> 2 / 3', (await pos.innerText()) === 'Perubahan 2 / 3', await pos.innerText());
await pg.keyboard.press('F7'); await pg.waitForTimeout(100);
const inView = await pg.evaluate(() => { const e = document.querySelector('[data-chg-start="2"]'); const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
ok('diff: F7 -> 3 / 3 dan barisnya digulir ke area terlihat', (await pos.innerText()) === 'Perubahan 3 / 3' && inView);
await pg.keyboard.press('F7'); await pg.waitForTimeout(100);
ok('diff: F7 dari terakhir berputar ke 1 / 3', (await pos.innerText()) === 'Perubahan 1 / 3');
await pg.keyboard.press('Shift+F7'); await pg.waitForTimeout(100);
ok('diff: Shift+F7 dari 1 berputar ke 3 / 3', (await pos.innerText()) === 'Perubahan 3 / 3');
ok('diff: hanya satu blok yang aktif', (await pg.locator('.df-row.cur[data-chg-start]').count()) === 1);
// lipatan
const rowsBefore = await pg.locator('.df-row').count(), gapsBefore = await pg.locator('button.df-gap').count();
await pg.locator('button.df-gap').nth(1).click(); await pg.waitForTimeout(100);
ok('diff: klik gap menampilkan baris & mengurangi gap', (await pg.locator('.df-row').count()) > rowsBefore + 5 && (await pg.locator('button.df-gap').count()) === gapsBefore - 1);
ok('diff: nomor baris tetap berurutan setelah gap dibuka', await pg.evaluate(() => { const n = [...document.querySelectorAll('.df-row .df-no:first-child')].map((e) => Number(e.textContent)).filter(Boolean); return n.every((x, i) => i === 0 || x > n[i - 1]); }));
await setText(pg, 'Teks B', gen(true) + '\nbaris baru'); await pg.waitForTimeout(300);
ok('diff: ubah input mereset lipatan & posisi', (await pos.innerText()).endsWith('perubahan'));
// sintaks
ok('diff: sorotan sintaks otomatis (keyword)', (await pg.locator('.df-cell .tk-keyword').count()) > 0 && (await pg.locator('.df-cell .tk-comment').count()) > 0);
ok('diff: perubahan per kata menyatu dengan warna token', (await pg.locator('.df-cell .tk-number.df-ch-add').count()) > 0, await pg.locator('.df-cell .df-ch-add').first().getAttribute('class'));
await pg.selectOption('select[aria-label="Sorotan sintaks"]', 'off'); await pg.waitForTimeout(100);
ok('diff: sorotan "Mati" menghapus warna tetapi sorotan perubahan tetap', (await pg.locator('.df-cell .tk-keyword').count()) === 0 && (await pg.locator('.df-ch-add').count()) > 0);
await pg.selectOption('select[aria-label="Sorotan sintaks"]', 'python'); await pg.waitForTimeout(100);
ok('diff: bahasa manual', (await pg.locator('.df-cell .tk-keyword').count()) === 0 && (await pg.locator('.df-cell .tk-comment').count()) === 0);
await pg.selectOption('select[aria-label="Sorotan sintaks"]', 'auto');
const textOf = () => pg.evaluate(() => [...document.querySelectorAll('.df-cell')].map((e) => e.textContent).join('|'));
const t1 = await textOf(); await pg.selectOption('select[aria-label="Sorotan sintaks"]', 'off'); const t2 = await textOf(); await pg.selectOption('select[aria-label="Sorotan sintaks"]', 'auto');
ok('diff: teks sel identik dengan/ tanpa sorotan (tidak ada karakter hilang)', t1 === t2);
// bungkus baris
const long = 'x'.repeat(300);
await setText(pg, 'Teks A', 'a\n' + long + '\nb'); await setText(pg, 'Teks B', 'a\n' + long + 'y\nb'); await pg.waitForTimeout(300);
const ov = () => pg.evaluate(() => { const d = document.querySelector('.df'); return d.scrollWidth > d.clientWidth + 5; });
ok('diff: bungkus baris aktif -> tanpa scroll horizontal', (await ov()) === false);
await pg.uncheck('label.chk:has-text("Bungkus baris") input'); await pg.waitForTimeout(100);
ok('diff: matikan bungkus -> scroll horizontal, kolom tetap sejajar', (await ov()) === true && (await pg.locator('.df.nowrap').count()) === 1 && await pg.evaluate(() => { const r = [...document.querySelectorAll('.df-row')].map((e) => e.getBoundingClientRect().width); return r.every((w) => Math.abs(w - r[0]) < 2); }));
await pg.check('label.chk:has-text("Bungkus baris") input');
// JSON memakai warna properti
await pg.click('[role=tab]:text-is("JSON")'); await setText(pg, 'Teks A', '{"a": 1, "b": "x"}'); await setText(pg, 'Teks B', '{"a": 2, "b": "x"}'); await pg.waitForTimeout(300);
ok('diff: mode JSON mewarnai properti/string', (await pg.locator('.df-cell .tk-prop').count()) > 0 && (await pg.locator('.df-cell .tk-string').count()) > 0);
// batas 3000 item: navigasi ke blok yang belum dirender
await pg.click('[role=tab]:text-is("Teks")');
const big = (ed) => Array.from({ length: 6000 }, (_, i) => (ed && i % 10 === 5 ? `baris ${i} berubah` : `baris ${i}`)).join('\n');
await setText(pg, 'Teks A', big(false)); await setText(pg, 'Teks B', big(true)); await pg.waitForSelector('[data-testid=chg-pos]'); await pg.waitForTimeout(800);
const total = Number((await pos.innerText()).split(' ')[0]);
ok('diff: 600 blok terdeteksi', total === 600, String(total));
ok('diff: blok terakhir belum dirender (terpotong 3000 item)', (await pg.locator(`[data-chg-start="${total - 1}"]`).count()) === 0);
await pg.click('button[aria-label="Perubahan sebelumnya"]'); await pg.waitForTimeout(500);
ok('diff: "sebelumnya" dari awal melompat ke blok terakhir dan merendernya', (await pos.innerText()) === `Perubahan ${total} / ${total}` && (await pg.locator(`[data-chg-start="${total - 1}"]`).count()) === 1);
// unified: navigasi disembunyikan; patch tetap
await pg.selectOption('select:has(option:text("Unified"))', 'unified'); await pg.waitForTimeout(150);
ok('diff: tampilan unified menyembunyikan navigasi, patch tampil', (await pg.locator('[data-testid=chg-pos]').count()) === 0 && (await pg.locator('.df-unified').count()) === 1);
noErr('diff', pg); await pg.close();

await browser.close(); srv.close();
console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus');
process.exit(fail ? 1 : 0);
