'use client';
import Link from 'next/link';
import { tools } from '@/tools/registry';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { getLocalizedTool } from '@/lib/i18n';

export default function NotFound() {
  const { lang } = useApp();
  const hydrated = useHydrated();
  const l = hydrated ? lang : 'en';
  const isEn = l === 'en';
  const popular = tools.filter((t) => t.ready).slice(0, 8);

  return (
    <div className="st">
      <h1>{isEn ? 'Page not found' : 'Halaman tidak ditemukan'}</h1>
      <p className="text-mut">
        {isEn
          ? 'The page you are looking for does not exist on Tulxit. Try searching with Ctrl/Cmd+K, or select one below.'
          : 'Alamat yang Anda buka tidak ada di Tulxit. Coba cari tool dengan Ctrl/Cmd+K, atau pilih salah satu di bawah.'}
      </p>
      <p className="toolbar">
        <Link className="btn btn-primary" href="/">{isEn ? 'Go home' : 'Ke beranda'}</Link>
        {popular.map((t) => {
          const loc = getLocalizedTool(t.slug, l);
          return <Link key={t.slug} className="btn" href={`/${t.slug}/`}>{loc?.name ?? t.name}</Link>;
        })}
      </p>
    </div>
  );
}
