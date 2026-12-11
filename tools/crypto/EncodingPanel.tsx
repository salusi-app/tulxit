'use client';
import { useMemo, useState } from 'react';
import { ArrowLeftRight, Eraser } from 'lucide-react';
import Tabs from '@/components/Tabs';
import { encodings } from './lib/encoding';
import { Msg, TextOut } from './shared';
import { useCryptoI18n } from './i18n';

export default function EncodingPanel() {
  const { lang, t } = useCryptoI18n();
  const [id, setId] = useState('base64');
  const [dir, setDir] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('');
  const enc = encodings.find((e) => e.id === id)!;
  const { out, err } = useMemo(() => {
    if (!input) return { out: '', err: '' };
    try { return { out: dir === 'encode' ? enc.encode(input) : enc.decode(input), err: '' }; }
    catch (e) { return { out: '', err: e instanceof Error ? e.message : String(e) }; }
  }, [input, dir, enc]);

  const getEncLabel = (x: { id: string; label: string }) => {
    if (lang === 'en' && x.id === 'url') return 'URL (component)';
    return x.label;
  };

  return (
    <div className="stack wide">
      <div className="toolbar">
        <label className="inline">{t.typeLabel}
          <select className="input" value={id} onChange={(e) => setId(e.target.value)}>{encodings.map((x) => <option key={x.id} value={x.id}>{getEncLabel(x)}</option>)}</select>
        </label>
        <Tabs tabs={[{ id: 'encode', label: 'Encode' }, { id: 'decode', label: 'Decode' }]} value={dir} onChange={setDir} />
        <button type="button" className="btn" disabled={!out} onClick={() => { setInput(out); setDir(dir === 'encode' ? 'decode' : 'encode'); }} title={t.swapTitle} aria-label={t.swapBtn}><ArrowLeftRight size={16} /></button>
        <button type="button" className="btn" disabled={!input} onClick={() => setInput('')} title={t.clearBtn} aria-label={t.clearBtn}><Eraser size={16} /></button>
      </div>
      <Msg err={err} warn={id === 'rot13' ? t.rot13Warn : null} />
      <div className="panes">
        <div className="pane"><span>Input</span><textarea className="editor" spellCheck={false} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t.pasteHerePlaceholder} /></div>
        <TextOut value={out} />
      </div>
      <p className="text-mut small">{t.encodingNotice}</p>
    </div>
  );
}
