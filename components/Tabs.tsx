'use client';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { tabTranslations } from '@/lib/i18n';

export default function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { lang } = useApp();
  const hydrated = useHydrated();
  const currentLang = hydrated ? lang : 'en';

  return (
    <div role="tablist" className="tabs">
      {tabs.map((t) => {
        const localizedLabel = tabTranslations[currentLang]?.[t.label] ?? t.label;
        return (
          <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
            {localizedLabel}
          </button>
        );
      })}
    </div>
  );
}
