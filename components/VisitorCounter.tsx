'use client';
import { useEffect, useRef, useState } from 'react';
import { User } from 'lucide-react';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { t } from '@/lib/i18n';
import { CACHE_KEY, VISITED_KEY, cells, enabled, endpoints, formatCount, parseCount } from '@/lib/visitors';

/** Satu digit gaya papan flip: separuh atas/bawah berputar saat angka berubah. */
function FlipDigit({ value }: { value: number }) {
  const [state, setState] = useState({ cur: value, prev: value, key: 0 });
  useEffect(() => {
    setState((s) => (s.cur === value ? s : { cur: value, prev: s.cur, key: s.key + 1 }));
  }, [value]);
  const flipping = state.cur !== state.prev;
  return (
    <span className="vc-digit" aria-hidden="true">
      <span className="vc-half vc-top"><span>{state.cur}</span></span>
      <span className="vc-half vc-bottom"><span>{flipping ? state.prev : state.cur}</span></span>
      {flipping && (
        <>
          <span key={`t${state.key}`} className="vc-half vc-top vc-flap-top"><span>{state.prev}</span></span>
          <span key={`b${state.key}`} className="vc-half vc-bottom vc-flap-bottom"><span>{state.cur}</span></span>
        </>
      )}
    </span>
  );
}

export default function VisitorCounter() {
  const { lang } = useApp();
  const hydrated = useHydrated();
  const label = t[hydrated ? lang : 'id'].visitors;
  const [target, setTarget] = useState<number | null>(null);
  const off = !enabled(process.env.NEXT_PUBLIC_VISITOR_COUNTER);
  const [reveal, setReveal] = useState(true);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current || !enabled(process.env.NEXT_PUBLIC_VISITOR_COUNTER)) return;
    ran.current = true;
    let cached: number | null = null;
    try { const c = Number(localStorage.getItem(CACHE_KEY)); if (Number.isFinite(c) && c > 0) cached = Math.floor(c); } catch { /* storage tidak tersedia */ }
    if (cached !== null) setTarget(cached);
    const host = location.hostname;
    const ep = endpoints(host, process.env.NEXT_PUBLIC_VISITOR_COUNTER_URL);
    let visited = false;
    try { visited = localStorage.getItem(VISITED_KEY) === '1'; } catch { /* abaikan */ }
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 6000);
    let flipTimer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      const get = async (url: string) => {
        const res = await fetch(url, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
        return res.ok ? parseCount(await res.json()) : null;
      };
      try {
        // Pengunjung baru: tambah 1. Pengunjung lama: baca saja; bila counter belum ada, buat dengan /up.
        let n = await get(visited ? ep.read : ep.up);
        if (n === null && visited) n = await get(ep.up);
        if (n === null) return;
        if (!visited) { try { localStorage.setItem(VISITED_KEY, '1'); } catch { /* abaikan */ } }
        try { localStorage.setItem(CACHE_KEY, String(n)); } catch { /* abaikan */ }
        if (cached === null) {
          // Pertama kali: tampil 0 semua lalu berputar ke angka sebenarnya.
          setReveal(false); setTarget(n);
          flipTimer = setTimeout(() => setReveal(true), 300);
        } else setTarget(n);
      } catch { /* offline atau layanan mati: tetap tampil strip/angka tersimpan */ }
    })();
    return () => { clearTimeout(timer); if (flipTimer) clearTimeout(flipTimer); };
  }, []);

  if (off) return null;
  const text = target === null ? '—' : formatCount(target);
  return (
    <div className="visitor-counter" role="status" aria-label={`${label}: ${text}`} title={`${label}: ${text}`}>
      <User size={15} aria-hidden="true" className="vc-icon" />
      <span className="vc-digits">
        {target === null ? <span className="vc-wait" aria-hidden="true">—</span> : cells(text).map((c, i) => ('digit' in c ? <FlipDigit key={i} value={reveal ? c.digit : 0} /> : <span key={i} className="vc-sep" aria-hidden="true">{c.sep}</span>))}
      </span>
    </div>
  );
}
