'use client';
import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { getLocalizedToolsByCategory, t } from '@/lib/i18n';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { ToolIcon } from './icons';

export default function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const { lang } = useApp();
  const hydrated = useHydrated();
  const currentLang = hydrated ? lang : 'en';
  const strings = t[currentLang];
  const groups = getLocalizedToolsByCategory(currentLang);

  return (
    <Command.Dialog open={open} onOpenChange={onOpenChange} label={strings.search} className="palette">
      <Command.Input placeholder={strings.searchPlaceholder} />
      <Command.List>
        <Command.Empty>{strings.noResults}</Command.Empty>
        {groups.map((g) => (
          <Command.Group key={g.category} heading={g.category}>
            {g.items.map((tool) => (
              <Command.Item
                key={tool.slug}
                value={tool.name}
                keywords={[tool.slug, ...tool.keywords]}
                onSelect={() => {
                  onOpenChange(false);
                  router.push(`/${tool.slug}/`);
                }}
              >
                <ToolIcon name={tool.icon} />
                <span>{tool.name}</span>
                {!tool.ready && <small>{strings.comingSoon}</small>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}
