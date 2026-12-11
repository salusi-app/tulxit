'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download, Link as LinkIcon, Save, Trash2 } from 'lucide-react';
import Sel from '@/components/Sel';
import { StatusLine, copyText, useStatus } from '../formatter/ui';
import { useApp } from '@/lib/context';
import { decodeHash, encodeHash } from '@/lib/hashshare';
import { copyPng, downloadBlob, downloadText, svgDataUrl, svgToPngBlob } from '@/lib/imgexport';
import { LANGS, MAX_CODE_CHARS } from './lib/highlight';
import { DEFAULTS, normalizeOpts, renderSnap, type Opts, type Snap } from './lib/render';
import { BACKGROUNDS, THEMES } from './lib/themes';
import { codesnapDict } from './i18n';

const DOC_KEY = 'tulxit:codesnap:doc', PRESET_KEY = 'tulxit:codesnap:presets', MAX_PRESETS = 20;
const SAMPLE = `import { useState } from 'react';

// Hitung klik, contoh sederhana
export function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>Klik: {n}</button>;
}`;
const STYLE_KEYS = ['theme', 'padding', 'radius', 'shadow', 'bgKind', 'bgPreset', 'bgColor', 'chrome', 'lineNumbers', 'fontSize', 'tabSize'] as const;
type Preset = { name: string; style: Partial<Opts> };
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};
const pickStyle = (o: Opts): Partial<Opts> => Object.fromEntries(STYLE_KEYS.map((k) => [k, o[k]]));

