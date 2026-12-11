'use client';
import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import Tabs from '@/components/Tabs';
import Sel from '@/components/Sel';
import { CodeOut, ColorInput } from '@/components/Field';
import { useApp } from '@/lib/context';
import { OutPane } from '../formatter/ui';
import { generateLorem, placeholderSvg, svgDataUri, type LoremLang, type LoremUnit } from './lib/lorem';
import { loremDict } from './loremI18n';

function TextPart() {
  const d = loremDict[useApp().lang].text;
  const [lang, setLang] = useState<LoremLang>('latin');
  const [unit, setUnit] = useState<LoremUnit>('paragraphs');
  const [count, setCount] = useState(3);
  const [classic, setClassic] = useState(true);
  const [html, setHtml] = useState(false);
  const [nonce, setNonce] = useState(0);
  // nonce memaksa hasil baru saat tombol "Buat ulang" ditekan
  const out = useMemo(() => { void nonce; return generateLorem({ lang, unit, count, classicStart: classic, html }); }, [lang, unit, count, classic, html, nonce]);
  const words = out.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <label className="inline">{d.language}<Sel value={lang} onChange={(e) => setLang(e.target.value as LoremLang)}><option value="latin">{d.latin}</option><option value="id">{d.indonesian}</option></Sel></label>
        <label className="inline">{d.unit}<Sel value={unit} onChange={(e) => setUnit(e.target.value as LoremUnit)}><option value="paragraphs">{d.paragraphs}</option><option value="sentences">{d.sentences}</option><option value="words">{d.words}</option></Sel></label>
        <label className="inline">{d.count}<input className="input narrow" type="number" min={1} max={1000} value={count} aria-label={d.countAria} onChange={(e) => setCount(Math.min(1000, Math.max(1, Number(e.target.value) || 1)))} /></label>
        <label className="chk"><input type="checkbox" checked={classic} onChange={(e) => setClassic(e.target.checked)} /> {d.classic}</label>
        <label className="chk"><input type="checkbox" checked={html} onChange={(e) => setHtml(e.target.checked)} /> {d.html}</label>
        <span className="grow" />
        <button type="button" className="btn" onClick={() => setNonce((n) => n + 1)}><RefreshCw size={16} /> {d.regenerate}</button>
      </div>
      <OutPane label={d.out} value={out} />
      <p className="text-mut small">{d.stats(words, out.length)}. {d.note}</p>
    </div>
  );
}

const SIZES: [number, number][] = [[150, 150], [300, 200], [640, 360], [800, 600], [1200, 630], [1920, 1080]];
function ImagePart() {
  const d = loremDict[useApp().lang].image;
  const [w, setW] = useState(640), [h, setH] = useState(360);
  const [bg, setBg] = useState('#cbd5e1'), [fg, setFg] = useState('#475569'), [text, setText] = useState('');
  const svg = useMemo(() => placeholderSvg({ w, h, bg, fg, text }), [w, h, bg, fg, text]);
  const uri = svgDataUri(svg);
  const num = (set: (n: number) => void) => (e: { target: { value: string } }) => set(Math.min(4000, Math.max(1, Math.round(Number(e.target.value)) || 1)));
  return (
    <div className="tool-split">
      <div className="tool-box">
        <div className="row2">
          <label className="fld"><span>{d.width}</span><input className="input" type="number" min={1} max={4000} value={w} onChange={num(setW)} /></label>
          <label className="fld"><span>{d.height}</span><input className="input" type="number" min={1} max={4000} value={h} onChange={num(setH)} /></label>
        </div>
        <div><div className="text-mut small">{d.sizes}</div><div className="chips">{SIZES.map(([a, b]) => <button key={`${a}x${b}`} type="button" className={`chip${a === w && b === h ? ' on' : ''}`} onClick={() => { setW(a); setH(b); }}>{a}×{b}</button>)}</div></div>
        <div className="row2"><ColorInput label={d.bg} value={bg} onChange={setBg} /><ColorInput label={d.fg} value={fg} onChange={setFg} /></div>
        <label className="fld"><span>{d.label}</span><input className="input" value={text} onChange={(e) => setText(e.target.value)} /></label>
        <small className="text-mut">{d.note}</small>
      </div>
      <div className="tool-col">
        <div className="tool-box"><h3>{d.preview}</h3><div style={{ overflow: 'auto' }}><img src={uri} alt="placeholder" style={{ maxWidth: '100%', height: 'auto', display: 'block', border: '1px solid var(--bd)' }} /></div></div>
        <CodeOut label={d.svg} code={svg} filename={`placeholder-${w}x${h}.svg`} mime="image/svg+xml" />
        <CodeOut label={d.tag} code={`<img src="${uri}" width="${w}" height="${h}" alt="">`} />
      </div>
    </div>
  );
}

export default function LoremPanel() {
  const d = loremDict[useApp().lang];
  const [sub, setSub] = useState<'text' | 'image'>('text');
  return (
    <div>
      <Tabs tabs={[{ id: 'text' as const, label: d.tabs.text }, { id: 'image' as const, label: d.tabs.image }]} value={sub} onChange={setSub} />
      {sub === 'text' ? <TextPart /> : <ImagePart />}
    </div>
  );
}
