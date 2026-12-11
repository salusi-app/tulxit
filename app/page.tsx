'use client';
import Link from 'next/link';
import { ToolIcon } from '@/components/icons';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { getLocalizedTool, t } from '@/lib/i18n';

const MAX_FREQUENT = 8;

export default function Home() {
  const { lang, opens, recent } = useApp();
  const hydrated = useHydrated();
  const currentLang = hydrated ? lang : 'en';
  const strings = t[currentLang];

  // File yang paling sering dibuka; seri diurutkan dari yang paling baru dibuka.
  const frequent = hydrated
    ? Object.entries(opens)
        .map(([slug, n]) => ({ tool: getLocalizedTool(slug, currentLang), n, rank: recent.indexOf(slug) }))
        .filter((x): x is { tool: NonNullable<typeof x.tool>; n: number; rank: number } => !!x.tool && x.n > 0)
        .sort((a, b) => b.n - a.n || (a.rank < 0 ? 99 : a.rank) - (b.rank < 0 ? 99 : b.rank))
        .slice(0, MAX_FREQUENT)
    : [];

  return (
    <div>
      <h1>{strings.homeTitle}</h1>
      <p className="text-mut">
        {strings.homeSubtitle} <kbd>Ctrl K</kbd> {strings.homeSearchHint}
      </p>
      <section className="home-group" aria-labelledby="home-frequent">
        <h2 id="home-frequent">{strings.frequentTitle}</h2>
        {frequent.length > 0 ? (
          <div className="cards">
            {frequent.map(({ tool, n }) => (
              <Link key={tool.slug} href={`/${tool.slug}/`} className="card">
                <span className="card-icon"><ToolIcon name={tool.icon} size={20} /></span>
                <b>{tool.name}</b>
                <span className="text-mut">{tool.desc}</span>
                <small className="soon">{strings.opensCount(n)}</small>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-mut">{strings.frequentEmpty} <kbd>Ctrl K</kbd>.</p>
        )}
      </section>
    </div>
  );
}
