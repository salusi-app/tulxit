'use client';
import { useEffect } from 'react';
import { toolComponents } from '@/tools/components';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { getLocalizedTool, t } from '@/lib/i18n';

export default function ToolView({ slug }: { slug: string }) {
  const hydrated = useHydrated();
  const { pushRecent, lang } = useApp();
  const currentLang = hydrated ? lang : 'en';
  const tool = getLocalizedTool(slug, currentLang);
  const strings = t[currentLang];

  useEffect(() => pushRecent(slug), [slug, pushRecent]);
  if (!tool) return null;

  const Component = toolComponents[slug];

  return (
    <article className={tool.fill ? 'fill' : undefined}>
      {/* Judul tampil di sidebar kanan; h1 ini untuk pembaca layar dan judul dokumen. */}
      <h1 className="sr-only">{tool.name}</h1>
      {Component ? (
        <Component />
      ) : (
        <div className="callout">
          <b>{strings.notReadyTitle}</b> Prioritas {tool.priority} di PRD. {strings.notReadyDesc}<code>{slug}/</code>.
        </div>
      )}
    </article>
  );
}
