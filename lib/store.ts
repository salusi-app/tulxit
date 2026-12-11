'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { migrateLegacyStorage } from './legacy';
import type { Lang } from './i18n';

migrateLegacyStorage(); // harus sebelum store dibuat: persist membaca localStorage saat create()

export type Theme = 'system' | 'light' | 'dark';
export type { Lang };

interface AppState {
  theme: Theme;
  lang: Lang;
  favorites: string[];
  recent: string[];
  /** Jumlah berapa kali tiap tool dibuka (untuk "Sering dibuka" di beranda). */
  opens: Record<string, number>;
  /** Folder (kategori) di sidebar yang sedang dilipat. */
  collapsed: string[];
  /** Sidebar kanan (detail file) terbuka atau tidak. */
  rightOpen: boolean;
  setTheme: (t: Theme) => void;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  toggleFavorite: (slug: string) => void;
  pushRecent: (slug: string) => void;
  toggleFolder: (category: string) => void;
  setRightOpen: (v: boolean) => void;
}

// Semua state tersimpan di localStorage (kunci tulxit:settings). Tidak ada data yang dikirim ke server.
export const useApp = create<AppState>()(
  persist(
    (set) => ({
      theme: 'system',
      lang: 'en',
      favorites: [],
      recent: [],
      opens: {},
      collapsed: [],
      rightOpen: true,
      setTheme: (theme) => set({ theme }),
      setLang: (lang) => set({ lang }),
      toggleLang: () => set((s) => ({ lang: s.lang === 'id' ? 'en' : 'id' })),
      toggleFavorite: (slug) =>
        set((s) => ({ favorites: s.favorites.includes(slug) ? s.favorites.filter((x) => x !== slug) : [...s.favorites, slug] })),
      pushRecent: (slug) => set((s) => ({
        recent: [slug, ...s.recent.filter((x) => x !== slug)].slice(0, 10),
        opens: { ...s.opens, [slug]: (s.opens[slug] ?? 0) + 1 },
      })),
      toggleFolder: (category) => set((s) => ({ collapsed: s.collapsed.includes(category) ? s.collapsed.filter((x) => x !== category) : [...s.collapsed, category] })),
      setRightOpen: (rightOpen) => set({ rightOpen }),
    }),
    {
      name: 'tulxit:settings',
      version: 2,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        const fix = (arr?: string[]) => Array.isArray(arr) ? [...new Set(arr.map((s) => (s === 'coret' ? 'doodle' : s)))] : undefined;
        // Data bisa berasal dari impor/versi lama: pastikan bentuknya benar sebelum dipakai.
        const opens: Record<string, number> = {};
        if (p.opens && typeof p.opens === 'object' && !Array.isArray(p.opens)) {
          for (const [k, v] of Object.entries(p.opens)) {
            const slug = k === 'coret' ? 'doodle' : k;
            if (typeof v === 'number' && Number.isFinite(v) && v > 0) opens[slug] = (opens[slug] ?? 0) + Math.floor(v);
          }
        }
        return {
          ...current,
          ...p,
          favorites: fix(p.favorites) ?? current.favorites,
          recent: fix(p.recent) ?? current.recent,
          opens,
          collapsed: Array.isArray(p.collapsed) ? p.collapsed.filter((x): x is string => typeof x === 'string') : current.collapsed,
          rightOpen: typeof p.rightOpen === 'boolean' ? p.rightOpen : current.rightOpen,
        };
      },
    },
  ),
);
