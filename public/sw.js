/* Service worker Tulxit: agar tool yang pernah dibuka tetap berjalan offline.
 * Hanya menangani GET same-origin; permintaan lintas-origin tidak disentuh (tidak ada pelacakan, tidak ada proxy).
 * Perbarui VERSION setiap kali strategi/daftar precache berubah. Pembaruan SW baru berlaku setelah semua tab ditutup
 * (tanpa skipWaiting), supaya halaman lama tidak kehilangan chunk-nya di tengah sesi. */
const VERSION = 'v1';
const SHELL = `tulxit-shell-${VERSION}`;
const RUNTIME = `tulxit-runtime-${VERSION}`;
const OFFLINE_URL = '/offline.html';
const PRECACHE_BASE = [OFFLINE_URL, '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icon.svg'];
const MAX_PRECACHE_URLS = 60;
const MAX_RUNTIME_ENTRIES = 200;
const NAV_TIMEOUT_MS = 3500;
const QUIET_MS = 2500;        // precache hanya berjalan bila halaman tidak sedang meminta apa pun selama ini
const MAX_QUIET_WAIT_MS = 120000;
let lastActivity = 0;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE_BASE)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('tulxit-') || k.startsWith('palugada-')) && k !== SHELL && k !== RUNTIME) await caches.delete(k);
    await self.clients.claim();
  })());
});

const sameOrigin = (u) => { try { return new URL(u, self.location.href).origin === self.location.origin; } catch { return false; } };
const cacheable = (res) => res && res.ok && res.type === 'basic' && res.status === 200;

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_RUNTIME_ENTRIES; i++) await cache.delete(keys[i]);
}
async function put(name, req, res) {
  if (!cacheable(res)) return;
  const c = await caches.open(name); await c.put(req, res.clone());
  if (name === RUNTIME) trim(c);
}
const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));

async function navigate(req) {
  try {
    const res = await Promise.race([fetch(req), timeout(NAV_TIMEOUT_MS)]);
    put(RUNTIME, req, res);
    return res;
  } catch {
    const hit = (await caches.match(req, { ignoreSearch: true })) || (await caches.match(new URL(req.url).pathname));
    return hit || (await caches.match(OFFLINE_URL)) || new Response('Offline', { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
}
async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req); put(RUNTIME, req, res); return res;
}
async function staleWhileRevalidate(req) {
  const hit = await caches.match(req);
  const net = fetch(req).then((res) => { put(RUNTIME, req, res); return res; }).catch(() => null);
  return hit || (await net) || new Response('', { status: 504 });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !sameOrigin(req.url) || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.pathname === '/sw.js') return;
  lastActivity = Date.now();
  if (req.mode === 'navigate') return e.respondWith(navigate(req));
  if (url.pathname.startsWith('/_next/static/')) return e.respondWith(cacheFirst(req)); // nama berhash = tak berubah
  e.respondWith(staleWhileRevalidate(req));
});

// Halaman mengirim daftar URL tool untuk disimpan di muka (setelah idle, tidak saat data hemat aktif).
// Fetch yang dibuat SW sendiri tidak melewati handler 'fetch', jadi lastActivity hanya mencerminkan permintaan HALAMAN
// (navigasi, chunk, prefetch). Dengan menunggu jaringan tenang, precache tidak bersaing dengan klik pengguna di menit pertama.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function quiet() { const t0 = Date.now(); while (Date.now() - lastActivity < QUIET_MS && Date.now() - t0 < MAX_QUIET_WAIT_MS) await sleep(300); }

async function precache(urls) {
  const cache = await caches.open(SHELL);
  const list = [...new Set(urls)].filter((u) => typeof u === 'string' && sameOrigin(u)).slice(0, MAX_PRECACHE_URLS);
  for (const u of list) {
    await quiet();
    try {
      const res = await fetch(u, { credentials: 'same-origin' });
      if (!cacheable(res)) continue;
      await cache.put(u, res.clone());
      if ((res.headers.get('content-type') || '').includes('text/html')) {
        // simpan juga berkas JS/CSS berhash yang dipakai halaman itu agar benar-benar jalan offline
        const html = await res.text();
        const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s\\<>)]+/g) || [])].slice(0, 80);
        const rt = await caches.open(RUNTIME);
        for (const a of assets) { if (await caches.match(a)) continue; await quiet(); try { const r = await fetch(a); if (cacheable(r)) await rt.put(a, r); } catch { /* lewati */ } }
      }
    } catch { /* lewati URL yang gagal */ }
  }
}
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'PRECACHE' && Array.isArray(e.data.urls)) e.waitUntil(precache(e.data.urls));
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
