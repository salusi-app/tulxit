// Uji Coret-coret di Chromium: menggambar dengan mouse/sentuhan sungguhan lalu membaca PIKSEL kanvas, teks Comic Sans,
// penghapus, warna, urungkan, simpan otomatis (IndexedDB), ekspor PNG, kuota, dan data tersimpan yang berbahaya.
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname as _dn, join as _jn } from 'node:path';
import http from 'node:http';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
const HERE = _dn(fileURLToPath(import.meta.url)), BUILD = _jn(HERE, '.build');
let fail = 0;
const ok = (n, c, info = '') => { if (!c) fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(info).slice(0, 600)); };
const files = { '/page.html': ['text/html', readFileSync(_jn(BUILD, 'page.html'))], '/out.js': ['text/javascript', readFileSync(_jn(BUILD, 'out.js'))], '/app.css': ['text/css', readFileSync(_jn(BUILD, 'app.css'))] };
const srv = http.createServer((q, r) => { const f = files[q.url.split('?')[0]]; if (!f) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f[0] }); r.end(f[1]); });
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const base = `http://127.0.0.1:${srv.address().port}`;
const tmp = mkdtempSync(_jn(tmpdir(), 'coret-'));
const browser = await chromium.launch();
const newCtx = (o = {}) => browser.newContext({ acceptDownloads: true, viewport: { width: 1200, height: 900 }, ...o });
// Galat jaringan (Google Fonts di app.css) diabaikan agar uji tetap bisa jalan offline.
const open = async (ctx) => { const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', (e) => pg.errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && !/ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED/.test(m.text()) && pg.errs.push(m.text())); await pg.goto(`${base}/page.html?t=coret`); await pg.waitForSelector('canvas.co-canvas'); await pg.waitForFunction(() => !document.querySelector('canvas.co-canvas').style.pointerEvents); await pg.waitForTimeout(250); return pg; };
const box = (pg) => pg.locator('canvas.co-canvas').boundingBox();
const at = async (pg, fx, fy) => { const b = await box(pg); return [b.x + b.width * fx, b.y + b.height * fy]; };
const drag = async (pg, pts) => { const [x0, y0] = await at(pg, ...pts[0]); await pg.mouse.move(x0, y0); await pg.mouse.down(); for (const p of pts.slice(1)) { const [x, y] = await at(pg, ...p); await pg.mouse.move(x, y, { steps: 6 }); } await pg.mouse.up(); };
const pxAt = (pg, x, y) => pg.evaluate(([x, y]) => { const c = document.querySelector('canvas.co-canvas'), k = c.width / c.getBoundingClientRect().width; return [...c.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data]; }, [x, y]);
const run = (pg, x, y0, y1) => pg.evaluate(([x, y0, y1]) => { const c = document.querySelector('canvas.co-canvas'), k = c.width / c.getBoundingClientRect().width; const d = c.getContext('2d').getImageData(Math.round(x * k), Math.round(y0 * k), 1, Math.round((y1 - y0) * k)).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n / k; }, [x, y0, y1]);
const px = (pg, fx, fy) => pg.evaluate(([fx, fy]) => { const c = document.querySelector('canvas.co-canvas'); return [...c.getContext('2d').getImageData(Math.round(fx * (c.width - 1)), Math.round(fy * (c.height - 1)), 1, 1).data]; }, [fx, fy]);
const ink = (pg) => pg.evaluate(() => { const c = document.querySelector('canvas.co-canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) { n++; const p = (i - 3) / 4, x = p % c.width, y = (p / c.width) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { n, x0, y0, x1, y1, w: c.width, h: c.height }; });
const near = (a, b, t = 12) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= t);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dump = (pg) => pg.evaluate(async () => { const db = await new Promise((r) => { const q = indexedDB.open('tulxit'); q.onsuccess = () => r(q.result); }); const row = await new Promise((r) => { const q = db.transaction('documents').objectStore('documents').get('coret-main'); q.onsuccess = () => r(q.result); }); db.close(); return row ?? null; });
const stub = (ctx, usage, quota = 1e9) => ctx.addInitScript((c) => Object.defineProperty(navigator, 'storage', { configurable: true, value: { estimate: async () => ({ usage: c.u, quota: c.q }), persisted: async () => false, persist: async () => false } }), { u: usage, q: quota });
const pickColor = async (pg, c) => { await pg.click('button[aria-haspopup]'); await pg.click(`button[aria-label="Warna ${c}"]`); };

// ===== 1. tampilan dan 4 pilihan =====
let ctx = await newCtx(); let pg = await open(ctx);
const labels = await pg.locator('[role=toolbar] button.co-icon').evaluateAll((els) => els.map((e) => [e.getAttribute('aria-label'), e.getAttribute('title'), e.innerText.trim()]));
ok('empat pilihan utama + tiga aksi, semuanya tombol ikon (aria-label dan tooltip ada)', ['Pensil', 'Huruf', 'Hapus', 'Warna', 'Urungkan', 'Bersihkan', 'Unduh PNG'].every((n) => labels.some((l) => l[0] === n && l[1])) && labels.length === 7, JSON.stringify(labels));
ok('tombol ikon TIDAK menampilkan teks label apa pun', labels.every((l) => l[2] === ''), JSON.stringify(labels));
ok('tombol ikon berisi ikon (svg)', await pg.locator('[role=toolbar] button.co-icon svg').count() >= 7);
ok('Pensil terpilih secara bawaan (aria-pressed)', (await pg.locator('button[aria-label="Pensil"]').getAttribute('aria-pressed')) === 'true' && (await pg.locator('button[aria-label="Huruf"]').getAttribute('aria-pressed')) === 'false');
const geo = async () => pg.evaluate(() => { const c = document.querySelector('canvas.co-canvas'), r = c.getBoundingClientRect(), w = document.querySelector('.co-wrap').getBoundingClientRect(), bar = document.querySelector('.co-bar').getBoundingClientRect(); return { w: r.width, h: r.height, top: r.top, bottom: r.bottom, ww: w.width, barBottom: bar.bottom, iw: innerWidth, ih: innerHeight, sh: document.scrollingElement.scrollHeight, ch: document.scrollingElement.clientHeight, ta: getComputedStyle(c).touchAction, bw: c.width, bh: c.height }; });
let G = await geo();
ok('kanvas PENUH: selebar wadah dan mengisi sisa tinggi layar (bawah ≈ tinggi layar - 16)', Math.abs(G.w - G.ww) < 2 && G.w > 1100 && Math.abs(G.ih - 16 - G.bottom) < 3 && G.h > 700, JSON.stringify(G));
ok('kanvas penuh tidak membuat halaman bergulir; touch-action none', G.sh <= G.ch + 1 && G.ta === 'none', JSON.stringify(G));
ok('bitmap kanvas sebesar ukuran tampil (1:1, dpr 1)', Math.abs(G.bw - G.w) <= 1 && Math.abs(G.bh - G.h) <= 1);
ok('awal: kanvas transparan (kosong), Urungkan/Bersihkan/Unduh nonaktif', (await ink(pg)).n === 0 && await pg.locator('button[aria-label="Urungkan"]').isDisabled() && await pg.locator('button[aria-label="Bersihkan"]').isDisabled() && await pg.locator('button[aria-label="Unduh PNG"]').isDisabled());

// kanvas tidak boleh berubah gaya/posisi saat alat diganti (dulu kelas co-text bentrok dengan gaya kotak teks)
for (const [label, cursor] of [['Huruf', 'text'], ['Hapus', 'cell'], ['Pensil', 'crosshair']]) {
  await pg.click(`button[aria-label="${label}"]`);
  const cs = await pg.locator('canvas.co-canvas').evaluate((c) => { const s = getComputedStyle(c), r = c.getBoundingClientRect(), h = document.querySelector('.co-bar').getBoundingClientRect(); return { pos: s.position, cur: s.cursor, bg: s.backgroundColor, bs: s.borderTopStyle, below: r.top >= h.bottom - 1 ? 'ok' : 'tumpang-tindih', w: r.width }; });
  ok(`alat ${label}: kanvas tetap statis, putih, bergaris solid, kursor ${cursor}, tidak menimpa toolbar`, cs.pos === 'static' && cs.cur === cursor && cs.bg === 'rgb(255, 255, 255)' && cs.bs === 'solid' && cs.below === 'ok' && cs.w > 500, JSON.stringify(cs));
}

// ===== 2. pensil =====
await drag(pg, [[0.2, 0.3], [0.5, 0.3], [0.8, 0.5]]);
ok('pensil: garis tergambar warna hitam bawaan (#1d2330) dan buram', near(await px(pg, 0.35, 0.3), [...hex('#1d2330'), 255], 14), JSON.stringify(await px(pg, 0.35, 0.3)));
ok('pensil: di luar garis tetap transparan', (await px(pg, 0.35, 0.7))[3] === 0);
ok('pensil: titik tunggal (klik tanpa geser) menjadi bulatan', await (async () => { const [x, y] = await at(pg, 0.5, 0.8); await pg.mouse.click(x, y); return (await px(pg, 0.5, 0.8))[3] > 200; })());
ok('menggambar mengaktifkan Urungkan/Bersihkan/Unduh', await pg.locator('button[aria-label="Urungkan"]').isEnabled() && await pg.locator('button[aria-label="Unduh PNG"]').isEnabled());
// ukuran
await pg.evaluate(() => { document.querySelector('canvas.co-canvas').getContext('2d').clearRect(0, 0, 9999, 9999); });
const thick = async (size) => { await pg.locator('input[aria-label="Ukuran"]').fill(String(size)); await pg.click('button[aria-label="Bersihkan"]'); await drag(pg, [[0.3, 0.5], [0.7, 0.5]]); const b = await ink(pg); const k = b.h / (await box(pg)).height; return (b.y1 - b.y0 + 1) / k; };
const t2 = await thick(2), t24 = await thick(24);
ok('ukuran: 2 -> ±2 px, 24 -> ±24 px (piksel layar)', Math.abs(t2 - 2) < 1.2 && Math.abs(t24 - 24) < 2, `t2=${t2.toFixed(1)} t24=${t24.toFixed(1)}`);
await pg.locator('input[aria-label="Ukuran"]').fill('6');

// ===== 3. warna =====
await pg.click('button[aria-label="Bersihkan"]');
await pg.click('button[aria-haspopup]');
ok('Warna: 10 swatch + pemilih warna kustom', (await pg.locator('.co-pop button.cs-sw').count()) === 10 && (await pg.locator('input[aria-label="Warna kustom"]').count()) === 1);
await pg.keyboard.press('Escape'); ok('Warna: Esc menutup panel', (await pg.locator('.co-pop').count()) === 0);
await pickColor(pg, '#e03131'); await drag(pg, [[0.2, 0.2], [0.6, 0.2]]);
ok('warna: swatch merah dipakai pensil', near(await px(pg, 0.4, 0.2), [...hex('#e03131'), 255], 14));
ok('warna: panel menutup setelah memilih, titik warna di tombol berubah', (await pg.locator('.co-pop').count()) === 0 && (await pg.locator('.co-dot').evaluate((e) => getComputedStyle(e).backgroundColor)) === 'rgb(224, 49, 49)');
await pg.click('button[aria-haspopup]'); await pg.locator('input[aria-label="Warna kustom"]').fill('#00ff00'); await pg.keyboard.press('Escape');
await drag(pg, [[0.2, 0.4], [0.6, 0.4]]); ok('warna: kustom hijau (#00ff00)', near(await px(pg, 0.4, 0.4), [0, 255, 0, 255], 14));
await pg.click('button[aria-label="Pensil"]');
ok('coretan lama tidak berubah warna saat warna diganti', near(await px(pg, 0.4, 0.2), [...hex('#e03131'), 255], 14));

// ===== 4. penghapus =====
await pg.click('button[aria-label="Bersihkan"]'); await pickColor(pg, '#1971c2'); await pg.locator('input[aria-label="Ukuran"]').fill('10');
await drag(pg, [[0.2, 0.5], [0.8, 0.5]]);
await pg.click('button[aria-label="Hapus"]'); ok('Hapus terpilih', (await pg.locator('button[aria-label="Hapus"]').getAttribute('aria-pressed')) === 'true');
await drag(pg, [[0.5, 0.45], [0.5, 0.55]]);
const mid = await px(pg, 0.5, 0.5), left = await px(pg, 0.3, 0.5);
ok('penghapus: piksel di bawahnya kembali TRANSPARAN (bukan putih/warna)', mid[3] === 0, JSON.stringify(mid));
ok('penghapus: bagian yang tidak dihapus tetap utuh berwarna biru', near(left, [...hex('#1971c2'), 255], 14), JSON.stringify(left));
await pickColor(pg, '#e03131'); ok('memilih warna saat Hapus aktif otomatis kembali ke Pensil', (await pg.locator('button[aria-label="Pensil"]').getAttribute('aria-pressed')) === 'true');
await pg.click('button[aria-label="Hapus"]'); await drag(pg, [[0.2, 0.5], [0.8, 0.5]]);
ok('penghapus lebar (3x ukuran) menghapus coretan di bawahnya seluruhnya', (await ink(pg)).n < 40, JSON.stringify(await ink(pg)));
await pg.click('button[aria-label="Pensil"]');

// ===== 5. huruf (teks Comic Sans) =====
await pg.click('button[aria-label="Bersihkan"]'); await pickColor(pg, '#6741d9'); await pg.locator('input[aria-label="Ukuran"]').fill('8');
await pg.evaluate(() => { window.__ft = []; const o = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, x, y, w) { window.__ft.push([t, this.font, this.fillStyle, x, y]); return o.call(this, t, x, y, w); }; });
await pg.click('button[aria-label="Huruf"]');
const [tx, ty] = await at(pg, 0.2, 0.3); await pg.mouse.click(tx, ty);
const area = pg.locator('textarea[aria-label^="Ketik teks"]'); await area.waitFor();
ok('huruf: kotak teks muncul, berfont Comic Sans, berwarna sesuai pilihan', /Comic Sans/.test(await area.evaluate((e) => getComputedStyle(e).fontFamily)) && (await area.evaluate((e) => getComputedStyle(e).color)) === 'rgb(103, 65, 217)');
await pg.keyboard.type('Halo Dunia'); await pg.keyboard.press('Enter');
ok('huruf: Enter menyelesaikan (kotak teks hilang)', (await area.count()) === 0);
const ft = await pg.evaluate(() => window.__ft);
ok('huruf: kanvas menulis teks dengan font Comic Sans MS di ukuran 29px (16+8*1.6)', ft.length === 1 && ft[0][0] === 'Halo Dunia' && /^29px ["']Comic Sans MS["'], ["']Comic Sans["']/.test(ft[0][1]) && /cursive$/.test(ft[0][1]) && ft[0][2] === '#6741d9', JSON.stringify(ft));
const tb = await ink(pg);
ok('huruf: teks muncul di posisi klik (kiri-atas = titik klik)', tb.n > 150 && Math.abs(tb.x0 / tb.w - 0.2) < 0.03 && Math.abs(tb.y0 / tb.h - 0.3) < 0.04, JSON.stringify(tb));
ok('huruf: piksel teks berwarna ungu', await pg.evaluate(() => { const c = document.querySelector('canvas.co-canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255 && Math.abs(d[i] - 103) < 10 && Math.abs(d[i + 1] - 65) < 10 && Math.abs(d[i + 2] - 217) < 10) return true; return false; }));
// multi-baris
const [mx, my] = await at(pg, 0.2, 0.6); await pg.mouse.click(mx, my); await pg.keyboard.type('A'); await pg.keyboard.press('Shift+Enter'); await pg.keyboard.type('B'); await pg.keyboard.press('Enter');
const ml = await pg.evaluate(() => window.__ft.slice(1).map((f) => [f[0], f[4]]));
ok('huruf: Shift+Enter = baris baru (dua fillText, jarak 1,25 x ukuran)', ml.length === 2 && ml[0][0] === 'A' && ml[1][0] === 'B' && Math.abs((ml[1][1] - ml[0][1]) - 29 * 1.25) < 0.6, JSON.stringify(ml));
// Esc membatalkan; kosong tidak menambah; klik di luar menyelesaikan
const before = (await ink(pg)).n; const [ex, ey] = await at(pg, 0.6, 0.2);
await pg.mouse.click(ex, ey); await pg.keyboard.type('batal'); await pg.keyboard.press('Escape');
ok('huruf: Esc membatalkan (tidak ada piksel baru)', (await ink(pg)).n === before && (await area.count()) === 0);
await pg.mouse.click(ex, ey); await pg.keyboard.type('   '); await pg.keyboard.press('Enter'); ok('huruf: teks hanya spasi diabaikan', (await ink(pg)).n === before);
await pg.mouse.click(ex, ey); await pg.keyboard.type('klik luar'); await pg.click('button[aria-label="Pensil"]');
ok('huruf: pindah alat saat mengetik = teks tetap tersimpan (blur)', (await ink(pg)).n > before + 100 && (await pg.evaluate(() => window.__ft.some((f) => f[0] === 'klik luar'))));
await pg.click('button[aria-label="Huruf"]'); const [bx, by] = await at(pg, 0.7, 0.8); await pg.mouse.click(bx, by); await pg.keyboard.type('dua'); const [cx2, cy2] = await at(pg, 0.3, 0.85); await pg.mouse.click(cx2, cy2); await pg.keyboard.type('tiga'); await pg.keyboard.press('Enter');
ok('huruf: klik di tempat lain menyelesaikan teks sebelumnya lalu membuka yang baru', await pg.evaluate(() => ['dua', 'tiga'].every((t) => window.__ft.some((f) => f[0] === t))));
await pg.click('button[aria-label="Pensil"]');

// ===== 6. urungkan dan bersihkan =====
await pg.click('button[aria-label="Bersihkan"]'); await pickColor(pg, '#e03131');
await drag(pg, [[0.2, 0.3], [0.8, 0.3]]); await drag(pg, [[0.2, 0.6], [0.8, 0.6]]);
await pg.mouse.move(10, 10); await pg.keyboard.press('Control+z'); await pg.waitForTimeout(80);
ok('Ctrl+Z membatalkan coretan terakhir saja', (await px(pg, 0.5, 0.6))[3] === 0 && (await px(pg, 0.5, 0.3))[3] > 200);
await pg.click('button[aria-label="Urungkan"]'); await pg.waitForTimeout(80);
ok('tombol Urungkan membatalkan coretan pertama (kanvas kosong)', (await ink(pg)).n === 0);
ok('riwayat Urungkan melintasi Bersihkan (masih aktif karena Bersihkan sebelumnya bisa diurungkan)', await pg.locator('button[aria-label="Urungkan"]').isEnabled());
await drag(pg, [[0.2, 0.3], [0.8, 0.3]]); await pg.click('button[aria-label="Bersihkan"]');
ok('Bersihkan mengosongkan kanvas + pesan, bisa diurungkan', (await ink(pg)).n === 0 && /Urungkan/.test(await pg.locator('.status.ok').innerText()));
await pg.click('button[aria-label="Urungkan"]'); ok('Urungkan setelah Bersihkan mengembalikan gambar', (await px(pg, 0.5, 0.3))[3] > 200);
ok('Ctrl+Z di dalam kotak teks tidak menghapus kanvas (diserahkan ke pengetikan)', await (async () => { await pg.click('button[aria-label="Huruf"]'); const [x, y] = await at(pg, 0.5, 0.8); await pg.mouse.click(x, y); await pg.keyboard.type('abc'); await pg.keyboard.press('Control+z'); const still = (await px(pg, 0.5, 0.3))[3] > 200; await pg.keyboard.press('Escape'); await pg.click('button[aria-label="Pensil"]'); return still; })());

// ===== 7. posisi benar saat kanvas ditampilkan lebih kecil =====
await pg.click('button[aria-label="Bersihkan"]'); await pg.setViewportSize({ width: 560, height: 900 }); await pg.waitForTimeout(200);
await drag(pg, [[0.5, 0.2], [0.5, 0.8]]); const sm = await ink(pg);
ok('kanvas kecil (560px): koordinat tetap tepat (garis di tengah, panjang 60%)', Math.abs((sm.x0 + sm.x1) / 2 / sm.w - 0.5) < 0.01 && Math.abs((sm.y1 - sm.y0) / sm.h - 0.6) < 0.03, JSON.stringify(sm));
await pg.setViewportSize({ width: 1200, height: 900 });

// ===== 7b. ukuran jendela: coretan 1:1, tidak melar, tidak hilang saat jendela mengecil, ikut diekspor =====
await pg.click('button[aria-label="Bersihkan"]'); await pickColor(pg, '#1971c2'); await pg.locator('input[aria-label="Ukuran"]').fill('6');
const cb0 = await box(pg); await pg.mouse.move(cb0.x + 900, cb0.y + 150); await pg.mouse.down(); await pg.mouse.move(cb0.x + 1000, cb0.y + 150, { steps: 6 }); await pg.mouse.up();
ok('piksel layar 1:1: garis di x=900..1000 px dari tepi kiri kanvas (tidak diskalakan)', (await pxAt(pg, 950, 150))[3] > 200 && (await pxAt(pg, 850, 150))[3] === 0 && (await pxAt(pg, 1050, 150))[3] === 0);
await pg.setViewportSize({ width: 760, height: 900 }); await pg.waitForTimeout(300);
const gs = await geo();
ok('jendela dipersempit: kanvas ikut menyempit (≤ 760, bukan 1200) dan bitmap disesuaikan (tetap 1:1)', gs.w <= 760 && gs.w < 1100 && Math.abs(gs.bw - gs.w) <= 1, JSON.stringify(gs));
ok('coretan yang jatuh di luar area terlihat tidak tampak dan tidak melar ke dalam', (await pxAt(pg, 950, 150))[3] === 0 && (await ink(pg)).n === 0);
const [dl2] = await Promise.all([pg.waitForEvent('download'), pg.click('button[aria-label="Unduh PNG"]')]); const p2 = _jn(tmp, 'luar.png'); await dl2.saveAs(p2); const b2 = readFileSync(p2); const cs2 = await box(pg);
ok('PNG tetap mencakup coretan yang di luar layar (lebar ≈ (1003+24) x 2), tinggi = kanvas x 2', b2.readUInt32BE(16) >= 2040 && b2.readUInt32BE(16) <= 2070 && Math.abs(b2.readUInt32BE(20) - cs2.height * 2) <= 3, `${b2.readUInt32BE(16)}x${b2.readUInt32BE(20)} (kanvas ${cs2.width}x${cs2.height})`);
const pix2 = await pg.evaluate(async (b64) => { const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const bm = await createImageBitmap(new Blob([bytes], { type: 'image/png' })); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const g = c.getContext('2d'); g.drawImage(bm, 0, 0); return { line: [...g.getImageData(950 * 2, 150 * 2, 1, 1).data], bg: [...g.getImageData(100, 100, 1, 1).data] }; }, b2.toString('base64'));
ok('PNG: garis biru tepat di (950,150) x2 pada latar putih', near(pix2.line, [...hex('#1971c2'), 255], 14) && near(pix2.bg, [255, 255, 255, 255], 2), JSON.stringify(pix2));
await pg.setViewportSize({ width: 1200, height: 900 }); await pg.waitForTimeout(300);
ok('jendela diperbesar lagi: garis muncul kembali persis di tempat semula (data tidak hilang)', (await pxAt(pg, 950, 150))[3] > 200 && near(await pxAt(pg, 950, 150), [...hex('#1971c2'), 255], 14));
await pg.setViewportSize({ width: 1200, height: 640 }); await pg.waitForTimeout(300);
const gh = await geo(); ok('tinggi jendela dikecilkan: kanvas ikut (bawah ≈ tinggi - 16) tanpa gulir halaman', Math.abs(gh.ih - 16 - gh.bottom) < 3 && gh.sh <= gh.ch + 1, JSON.stringify(gh));
await pg.setViewportSize({ width: 1200, height: 900 }); await pg.waitForTimeout(300);
// pesan status tidak menggeser kanvas (toast di atas kanvas)
{
  const before = await geo(); await pg.click('button[aria-label="Bersihkan"]'); await pg.waitForSelector('.co-toast .status'); const after = await geo();
  ok('pesan status muncul sebagai toast di atas kanvas tanpa mengubah ukuran/posisi kanvas', Math.abs(before.h - after.h) < 1 && Math.abs(before.top - after.top) < 1 && await pg.locator('.co-wrap .co-toast .status').count() === 1);
}

// ===== 8. simpan otomatis + muat ulang =====
await pickColor(pg, '#2f9e44'); await drag(pg, [[0.2, 0.4], [0.7, 0.4]]);
await pg.click('button[aria-label="Huruf"]'); const [sx, sy] = await at(pg, 0.3, 0.6); await pg.mouse.click(sx, sy); await pg.keyboard.type('simpan 😀'); await pg.keyboard.press('Enter');
for (let i = 0; i < 50; i++) { const r = await dump(pg); if (r && r.ops.length === 2) break; await pg.waitForTimeout(150); }
const row = await dump(pg);
ok('simpan: baris di IndexedDB (documents/coret-main) berisi 1 coretan + 1 teks', row && row.tool === 'coret' && row.ops.length === 2 && row.ops[0].k === 's' && row.ops[0].c === '#2f9e44' && row.ops[1].t === 'simpan 😀' && row.ops[1].s === 26, JSON.stringify(row)?.slice(0, 200));
const inkBefore = await ink(pg); await pg.reload(); await pg.waitForSelector('canvas.co-canvas'); await pg.waitForTimeout(600);
const inkAfter = await ink(pg);
ok('muat ulang: gambar kembali persis (jumlah piksel sama) dan Urungkan kosong', Math.abs(inkAfter.n - inkBefore.n) < inkBefore.n * 0.02 && await pg.locator('button[aria-label="Urungkan"]').isDisabled(), `${inkBefore.n} vs ${inkAfter.n}`);
// muat ulang 0,5 dtk setelah coretan terakhir (jeda simpan 300 ms): tidak boleh hilang
{
  await pickColor(pg, '#d6336c'); await drag(pg, [[0.2, 0.8], [0.6, 0.8]]); await pg.waitForTimeout(500); await pg.reload(); await pg.waitForSelector('canvas.co-canvas'); await pg.waitForTimeout(700);
  ok('muat ulang 0,5 dtk setelah menggambar: coretan terakhir tetap ada (jeda simpan 300 ms)', near(await px(pg, 0.4, 0.8), [...hex('#d6336c'), 255], 14), JSON.stringify(await px(pg, 0.4, 0.8)));
}
await pg.click('button[aria-label="Bersihkan"]'); await pg.waitForTimeout(1300);
ok('Bersihkan -> baris dihapus dari penyimpanan', (await dump(pg)) === null);

// ===== 9. ekspor PNG =====
await pickColor(pg, '#e03131'); await pg.locator('input[aria-label="Ukuran"]').fill('12'); await drag(pg, [[0.2, 0.5], [0.8, 0.5]]);
await pg.click('button[aria-label="Hapus"]'); await drag(pg, [[0.5, 0.45], [0.5, 0.55]]); await pg.click('button[aria-label="Pensil"]');
const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('button[aria-label="Unduh PNG"]')]);
const png = _jn(tmp, 'coret.png'); await dl.saveAs(png); const buf = readFileSync(png);
const cb = await box(pg);
ok('PNG: nama berkas coret-YYYYMMDDHHMM.png, tanda PNG, ukuran = kanvas x 2', /^coret-\d{12}\.png$/.test(dl.suggestedFilename()) && buf.subarray(0, 4).join() === '137,80,78,71' && Math.abs(buf.readUInt32BE(16) - cb.width * 2) <= 3 && Math.abs(buf.readUInt32BE(20) - cb.height * 2) <= 3, `${dl.suggestedFilename()} ${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)} vs ${cb.width * 2}x${cb.height * 2}`);
const pix = await pg.evaluate(async (b64) => { const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); const bm = await createImageBitmap(new Blob([bytes], { type: 'image/png' })); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const g = c.getContext('2d'); g.drawImage(bm, 0, 0); const at = (fx, fy) => [...g.getImageData(Math.round(fx * (c.width - 1)), Math.round(fy * (c.height - 1)), 1, 1).data]; return { corner: at(0.01, 0.01), line: at(0.3, 0.5), erased: at(0.5, 0.5), empty: at(0.5, 0.9) }; }, buf.toString('base64'));
ok('PNG: latar PUTIH buram (bukan transparan), garis merah ada', near(pix.corner, [255, 255, 255, 255], 2) && near(pix.empty, [255, 255, 255, 255], 2) && near(pix.line, [...hex('#e03131'), 255], 14), JSON.stringify(pix));
ok('PNG: bagian yang dihapus putih (bukan lubang transparan/hitam)', near(pix.erased, [255, 255, 255, 255], 2), JSON.stringify(pix.erased));
await pg.click('button[aria-label="Bersihkan"]'); await pg.waitForTimeout(100); ok('PNG: tombol Unduh nonaktif saat kosong', await pg.locator('button[aria-label="Unduh PNG"]').isDisabled());
ok('tanpa error konsol (sesi utama)', pg.errs.length === 0, pg.errs.join('|')); await ctx.close();

// ===== 10. sentuhan =====
{
  const c = await newCtx({ hasTouch: true }); const p = await open(c); const cdp = await c.newCDPSession(p); const b = await box(p);
  const tp = (type, fx, fy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: b.x + b.width * fx, y: b.y + b.height * fy }] });
  await tp('touchStart', 0.3, 0.5); for (let i = 1; i <= 8; i++) await tp('touchMove', 0.3 + i * 0.05, 0.5); await tp('touchEnd');
  ok('sentuhan: jari menggambar garis di kanvas', (await px(p, 0.5, 0.5))[3] > 200 && (await px(p, 0.4, 0.5))[3] > 200, JSON.stringify(await px(p, 0.5, 0.5)));
  ok('sentuhan: halaman tidak tergulir saat menggambar', await p.evaluate(() => window.scrollY === 0)); await c.close();
}

// ===== 11. kuota =====
{
  const c = await newCtx(); await stub(c, 0.97e9); const p = await open(c); await drag(p, [[0.2, 0.5], [0.8, 0.5]]); await p.waitForSelector('.status.err', { timeout: 5000 });
  ok('kuota 97%: tidak menyimpan, pesan jelas, gambar tetap bisa dipakai/diunduh', /hampir penuh/.test(await p.locator('.status.err').innerText()) && (await dump(p)) === null && (await px(p, 0.5, 0.5))[3] > 200 && await p.locator('button[aria-label="Unduh PNG"]').isEnabled()); await c.close();
  const c2 = await newCtx(); await stub(c2, 0.1e9); const p2 = await open(c2); await drag(p2, [[0.2, 0.5], [0.8, 0.5]]); await p2.waitForSelector('[data-testid=co-saved]:has-text("Tersimpan otomatis")', { timeout: 5000 });
  ok('kuota 10%: tersimpan normal', (await dump(p2))?.ops.length === 1 && p2.errs.length === 0, p2.errs.join('|')); await c2.close();
}

// ===== 12. data tersimpan yang rusak/berbahaya =====
{
  const c = await newCtx(); const p0 = await c.newPage(); await p0.goto(`${base}/page.html?t=coret`); await p0.waitForSelector('canvas.co-canvas'); await p0.waitForTimeout(400);
  await p0.evaluate(async () => { const db = await new Promise((r) => { const q = indexedDB.open('tulxit'); q.onsuccess = () => r(q.result); }); await new Promise((r) => { const t = db.transaction('documents', 'readwrite'); t.objectStore('documents').put({ id: 'coret-main', tool: 'coret', ops: [{ k: 's', e: false, c: 'red;}</style><script>window.__pwn=1</script>', w: 99999, p: [100, 100, 900, 100] }, { k: 't', c: '#000000', s: 20, x: 100, y: 300, t: '<img src=x onerror=window.__pwn=2>' }, 'lelucon', null, { k: 's', w: 4, p: [Infinity, NaN] }, { k: 's', c: '#00ff00', w: 6, p: [100, 600, 900, 600] }] }); t.oncomplete = r; }); db.close(); });
  await p0.close(); const p = await open(c);
  const b = await ink(p);
  ok('data jahat: dimuat tanpa crash, hanya yang valid yang digambar (3 elemen)', b.n > 500 && p.errs.length === 0, p.errs.join('|') + JSON.stringify(b));
  ok('data jahat: warna tidak valid -> bawaan; lebar dijepit 120; HTML tidak dieksekusi', near(await pxAt(p, 500, 100), [...hex('#1d2330'), 255], 14) && (await p.evaluate(() => window.__pwn)) === undefined && Math.abs((await run(p, 500, 0, 200)) - 120) <= 2, `${JSON.stringify(await pxAt(p, 500, 100))} lebar=${await run(p, 500, 0, 200)}`);
  ok('data jahat: coretan hijau yang valid tetap tergambar', near(await pxAt(p, 500, 600), [0, 255, 0, 255], 14)); await c.close();
}

// ===== 13. batas jumlah coretan =====
{
  const c = await newCtx(); const p0 = await c.newPage(); await p0.goto(`${base}/page.html?t=coret`); await p0.waitForSelector('canvas.co-canvas'); await p0.waitForTimeout(400);
  await p0.evaluate(async () => { const ops = Array.from({ length: 5000 }, (_, i) => ({ k: 's', e: false, c: '#1d2330', w: 2, p: [10 + (i % 100) * 10, 10 + Math.floor(i / 100) * 10] })); const db = await new Promise((r) => { const q = indexedDB.open('tulxit'); q.onsuccess = () => r(q.result); }); await new Promise((r) => { const t = db.transaction('documents', 'readwrite'); t.objectStore('documents').put({ id: 'coret-main', tool: 'coret', ops }); t.oncomplete = r; }); db.close(); });
  await p0.close(); const p = await open(c); await drag(p, [[0.1, 0.9], [0.9, 0.9]]); await p.waitForSelector('.status.err');
  ok('batas 5000 coretan: coretan ke-5001 ditolak dengan pesan, tidak tersimpan', /Terlalu banyak coretan/.test(await p.locator('.status.err').innerText()) && (await px(p, 0.5, 0.9))[3] === 0); await c.close();
}
await browser.close(); srv.close();
console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus');
process.exit(fail ? 1 : 0);
