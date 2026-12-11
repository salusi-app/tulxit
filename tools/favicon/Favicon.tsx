'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, Download } from 'lucide-react';
import Sel from '@/components/Sel';
import DetailNote from '@/components/DetailNote';
import { CodeOut, ColorInput, Range } from '@/components/Field';
import { useApp } from '@/lib/context';
import { downloadBlob } from '@/lib/imgexport';
import { makeZip } from '@/lib/zip';
import { DEFAULT_MANIFEST, ICON_SPECS, buildIco, buildManifest, contentBox, cornerRadius, htmlSnippet, type IconKind, type ManifestForm, type Shape } from './lib/favicon';
import { faviconDict } from './i18n';

interface Src { kind: 'image'; img: HTMLImageElement; w: number; h: number }
interface Style { shape: Shape; padding: number; bg: string; transparent: boolean; text: string; fg: string }

/** Perkecil bertahap (separuh demi separuh) supaya ikon 16–48 px tetap tajam. */
function downscale(img: CanvasImageSource, w: number, h: number, tw: number, th: number): CanvasImageSource {
  let cur = img, cw = w, ch = h;
  while (cw / 2 >= tw && ch / 2 >= th) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(cw / 2)); c.height = Math.max(1, Math.round(ch / 2));
    const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, c.width, c.height);
    cur = c; cw = c.width; ch = c.height;
  }
  return cur;
}

