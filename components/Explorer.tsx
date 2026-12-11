'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { ChevronDown, ChevronRight, Folder, FolderOpen, Star } from 'lucide-react';
import { ToolIcon } from './icons';
import { preloadTool } from '@/tools/components';
import { getTool } from '@/tools/registry';
import { getLocalizedTool, getLocalizedToolsByCategory, t } from '@/lib/i18n';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';

type Item = { slug: string; name: string; icon: string };
type Group = { key: string; label: string; icon: 'star' | 'folder'; items: Item[] };

/** Slug tool aktif dari URL, atau null di beranda/pengaturan. */
export const slugOf = (pathname: string) => {
  const seg = (pathname || '/').replace(/^\/+|\/+$/g, '').split('/')[0];
  return seg && getTool(seg) ? seg : null;
};

/** Sidebar bergaya penjelajah file: kategori = folder, tool = file (tanpa ekstensi). */
export default function Explorer() {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { lang, favorites, collapsed, toggleFolder } = useApp();
  const l = hydrated ? lang : 'en';
  const strings = t[l];
  const activeSlug = slugOf(pathname);

  const favItems: Item[] = hydrated
    ? favorites.map((s) => getLocalizedTool(s, l)).filter((x): x is NonNullable<typeof x> => !!x).map((x) => ({ slug: x.slug, name: x.name, icon: x.icon }))
    : [];
  const groups: Group[] = [
    ...(favItems.length ? [{ key: '__fav', label: strings.favorites, icon: 'star' as const, items: favItems }] : []),
    ...getLocalizedToolsByCategory(l).map((g) => ({
      key: getTool(g.items[0].slug)!.category, // kunci tetap walau bahasa berganti
      label: g.category,
      icon: 'folder' as const,
      items: g.items.map((x) => ({ slug: x.slug, name: x.name, icon: x.icon })),
    })),
  ];

  // Buka otomatis folder yang berisi file aktif (seperti "reveal in explorer").
  useEffect(() => {
    if (!activeSlug) return;
    const cat = getTool(activeSlug)?.category;
    const st = useApp.getState();
    if (cat && st.collapsed.includes(cat)) st.toggleFolder(cat);
  }, [activeSlug]);

  return (
    <nav className="explorer" aria-label={strings.toolsList}>
      <div role="tree" aria-label={strings.toolsList}>
        {groups.map((g) => {
          const open = !hydrated || !collapsed.includes(g.key);
          const FolderIcon = g.icon === 'star' ? Star : open ? FolderOpen : Folder;
          return (
            <div key={g.key} role="none">
              <button
                type="button"
                role="treeitem"
                aria-expanded={open}
                aria-label={`${g.label} — ${strings.folderToggle}`}
                className="tree-folder"
                onClick={() => toggleFolder(g.key)}
              >
                {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
                <FolderIcon size={15} aria-hidden />
                <span>{g.label}</span>
              </button>
              {open && (
                <div role="group" className="tree-children">
                  {g.items.map((x) => (
                    <Link
                      key={`${g.key}-${x.slug}`}
                      role="treeitem"
                      aria-selected={activeSlug === x.slug}
                      href={`/${x.slug}/`}
                      className={`tree-file ${activeSlug === x.slug ? 'on' : ''}`}
                      onMouseEnter={() => preloadTool(x.slug)}
                      onFocus={() => preloadTool(x.slug)}
                      onTouchStart={() => preloadTool(x.slug)}
                    >
                      <ToolIcon name={x.icon} size={15} />
                      <span>{x.name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
