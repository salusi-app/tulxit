import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname as _dn, join as _jn } from 'node:path';
const HERE = _dn(fileURLToPath(import.meta.url)), BUILD = _jn(HERE, '.build'), ROOT = _jn(HERE, '..', '..');
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
let fail = 0;
const ok = (n, c, info = '') => { if (!c) fail++; console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(info).slice(0, 500)); };
const PUB = _jn(ROOT, 'public');
const slugs = [...readFileSync(_jn(ROOT, 'tools', 'registry.ts'), 'utf8').matchAll(/slug: '([a-z-]+)'.*?ready: (true|false)/g)].filter((m) => m[2] === 'true').map((m) => m[1]);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let swVersion = 'v1', hits = {}; const posted = [];
const shell = (title, extra = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg"><meta name="theme-color" content="#3069e0"></head><body><div id="root"></div><h1>${title}</h1>${extra}<script src="/assets/pwa.js"></script></body></html>`;
const srv = http.createServer((q, r) => {
  const path = q.url.split('?')[0]; hits[path] = (hits[path] ?? 0) + 1;
  if (q.method === 'POST') { posted.push(path); r.writeHead(200); return r.end('posted'); }
  if (path === '/assets/pwa.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(readFileSync(_jn(BUILD, 'pwa.js'))); }
  if (path === '/sw.js') { r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-cache' }); return r.end(readFileSync(join(PUB, 'sw.js'), 'utf8').replace("const VERSION = 'v1'", `const VERSION = '${swVersion}'`)); }
  if (path === '/' ) { r.writeHead(200, { 'content-type': TYPES['.html'] }); return r.end(shell('Beranda')); }
  const m = /^\/([a-z-]+)\/$/.exec(path);
  if (m && slugs.includes(m[1])) { r.writeHead(200, { 'content-type': TYPES['.html'] }); return r.end(shell(`Tool ${m[1]}`, `<script src="/_next/static/chunks/${m[1]}-abc123.js"></script>`)); }
  const c = /^\/_next\/static\/chunks\/([a-z-]+)-abc123\.js$/.exec(path);
  if (c) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(`window.__loaded='${c[1]}';`); }
  if (path === '/big.bin') { const buf = Buffer.alloc(100, 1); if (q.headers.range) { r.writeHead(206, { 'content-range': 'bytes 0-9/100', 'content-type': 'application/octet-stream' }); return r.end(buf.subarray(0, 10)); } r.writeHead(200); return r.end(buf); }
  const f = join(PUB, path.replace(/^\//, ''));
  if (path !== '/sw.js' && existsSync(f) && !f.endsWith('/')) { r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); return r.end(readFileSync(f)); }
  r.writeHead(404, { 'content-type': 'text/html' }); r.end('<h1>404</h1>');
});
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const other = http.createServer((q, r) => { hits['other:' + q.url] = 1; r.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'text/plain' }); r.end('pihak-ketiga'); });
await new Promise((res) => other.listen(0, '127.0.0.1', res));
const base = `http://127.0.0.1:${srv.address().port}`, otherUrl = `http://localhost:${other.address().port}/pixel`;

const until = async (pg, fn, arg, ms = 15000) => { const t = Date.now(); for (;;) { const v = await pg.evaluate(fn, arg).catch(() => false); if (v) return v; if (Date.now() - t > ms) throw new Error('until: waktu habis ' + fn.toString().slice(0, 80)); await new Promise((r) => setTimeout(r, 200)); } };
const browser = await chromium.launch();
const ctx = await browser.newContext();
const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(base + '/');
// ---- manifest & kelayakan install (CDP)
const cdp = await ctx.newCDPSession(pg);
const man = await cdp.send('Page.getAppManifest');
ok('manifest terbaca tanpa error', man.errors.length === 0 && JSON.parse(man.data).name === 'Tulxit', JSON.stringify(man.errors));
const mj = JSON.parse(man.data);
ok('manifest: ikon 192, 512, maskable; standalone; lang en', mj.icons.length === 3 && mj.icons.some((i) => i.purpose === 'maskable') && mj.display === 'standalone' && mj.lang === 'en');
// tunggu SW aktif + precache
await until(pg, async () => !!(await navigator.serviceWorker.getRegistration())?.active);
const NEED = 5 + slugs.length + 1; await until(pg, async (n) => { const c = await caches.open('tulxit-shell-v1'); return (await c.keys()).length >= n; }, NEED);
await until(pg, async (n) => { const c = await caches.open('tulxit-runtime-v1'); return (await c.keys()).length >= n; }, slugs.length);
const inst = await cdp.send('Page.getInstallabilityErrors').catch(() => ({ installabilityErrors: [] }));
ok('kelayakan install (CDP Page.getInstallabilityErrors)', inst.installabilityErrors.length === 0, JSON.stringify(inst.installabilityErrors));
const keys = await pg.evaluate(async () => { const c = await caches.open('tulxit-shell-v1'); return (await c.keys()).map((r) => new URL(r.url).pathname); });
ok('precache: dasar + semua tool siap', ['/offline.html', '/manifest.webmanifest', '/icon-192.png', '/'].every((k) => keys.includes(k)) && slugs.every((s) => keys.includes(`/${s}/`)), JSON.stringify(keys));
const rtKeys = await pg.evaluate(async () => { const c = await caches.open('tulxit-runtime-v1'); return (await c.keys()).map((r) => new URL(r.url).pathname); });
ok('precache: chunk JS berhash ikut disimpan', slugs.every((s) => rtKeys.includes(`/_next/static/chunks/${s}-abc123.js`)), JSON.stringify(rtKeys).slice(0, 300));

// ---- aman: lintas-origin, non-GET, Range, 404 tidak di-cache
await pg.evaluate(async (o) => { await fetch(o); await fetch('/echo', { method: 'POST', body: 'x' }); await fetch('/big.bin', { headers: { Range: 'bytes=0-9' } }); await fetch('/tidak-ada.js').catch(() => {}); }, otherUrl);
const all = await pg.evaluate(async () => { const out = []; for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(r.url); return out; });
ok('lintas-origin tidak disentuh service worker (tidak di-cache)', !all.some((u) => u.includes('localhost')) && hits['other:/pixel'] === 1);
ok('POST tidak di-cache tetapi sampai ke server', !all.some((u) => u.endsWith('/echo')) && posted.includes('/echo'));
const rg = await pg.evaluate(async () => { const r = await fetch('/big.bin', { headers: { Range: 'bytes=0-9' } }); return [r.status, (await r.arrayBuffer()).byteLength]; });
ok('Range diteruskan apa adanya (206) dan tidak di-cache', rg[0] === 206 && rg[1] === 10 && !all.some((u) => u.endsWith('/big.bin')), JSON.stringify(rg));
ok('respons 404 tidak di-cache', !all.some((u) => u.endsWith('/tidak-ada.js')));

// ---- offline sungguhan
await ctx.setOffline(true);
const off = await ctx.newPage(); await off.goto(base + `/${slugs[0]}/`);
ok(`offline: halaman tool ter-precache terbuka + chunk berhash dieksekusi (${slugs[0]})`, (await off.locator('h1').innerText()) === `Tool ${slugs[0]}` && (await off.evaluate(() => window.__loaded)) === slugs[0]);
const off2 = await ctx.newPage(); await off2.goto(base + '/halaman-tidak-pernah-dibuka/');
ok('offline: halaman tak dikenal -> offline.html berbahasa Indonesia', (await off2.innerText('h1')) === 'Anda sedang offline' && (await off2.innerText('body')).includes('Coba lagi'));
const off3 = await ctx.newPage(); await off3.goto(base + '/');
ok('offline: beranda tersedia', (await off3.locator('h1').innerText()) === 'Beranda');
await ctx.setOffline(false);
await off.close(); await off2.close(); await off3.close();

// ---- update versi: SW baru menunggu (tanpa skipWaiting) sampai diminta
swVersion = 'v2';
const st = await pg.evaluate(async () => { await caches.open('palugada-shell-v1'); await caches.open('palugada-runtime-v1'); /* sisa cache sebelum rebranding */ const r = await navigator.serviceWorker.getRegistration(); await r.update(); await new Promise((res) => setTimeout(res, 1500)); return { waiting: !!r.waiting, active: !!r.active, caches: await caches.keys() }; });
ok('update: SW v2 menunggu, v1 tetap aktif, cache v1 belum dihapus', st.waiting && st.active && st.caches.includes('tulxit-shell-v1') && st.caches.includes('tulxit-shell-v2'), JSON.stringify(st));
const after = await pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); r.waiting.postMessage({ type: 'SKIP_WAITING' }); await new Promise((res) => setTimeout(res, 1500)); return { caches: (await caches.keys()).sort(), waiting: !!r.waiting }; });
ok('update: setelah SKIP_WAITING, cache lama (termasuk sisa "palugada-") dibersihkan', !after.caches.includes('tulxit-shell-v1') && !after.caches.some((k) => k.startsWith('palugada-')) && after.caches.includes('tulxit-shell-v2') && !after.waiting, JSON.stringify(after));

