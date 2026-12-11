'use client';
import { useEffect } from 'react';
import { tools } from '@/tools/registry';

/** Mendaftarkan service worker (hanya di produksi) lalu menyimpan halaman tool untuk pemakaian offline. */
export default function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    let cancelled = false;
    const start = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        await navigator.serviceWorker.ready;
        const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
        if (cancelled || conn?.saveData || conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return; // hormati "Hemat data" dan koneksi sangat lambat
        const urls = ['/', ...tools.filter((t) => t.ready).map((t) => `/${t.slug}/`)];
        (reg.active ?? navigator.serviceWorker.controller)?.postMessage({ type: 'PRECACHE', urls });
      } catch { /* PWA hanya peningkatan; aplikasi tetap jalan tanpa SW */ }
    };
    const run = () => ('requestIdleCallback' in window ? (window as Window & { requestIdleCallback: (f: () => void) => void }).requestIdleCallback(start) : setTimeout(start, 2000));
    if (document.readyState === 'complete') run(); else window.addEventListener('load', run, { once: true });
    return () => { cancelled = true; };
  }, []);
  return null;
}