function draw(canvas: HTMLCanvasElement, size: number, kind: IconKind, st: Style, src: Src | null, useText: boolean) {
  canvas.width = size; canvas.height = size;
  const g = canvas.getContext('2d')!;
  g.clearRect(0, 0, size, size);
  const r = cornerRadius(size, st.shape, kind);
  g.save();
  g.beginPath();
  if (r > 0) g.roundRect(0, 0, size, size, r); else g.rect(0, 0, size, size);
  g.clip();
  if (kind !== 'any' || !st.transparent) { g.fillStyle = st.transparent ? '#ffffff' : st.bg; g.fillRect(0, 0, size, size); }
  if (useText) {
    const b = contentBox(size, st.padding, kind, 1, 1);
    g.fillStyle = st.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const t = st.text.trim() || '?';
    const fs = b.h * (t.length > 1 ? 0.62 : 0.8);
    g.font = `700 ${fs}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    g.fillText(t, size / 2, size / 2 + fs * 0.05, b.w);
  } else if (src) {
    const b = contentBox(size, st.padding, kind, src.w, src.h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(downscale(src.img, src.w, src.h, b.w, b.h), b.x, b.y, b.w, b.h);
  }
  g.restore();
}

const toPng = (c: HTMLCanvasElement) => new Promise<Uint8Array>((res, rej) => c.toBlob(async (b) => (b ? res(new Uint8Array(await b.arrayBuffer())) : rej(new Error('toBlob'))), 'image/png'));

function Preview({ size, kind, st, src, useText, show }: { size: number; kind: IconKind; st: Style; src: Src | null; useText: boolean; show: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) draw(ref.current, size, kind, st, src, useText); }, [size, kind, st, src, useText]);
  return <canvas ref={ref} className="fav-cv" aria-label={`${size}×${size}`} style={{ width: show, height: show, imageRendering: size <= 48 ? 'pixelated' : 'auto' }} />;
}

export default function Favicon() {
  const { lang } = useApp();
  const d = faviconDict[lang];
  const [mode, setMode] = useState<'image' | 'text'>('image');
  const [src, setSrc] = useState<Src | null>(null);
  const [loadErr, setLoadErr] = useState(false);
  const [st, setSt] = useState<Style>({ shape: 'rounded', padding: 8, bg: '#3069e0', transparent: false, text: 'T', fg: '#ffffff' });
  const [mf, setMf] = useState<ManifestForm>({ ...DEFAULT_MANIFEST, name: 'Tulxit', shortName: 'Tulxit', themeColor: '#3069e0' });
  const [basePath, setBasePath] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<string | null>(null);
  useEffect(() => () => { if (urlRef.current) URL.revokeObjectURL(urlRef.current); }, []);

  function load(f: File | undefined) {
    if (!f) return;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(f); urlRef.current = url;
    const img = new Image();
    img.onload = () => { setSrc({ kind: 'image', img, w: img.naturalWidth || 512, h: img.naturalHeight || 512 }); setLoadErr(false); setMode('image'); };
    img.onerror = () => { setLoadErr(true); };
    img.src = url;
  }
  const useText = mode === 'text';
  const ready = useText ? !!st.text.trim() : !!src;
  const manifest = useMemo(() => buildManifest({ ...mf, themeColor: mf.themeColor }, basePath), [mf, basePath]);
  const snippet = useMemo(() => htmlSnippet({ themeColor: mf.themeColor }, basePath), [mf.themeColor, basePath]);
  const setS = <K extends keyof Style>(k: K, v: Style[K]) => setSt((p) => ({ ...p, [k]: v }));
  const setM = <K extends keyof ManifestForm>(k: K, v: ManifestForm[K]) => setMf((p) => ({ ...p, [k]: v }));

  async function build() {
    setBusy(true); setMsg('');
    try {
      const pngs: Record<string, Uint8Array> = {};
      for (const s of ICON_SPECS) { const c = document.createElement('canvas'); draw(c, s.size, s.kind, st, src, useText); pngs[s.file] = await toPng(c); }
      const ico = buildIco(ICON_SPECS.filter((s) => s.inIco).map((s) => ({ size: s.size, png: pngs[s.file] })));
      return { pngs, ico };
    } finally { setBusy(false); }
  }
  async function downloadZip() {
    try {
      const { pngs, ico } = await build();
      const entries = [{ path: 'favicon.ico', content: ico }, ...ICON_SPECS.map((s) => ({ path: s.file, content: pngs[s.file] })), { path: 'site.webmanifest', content: manifest }, { path: 'head-snippet.html', content: snippet + '\n' }];
      downloadBlob('favicons.zip', new Blob([makeZip(entries) as BlobPart], { type: 'application/zip' }));
      setMsg(d.done(entries.length));
    } catch { setMsg(d.loadError); }
  }
  async function downloadIco() {
    try { const { ico } = await build(); downloadBlob('favicon.ico', new Blob([ico as BlobPart], { type: 'image/x-icon' })); } catch { setMsg(d.loadError); }
  }

  return (
    <div className="tool-split" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files?.[0]); }}>
      <div className="tool-col">
        <div className="tool-box">
          <h3>{d.source}</h3>
          <div className="chips" role="group"><button type="button" className={`chip${mode === 'image' ? ' on' : ''}`} onClick={() => setMode('image')}>{d.image}</button><button type="button" className={`chip${mode === 'text' ? ' on' : ''}`} onClick={() => setMode('text')}>{d.text}</button></div>
          {mode === 'image' ? (
            <>
              <button type="button" className="fav-drop" onClick={() => fileRef.current?.click()}><ImagePlus size={20} /><span>{src ? d.replace : d.choose}</span><small className="text-mut">{d.chooseHint}</small></button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ''; }} />
              {loadErr && <p className="status err" role="alert">{d.loadError}</p>}
            </>
          ) : (
            <div className="row2">
              <label className="fld"><span>{d.textLabel}</span><input className="input" value={st.text} maxLength={4} onChange={(e) => setS('text', e.target.value)} style={{ fontSize: 18 }} /></label>
              <ColorInput label={d.textColor} value={st.fg} onChange={(v) => setS('fg', v)} />
            </div>
          )}
        </div>
        <div className="tool-box">
          <h3>{d.style}</h3>
          <label className="fld"><span>{d.shape}</span><Sel value={st.shape} onChange={(e) => setS('shape', e.target.value as Shape)}>{(Object.keys(d.shapes) as Shape[]).map((k) => <option key={k} value={k}>{d.shapes[k]}</option>)}</Sel></label>
          <Range label={d.padding} value={st.padding} min={0} max={40} unit="%" onChange={(v) => setS('padding', v)} />
          <label className="chk"><input type="checkbox" checked={st.transparent} onChange={(e) => setS('transparent', e.target.checked)} /> {d.transparent}</label>
          {!st.transparent && <ColorInput label={d.bg} value={st.bg} onChange={(v) => setS('bg', v)} />}
          <small className="text-mut">{d.bgNote}</small>
        </div>
        <div className="tool-box">
          <h3>{d.manifest}</h3>
          <div className="row2">
            <label className="fld"><span>{d.name}</span><input className="input" value={mf.name} onChange={(e) => setM('name', e.target.value)} /></label>
            <label className="fld"><span>{d.shortName}</span><input className="input" value={mf.shortName} onChange={(e) => setM('shortName', e.target.value)} /></label>
          </div>
          <label className="fld"><span>{d.description}</span><input className="input" value={mf.description} onChange={(e) => setM('description', e.target.value)} /></label>
          <div className="row2"><ColorInput label={d.themeColor} value={mf.themeColor} onChange={(v) => setM('themeColor', v)} /><ColorInput label={d.bgColor} value={mf.backgroundColor} onChange={(v) => setM('backgroundColor', v)} /></div>
          <div className="row2">
            <label className="fld"><span>{d.display}</span><Sel value={mf.display} onChange={(e) => setM('display', e.target.value as ManifestForm['display'])}>{['standalone', 'minimal-ui', 'fullscreen', 'browser'].map((x) => <option key={x}>{x}</option>)}</Sel></label>
            <label className="fld"><span>{d.startUrl}</span><input className="input mono" value={mf.startUrl} onChange={(e) => setM('startUrl', e.target.value)} /></label>
          </div>
          <label className="fld"><span>{d.basePath}</span><input className="input mono" value={basePath} placeholder="/app" onChange={(e) => setBasePath(e.target.value)} /></label>
        </div>
      </div>
      <div className="tool-col">
        {!ready ? <p className="text-mut">{d.emptyPrompt}</p> : (
          <>
            <div className="toolbar">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={downloadZip}><Download size={15} /> {busy ? d.working : d.download}</button>
              <button type="button" className="btn" disabled={busy} onClick={downloadIco}>{d.downloadIco}</button>
              {msg && <span className="small text-mut" role="status">{msg}</span>}
            </div>
            <div className="tool-box">
              <h3>{d.preview}</h3>
              <div className="fav-tab" aria-label={d.tab}><Preview size={32} kind="any" st={st} src={src} useText={useText} show={16} /><span>{mf.name || 'My App'}</span></div>
              <div className="fav-grid">
                {ICON_SPECS.map((s) => (
                  <figure key={s.file} className="fav-item">
                    <div className={`fav-thumb${s.kind === 'maskable' ? ' round' : ''}`}><Preview size={s.size} kind={s.kind} st={st} src={src} useText={useText} show={s.size <= 48 ? s.size * 2 : 96} /></div>
                    <figcaption className="small"><b>{s.size}×{s.size}</b><br /><span className="text-mut">{d.kinds[s.kind]}{s.inIco ? ` · ${d.inIco}` : ''}</span></figcaption>
                  </figure>
                ))}
              </div>
            </div>
            <CodeOut label={d.snippet} code={snippet} />
            <CodeOut label={d.manifestCode} code={manifest} filename="site.webmanifest" mime="application/manifest+json" />
          </>
        )}
      </div>
      <DetailNote>{d.note}</DetailNote>
    </div>
  );
}
