'use client';
import { useState } from 'react';
import Tabs from '@/components/Tabs';
import { useFormatterI18n } from './i18n';
import JsonPanel from './JsonPanel';
import XmlPanel from './XmlPanel';
import YamlPanel from './YamlPanel';
import ConvertPanel from './ConvertPanel';
import CodePanel from './CodePanel';
import { CleanPanel, StatsPanel, TransformPanel } from './TextPanels';

type Tab = 'json' | 'xml' | 'yaml' | 'convert' | 'code' | 'clean' | 'transform' | 'stats';

export default function Formatter() {
  const [tab, setTab] = useState<Tab>('json');
  const { t } = useFormatterI18n();

  const tabs: { id: Tab; label: string }[] = [
    { id: 'json', label: t.tabJson },
    { id: 'xml', label: t.tabXml },
    { id: 'yaml', label: t.tabYaml },
    { id: 'convert', label: t.tabConvert },
    { id: 'code', label: t.tabCode },
    { id: 'clean', label: t.tabClean },
    { id: 'transform', label: t.tabTransform },
    { id: 'stats', label: t.tabStats },
  ];

  return (
    <div className="fill-col">
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      <div className="fill-body">
        {tab === 'json' && <JsonPanel />}
        {tab === 'xml' && <XmlPanel />}
        {tab === 'yaml' && <YamlPanel />}
        {tab === 'convert' && <ConvertPanel />}
        {tab === 'code' && <CodePanel />}
        {tab === 'clean' && <CleanPanel />}
        {tab === 'transform' && <TransformPanel />}
        {tab === 'stats' && <StatsPanel />}
      </div>
    </div>
  );
}
