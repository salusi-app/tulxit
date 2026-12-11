'use client';
import { usePathname } from 'next/navigation';
import { Star } from 'lucide-react';
import { ToolIcon } from './icons';
import { slugOf } from './Explorer';
import { getLocalizedTool, t } from '@/lib/i18n';
import { tools, categories } from '@/tools/registry';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';

/** Sidebar kanan: judul, penjelasan, dan info file yang sedang dibuka. */
export default function DetailPanel() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { lang, favorites, toggleFavorite, opens } = useApp();
  const l = hydrated ? lang : 'en';
  const strings = t[l];
  const slug = slugOf(pathname);
  const tool = slug ? getLocalizedTool(slug, l) : null;

  if (!tool) {
    return (
      <div className="detail">
        <p className="detail-label">{strings.detailTitle}</p>
        <h2 className="detail-title">Tulxit</h2>
        <p className="detail-desc">{strings.homeTitle}</p>
        <p className="detail-desc text-mut">{strings.homeStats(tools.length, categories.length)}</p>
        <p className="detail-desc text-mut">{strings.homePrivacy}</p>
      </div>
    );
  }

  const isFav = hydrated && favorites.includes(tool.slug);
  const count = hydrated ? opens[tool.slug] ?? 0 : 0;
  return (
    <div className="detail">
      <p className="detail-label">{strings.detailTitle}</p>
      <div className="detail-head">
        <h2 className="detail-title"><ToolIcon name={tool.icon} size={20} /> {tool.name}</h2>
        <button
          type="button"
          className="btn detail-fav"
          onClick={() => toggleFavorite(tool.slug)}
          aria-pressed={isFav}
          title={isFav ? strings.removeFav : strings.addFav}
          aria-label={isFav ? strings.removeFav : strings.addFav}
        >
          <Star size={16} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>
      <p className="detail-desc">{tool.desc}</p>
      <dl className="detail-meta">
        <dt>{strings.detailLocation}</dt>
        <dd className="detail-path">{tool.category} / {tool.name}</dd>
        <dt>{strings.detailOpened}</dt>
        <dd>{count > 0 ? strings.opensCount(count) : strings.detailNever}</dd>
        {tool.keywords.length > 0 && (
          <>
            <dt>{strings.detailKeywords}</dt>
            <dd className="detail-tags">{tool.keywords.slice(0, 10).map((k) => <span key={k} className="badge">{k}</span>)}</dd>
          </>
        )}
      </dl>
      {/* Tempat catatan khusus tool (lihat DetailNote) */}
      <div id="detail-notes" className="detail-notes" />
    </div>
  );
}