export default function Codesnap() {
  const { lang } = useApp();
  const d = codesnapDict[lang];

  const [code, setCode] = useState(SAMPLE);
  const [o, setO] = useState<Opts>({ ...DEFAULTS, title: 'Counter.tsx' });
  const [scale, setScale] = useState(2);
  const [presets, setPresets] = useState<Preset[]>([]);
  const [pname, setPname] = useState('');
  const st = useStatus();
  const ready = useRef(false);
  const last = useRef<Snap | null>(null);
  const shared = useRef<string | null>(null);
  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => setO((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      const sh = await decodeHash('s=', location.hash) as { c?: unknown; o?: unknown } | null;
      if (sh && typeof sh.c === 'string') { const c2 = sh.c.slice(0, MAX_CODE_CHARS), o2 = normalizeOpts(sh.o); shared.current = JSON.stringify({ c: c2, o: o2 }); setCode(c2); setO(o2); }
      else { try { const data = JSON.parse(store.get(DOC_KEY) ?? 'null'); if (data && typeof data.c === 'string') { setCode(data.c.slice(0, MAX_CODE_CHARS)); setO(normalizeOpts(data.o)); } } catch { /* ignore */ } }
      try {
        const p = JSON.parse(store.get(PRESET_KEY) ?? '[]');
        if (Array.isArray(p)) setPresets(p.filter((x) => x && typeof x.name === 'string').slice(0, MAX_PRESETS).map((x) => ({ name: x.name.slice(0, 40), style: pickStyle(normalizeOpts(x.style)) })));
      } catch { /* ignore */ }
      ready.current = true;
    })();
  }, []);

  useEffect(() => {
    if (!ready.current) return;
    if (location.hash && shared.current !== JSON.stringify({ c: code, o })) history.replaceState(null, '', location.pathname + location.search);
    const t = setTimeout(() => store.set(DOC_KEY, JSON.stringify({ c: code, o })), 500); return () => clearTimeout(t);
  }, [code, o]);

  const res = useMemo(() => {
    if (code.length > MAX_CODE_CHARS) return { err: `Kode terlalu panjang (maksimal ${MAX_CODE_CHARS.toLocaleString('id-ID')} karakter).` };
    try { return { snap: renderSnap(code, o) }; } catch (e) { return { err: e instanceof Error ? e.message : String(e) }; }
  }, [code, o]);
  if (res.snap) last.current = res.snap;
  const snap = last.current;

  const png = () => svgToPngBlob(snap!.svg, scale);
  async function run(fn: () => Promise<string>) { try { st.ok(await fn()); } catch (e) { st.err(e instanceof Error ? e.message : String(e)); } }

  async function share() {
    const { hash, tooLong } = await encodeHash('s=', { c: code, o });
    if (tooLong) return st.err(d.linkTooLong);
    st.ok((await copyText(`${location.origin}${location.pathname}#${hash}`)) ? d.linkCopied : d.manualCopyPrompt);
    shared.current = JSON.stringify({ c: code, o });
    history.replaceState(null, '', '#' + hash);
  }

  function savePreset() {
    const name = pname.trim().slice(0, 40); if (!name) return st.err(d.nameRequired);
    const next = [{ name, style: pickStyle(o) }, ...presets.filter((p) => p.name !== name)].slice(0, MAX_PRESETS);
    setPresets(next); store.set(PRESET_KEY, JSON.stringify(next)); setPname(''); st.ok(d.presetSaved(name));
  }
  const dropPreset = (name: string) => { const next = presets.filter((p) => p.name !== name); setPresets(next); store.set(PRESET_KEY, JSON.stringify(next)); };

  const num = (label: string, k: 'padding' | 'radius' | 'fontSize' | 'startLine', min: number, max: number, step = 1) => (
    <label className="field"><span>{label}<b className="opt-val">{o[k]}</b></span>
      <input type="range" aria-label={label} min={min} max={max} step={step} value={o[k]} onChange={(e) => set(k, Number(e.target.value))} />
    </label>
  );

  return (
    <div>
      <h2 style={{ fontSize: 16, margin: '0 0 8px' }}>{d.appearanceHeading}</h2>
      <div className="opt-panel">
        <div className="opt-grid">
          <label className="field">{d.language}<Sel value={o.lang} onChange={(e) => set('lang', e.target.value)}><option value="auto">{d.autoDetect}</option>{LANGS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</Sel></label>
          <label className="field">{d.theme}<Sel value={o.theme} onChange={(e) => set('theme', e.target.value)}>{THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Sel></label>
          <label className="field">{d.windowChrome}
            <Sel value={o.chrome} onChange={(e) => set('chrome', e.target.value as Opts['chrome'])}>
              <option value="mac">{d.chromeOptions.mac}</option>
              <option value="windows">{d.chromeOptions.windows}</option>
              <option value="none">{d.chromeOptions.none}</option>
            </Sel>
          </label>
          <label className="field">{d.background}
            <Sel value={o.bgKind} onChange={(e) => set('bgKind', e.target.value as Opts['bgKind'])}>
              <option value="gradient">{d.bgKinds.gradient}</option>
              <option value="solid">{d.bgKinds.solid}</option>
              <option value="transparent">{d.bgKinds.transparent}</option>
            </Sel>
          </label>
          {o.bgKind === 'solid' && <label className="field">{d.bgColor}<input type="color" className="opt-color" aria-label={d.bgColor} value={o.bgColor} onChange={(e) => set('bgColor', e.target.value)} /></label>}
          {o.bgKind === 'gradient' && (
            <div className="field opt-span2">{d.bgKinds.gradient}
              <div className="cs-swatches">{BACKGROUNDS.map((b) => <button key={b.id} type="button" className="cs-sw" aria-label={d.gradientAria(b.name)} aria-pressed={o.bgPreset === b.id} title={b.name} style={{ background: `linear-gradient(135deg, ${b.a}, ${b.b})` }} onClick={() => set('bgPreset', b.id)} />)}</div>
            </div>
          )}
          <label className="field">{d.filename}<input className="input" value={o.title} maxLength={80} onChange={(e) => set('title', e.target.value)} placeholder={d.filenamePlaceholder} /></label>
          <label className="field">{d.highlightLines}<input className="input mono" value={o.highlight} maxLength={80} onChange={(e) => set('highlight', e.target.value)} placeholder={d.highlightPlaceholder} /></label>
          <label className="field">{d.startLine}<input className="input" type="number" min={1} max={99999} value={o.startLine} onChange={(e) => set('startLine', Math.max(1, Math.min(99999, Number(e.target.value) || 1)))} /></label>
          <label className="field">{d.tabSize}<Sel value={o.tabSize} onChange={(e) => set('tabSize', Number(e.target.value))}><option value={2}>2</option><option value={4}>4</option><option value={8}>8</option></Sel></label>
          {num(d.padding, 'padding', 0, 128, 8)}{num(d.radius, 'radius', 0, 40)}{num(d.fontSize, 'fontSize', 10, 28)}
          <label className="inline opt-tog"><input type="checkbox" checked={o.lineNumbers} onChange={(e) => set('lineNumbers', e.target.checked)} /> {d.lineNumbers}</label>
          <label className="inline opt-tog"><input type="checkbox" checked={o.shadow} onChange={(e) => set('shadow', e.target.checked)} /> {d.shadow}</label>
        </div>
      </div>

      <div className="panes" style={{ marginTop: 16 }}>
        <div className="pane">
          <span>{d.codeLabel} <span className="text-mut" style={{ fontWeight: 400 }}>{snap ? d.codeInfo(snap.lines, snap.lang, o.lang === 'auto') : ''}</span></span>
          <textarea className="editor" aria-label={d.codeLabel} spellCheck={false} value={code} style={{ minHeight: 300 }} onChange={(e) => setCode(e.target.value)} />
        </div>
        <div className="pane">
          <span>{d.previewLabel}</span>
          <div className="cs-view" aria-label={d.previewImgAria}>
            {snap && <img alt={d.previewImgAria} src={svgDataUrl(snap.svg)} />}
          </div>
        </div>
      </div>
      {res.err && <p className="status err" role="alert">{res.err}{snap ? d.previewFallback : ''}</p>}

      <div className="toolbar" style={{ marginTop: 14 }}>
        <button type="button" className="btn btn-primary" disabled={!snap} onClick={() => run(async () => { downloadBlob('codesnap.png', await png()); return d.downloadPngToast(scale); })}><Download size={15} /> PNG</button>
        <Sel aria-label={d.scaleAria} value={scale} onChange={(e) => setScale(Number(e.target.value))}><option value={1}>1x</option><option value={2}>2x</option><option value={4}>4x</option></Sel>
        <button type="button" className="btn" disabled={!snap} onClick={() => snap && downloadText('codesnap.svg', snap.svg, 'image/svg+xml')}><Download size={15} /> SVG</button>
        <button type="button" className="btn" disabled={!snap} onClick={() => run(async () => { if (!(await copyPng(await png()))) throw new Error(d.copyNotSupported); return d.copiedToast; })}><Copy size={15} /> {d.copyImage}</button>
        <button type="button" className="btn" onClick={share}><LinkIcon size={15} /> {d.share}</button>
      </div>

      <h2 style={{ fontSize: 16, marginTop: 16 }}>{d.presetsHeading}</h2>
      <div className="toolbar">
        <input className="input" aria-label={d.presetNamePlaceholder} placeholder={d.presetNamePlaceholder} maxLength={40} value={pname} onChange={(e) => setPname(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') savePreset(); }} />
        <button type="button" className="btn" onClick={savePreset}><Save size={15} /> {d.savePreset}</button>
        {presets.map((p) => (
          <span key={p.name} className="btn" style={{ gap: 4, padding: '2px 4px 2px 10px' }}>
            <button type="button" className="link-btn" onClick={() => { setO((cur) => ({ ...cur, ...normalizeOpts({ ...cur, ...p.style }) , lang: cur.lang, title: cur.title, highlight: cur.highlight, startLine: cur.startLine })); st.ok(d.presetApplied(p.name)); }}>{p.name}</button>
            <button type="button" className="link-btn" aria-label={d.deletePresetAria(p.name)} onClick={() => dropPreset(p.name)}><Trash2 size={13} /></button>
          </span>
        ))}
      </div>
      <StatusLine s={st.s} />
      <p className="text-mut" style={{ fontSize: 13, marginTop: 12 }}>
        {d.footnote(LANGS.length - 1, THEMES.length)}
      </p>
    </div>
  );
}
