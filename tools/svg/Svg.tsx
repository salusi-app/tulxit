'use client';
import { useMemo, useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import DetailNote from '@/components/DetailNote';
import { CodeOut, Range } from '@/components/Field';
import { useApp } from '@/lib/context';
import { svgDataUrl } from '@/lib/imgexport';
import { DEFAULT_OPTS, cssBackground, encodeUri, formatBytes, optimizeSvg, svgInfo, toBase64Uri, type SvgOptions } from './lib/svgopt';
import { svgDict } from './i18n';

const SAMPLE = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!-- Generator: Inkscape 1.3 -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" version="1.1" width="120.000000px" height="120.000000px" viewBox="0 0 120.000000 120.000000" id="svg1">
  <sodipodi:namedview id="namedview1" pagecolor="#ffffff" inkscape:zoom="4.0"/>
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0.000000" stop-color="#6366F1"/>
      <stop offset="1.000000" stop-color="rgb(236, 72, 153)"/>
    </linearGradient>
  </defs>
  <g inkscape:label="Layer 1" id="layer1">
    <g>
      <circle id="circle1" cx="60.000000" cy="60.000000" r="52.500000" fill="url(#g1)" style="stroke: #FFFFFF; stroke-width: 4.000000"/>
      <path d="M 40.123456,62.000000 L 54.500000,76.250000 L 82.000000,44.000000" fill="none" stroke="#ffffff" stroke-width="8.000000" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </g>
</svg>
`;
type Fmt = 'svg' | 'uri' | 'base64' | 'css' | 'img';
type Bg = 'light' | 'dark' | 'checker';

export default function Svg() {
  const { lang } = useApp();
  const d = svgDict[lang];
  const [src, setSrc] = useState('');
  const [opts, setOpts] = useState<SvgOptions>(DEFAULT_OPTS);
  const [fmt, setFmt] = useState<Fmt>('svg');
  const [bg, setBg] = useState<Bg>('checker');
  const fileRef = useRef<HTMLInputElement>(null);
  const r = useMemo(() => { if (!src.trim()) return null; try { return optimizeSvg(src, opts); } catch (e) { return e instanceof Error ? e.message : String(e); } }, [src, opts]);
  const ok = r && typeof r !== 'string' ? r : null;
  const info = useMemo(() => (src.trim() ? svgInfo(src) : null), [src]);
  const out = !ok ? '' : fmt === 'svg' ? ok.svg : fmt === 'uri' ? encodeUri(ok.svg) : fmt === 'base64' ? toBase64Uri(ok.svg) : fmt === 'css' ? cssBackground(ok.svg) : `<img src="${encodeUri(ok.svg)}" alt="">`;
  const pct = ok && ok.before ? ((ok.before - ok.after) / ok.before) * 100 : 0;
  const set = <K extends keyof SvgOptions>(k: K, v: SvgOptions[K]) => setOpts((o) => ({ ...o, [k]: v }));
  const readFile = async (f: File | undefined) => { if (f) setSrc(await f.text()); };
  const boolKeys = Object.keys(d.opt) as (keyof typeof d.opt)[];
  return (
    <div className="tool-col" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void readFile(e.dataTransfer.files?.[0]); }}>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}><Upload size={15} /> {d.upload}</button>
        <input ref={fileRef} type="file" accept=".svg,image/svg+xml" hidden onChange={(e) => { void readFile(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" className="btn" onClick={() => setSrc(SAMPLE)}>{d.sample}</button>
        <button type="button" className="btn" disabled={!src} onClick={() => setSrc('')}>{d.clear}</button>
        <span className="grow" />
        {ok && <strong className="small" aria-live="polite">{d.stats(formatBytes(ok.before), formatBytes(ok.after), pct)}</strong>}
      </div>
      <div className="tool-split split-eq">
        <label className="fld"><span>{d.input}</span><textarea className="input mono" rows={14} value={src} placeholder={d.paste} spellCheck={false} onChange={(e) => setSrc(e.target.value)} style={{ minHeight: 260 }} /></label>
        <div className="tool-col">
          {typeof r === 'string' && <p className="status err" role="alert">{d.invalid}: {r}</p>}
          <div className="chips" role="group">{(Object.keys(d.formats) as Fmt[]).map((k) => <button key={k} type="button" className={`chip${fmt === k ? ' on' : ''}`} aria-pressed={fmt === k} onClick={() => setFmt(k)}>{d.formats[k]}</button>)}</div>
          <CodeOut label={d.output} code={out} filename={fmt === 'svg' ? 'optimized.svg' : undefined} mime="image/svg+xml" />
        </div>
      </div>
      {ok && ok.warnings.length > 0 && <div className="warn"><b>{d.warnTitle}:</b><ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{ok.warnings.map((w, i) => <li key={i}>{d.warn(w)}</li>)}</ul></div>}
      <div className="tool-box">
        <h3>{d.options}</h3>
        <div className="svg-opts">{boolKeys.map((k) => <label key={k} className="chk"><input type="checkbox" checked={opts[k]} onChange={(e) => set(k, e.target.checked)} /> {d.opt[k]}</label>)}</div>
        <div style={{ maxWidth: 360 }}><Range label={d.precision} value={opts.precision} min={0} max={6} onChange={(v) => set('precision', v)} /></div>
      </div>
      {ok && (
        <div className="tool-box">
          <div className="form-row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>{d.preview}</h3>
            <div className="chips" role="group">{(['light', 'dark', 'checker'] as Bg[]).map((b) => <button key={b} type="button" className={`chip${bg === b ? ' on' : ''}`} aria-pressed={bg === b} onClick={() => setBg(b)}>{b === 'light' ? d.bgLight : b === 'dark' ? d.bgDark : d.bgChecker}</button>)}</div>
          </div>
          <div className="row2">
            {[{ label: d.before, svg: src }, { label: d.after, svg: ok.svg }].map((p) => (
              <figure key={p.label} className={`svg-stage cg-stage ${bg}`} style={{ margin: 0, minHeight: 200 }}>
                <img src={svgDataUrl(p.svg)} alt={p.label} style={{ maxWidth: '100%', maxHeight: 220 }} />
                <figcaption className="small" style={{ color: bg === 'dark' ? '#cbd5e1' : '#475569' }}>{p.label}</figcaption>
              </figure>
            ))}
          </div>
          {info && <small className="text-mut">{d.info(info.width === null ? 'auto' : String(info.width), info.height === null ? 'auto' : String(info.height), info.viewBox ?? '', info.elements)}</small>}
        </div>
      )}
      <DetailNote>{d.note}</DetailNote>
    </div>
  );
}
