// Shim minimal zustand (create + persist) KHUSUS harness uji. prepare.mjs hanya memakainya bila paket `zustand` asli
// tidak terpasang (mis. sandbox tanpa jaringan). Dengan `npm install`, harness memakai zustand sungguhan.
// Mengikuti bentuk data zustand/persist: localStorage[name] = {"state": {...}, "version": n}.
import { useSyncExternalStore } from 'react';

export function persist(init, { name, version }) {
  return (set, get, api) => {
    const write = () => { try { localStorage.setItem(name, JSON.stringify({ state: get(), version })); } catch { /* kuota */ } };
    const s = init((p, r) => { set(p, r); write(); }, get, api);
    try { const raw = localStorage.getItem(name); if (raw) { const o = JSON.parse(raw); if (o && o.state && typeof o.state === 'object') return { ...s, ...o.state }; } } catch { /* rusak: pakai default */ }
    return s;
  };
}

export function create() {
  return (creator) => {
    let state; const subs = new Set();
    const get = () => state;
    const set = (p) => { const n = typeof p === 'function' ? p(state) : p; state = { ...state, ...n }; subs.forEach((f) => f()); };
    const api = { getState: get, setState: set, subscribe: (f) => { subs.add(f); return () => subs.delete(f); } };
    state = creator(set, get, api);
    const hook = () => useSyncExternalStore(api.subscribe, get, get);
    return Object.assign(hook, api);
  };
}
