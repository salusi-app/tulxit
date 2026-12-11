'use client';
import { useState } from 'react';
import Tabs from '@/components/Tabs';
import DetailNote from '@/components/DetailNote';
import { useCryptoLang } from './i18n';
import { HashPanel, HmacPanel } from './HashPanels';
import SymPanel from './SymPanel';
import AsymPanel from './AsymPanel';
import KdfPanel from './KdfPanel';
import EncodingPanel from './EncodingPanel';
import JwtPanel from './JwtPanel';

type Tab = 'hash' | 'hmac' | 'sym' | 'asym' | 'kdf' | 'enc' | 'jwt';

export default function Crypto() {
  const [tab, setTab] = useState<Tab>('hash');
  const { c } = useCryptoLang();

  const tabs: { id: Tab; label: string }[] = [
    { id: 'hash', label: 'Hash' },
    { id: 'hmac', label: 'HMAC' },
    { id: 'sym', label: c.tabSym },
    { id: 'asym', label: c.tabAsym },
    { id: 'kdf', label: c.tabKdf },
    { id: 'enc', label: 'Encoding' },
    { id: 'jwt', label: 'JWT' },
  ];

  return (
    <div>
      <DetailNote>{c.notice}</DetailNote>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'hash' && <HashPanel />}
      {tab === 'hmac' && <HmacPanel />}
      {tab === 'sym' && <SymPanel />}
      {tab === 'asym' && <AsymPanel />}
      {tab === 'kdf' && <KdfPanel />}
      {tab === 'enc' && <EncodingPanel />}
      {tab === 'jwt' && <JwtPanel />}
    </div>
  );
}