// ---- keamanan precache: URL lintas-origin ditolak
const cross = await pg.evaluate(async (o) => { const r = await navigator.serviceWorker.getRegistration(); r.active.postMessage({ type: 'PRECACHE', urls: [o, '/', 'javascript:alert(1)'] }); await new Promise((res) => setTimeout(res, 1200)); const out = []; for (const k of await caches.keys()) for (const x of await (await caches.open(k)).keys()) out.push(x.url); return out.some((u) => u.includes('localhost')); }, otherUrl);
ok('PRECACHE menolak URL lintas-origin & skema aneh', cross === false);

// ---- mode hemat data: tidak precache
const ctx2 = await browser.newContext(); const p2 = await ctx2.newPage(); swVersion = 'v1';
await p2.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
await p2.goto(base + '/'); await until(p2, async () => !!(await navigator.serviceWorker.getRegistration())?.active); await p2.waitForTimeout(2500);
const k2 = await p2.evaluate(async () => (await (await caches.open('tulxit-shell-v1')).keys()).map((r) => new URL(r.url).pathname));
ok('saveData aktif: hanya berkas dasar, halaman tool tidak di-precache', k2.length === 5 && !k2.includes(`/${slugs[0]}/`), JSON.stringify(k2));
ok('tanpa error halaman', errs.length === 0, errs.join('|'));

// ---- koneksi 2G: tidak precache (hemat data pada jaringan sangat lambat)
const ctx4 = await browser.newContext(); const p4 = await ctx4.newPage(); swVersion = 'v1';
await p4.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { effectiveType: '2g' } }));
await p4.goto(base + '/'); await until(p4, async () => !!(await navigator.serviceWorker.getRegistration())?.active); await p4.waitForTimeout(2500);
const k4 = await p4.evaluate(async () => (await (await caches.open('tulxit-shell-v1')).keys()).map((r) => new URL(r.url).pathname));
ok('koneksi 2g: hanya berkas dasar, halaman tool tidak di-precache', k4.length === 5 && !k4.includes(`/${slugs[0]}/`), JSON.stringify(k4));
await ctx4.close();

// ---- precache memberi jalan untuk klik pengguna: menunggu jaringan tenang (QUIET_MS = 2500)
{
  const c = await browser.newContext(); const p = await c.newPage(); swVersion = 'v1';
  await p.goto(base + '/'); await until(p, async () => !!(await navigator.serviceWorker.getRegistration())?.active);
  const NEEDQ = 5 + slugs.length + 1; await until(p, async (n) => (await (await caches.open('tulxit-shell-v1')).keys()).length >= n, NEEDQ, 25000);
  const toolHits = () => slugs.reduce((n, s) => n + (hits[`/${s}/`] ?? 0), 0);
  const reset = async () => { await p.evaluate(async () => { await caches.delete('tulxit-shell-v1'); await caches.delete('tulxit-runtime-v1'); }); for (const k of Object.keys(hits)) delete hits[k]; };
  const post = () => p.evaluate(async (sl) => { const r = await navigator.serviceWorker.getRegistration(); r.active.postMessage({ type: 'PRECACHE', urls: ['/', ...sl.map((s) => `/${s}/`)] }); }, slugs);
  // (a) halaman sedang aktif meminta berkas: precache menahan diri
  await reset(); await p.waitForTimeout(3000); // pastikan tenang dulu, lalu mulai aktivitas
  await p.evaluate(() => { window.__busy = true; (async () => { let i = 0; while (window.__busy) { await fetch('/offline.html?busy=' + i++).catch(() => {}); await new Promise((r) => setTimeout(r, 400)); } })(); });
  await p.waitForTimeout(600); await post(); await p.waitForTimeout(4000);
  ok('precache menahan diri selama halaman aktif (0 halaman tool diminta dalam 4 dtk)', toolHits() === 0, `toolHits=${toolHits()}`);
  // (b) aktivitas berhenti: precache lanjut setelah jaringan tenang
  await p.evaluate(() => { window.__busy = false; }); const tStop = Date.now();
  await until(p, async () => true, null, 1000); await new Promise((r) => { const iv = setInterval(() => { if (toolHits() > 0) { clearInterval(iv); r(); } }, 100); setTimeout(() => { clearInterval(iv); r(); }, 12000); });
  const waited = Date.now() - tStop;
  ok('setelah tenang precache berjalan (halaman tool mulai diminta)', toolHits() > 0, `waited=${waited}`);
  ok('jeda tunggu masuk akal (≥ 1,5 dtk setelah aktivitas terakhir, < 8 dtk)', waited >= 1500 && waited < 8000, `waited=${waited}`);
  await until(p, async (n) => (await (await caches.open('tulxit-shell-v1')).keys()).length >= n, 1 + slugs.length, 25000);
  ok('precache tuntas setelah tenang: semua halaman tool tersimpan', true);
  // (c) jaringan sudah tenang sejak awal: langsung jalan tanpa jeda
  await reset(); await p.waitForTimeout(3200); const t0 = Date.now(); await post();
  await new Promise((r) => { const iv = setInterval(() => { if (toolHits() > 0) { clearInterval(iv); r(); } }, 50); setTimeout(() => { clearInterval(iv); r(); }, 6000); });
  const idleDelay = Date.now() - t0;
  ok('jaringan tenang: precache segera jalan (< 1,5 dtk)', toolHits() > 0 && idleDelay < 1500, `idleDelay=${idleDelay}`);
  await c.close();
}

await browser.close(); srv.close(); other.close();
console.log(fail ? `\n${fail} GAGAL` : '\nSemua PWA lulus');
process.exit(fail ? 1 : 0);
