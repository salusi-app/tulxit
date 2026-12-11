'use client';
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { Copy, Download, Eye, RotateCcw, RotateCw, ScanText, Trash2, X } from 'lucide-react';
import DetailNote from '@/components/DetailNote';
import Sel from '@/components/Sel';
import { useApp } from '@/lib/context';
import { downloadText } from '@/lib/imgexport';
import { StatusLine, copyText, useStatus } from '../formatter/ui';
import { detectType } from '../image/lib/image';
import { ocrDict } from './i18n';
import { renderForOcr } from './lib/canvas';
import { Cancelled, LANGS, OcrSession, isLang, loadManifest, type Manifest, type OcrResult, type Progress, type Psm } from './lib/engine';
import type { Rotation, ScaleMode } from './lib/pixels';
import { cleanText, textStats } from './lib/text';

const KEY = 'tulxit:ocr';
const MAX_FILE = 30 * 1024 * 1024;
const OK_TYPES = new Set(['png', 'jpeg', 'webp', 'bmp', 'gif']);
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

interface Opts { lang: string; psm: Psm; scale: ScaleMode; contrast: boolean; binarize: boolean; invert: boolean; joinLines: boolean; cleanSpaces: boolean }
const defaults = (appLang: string): Opts => ({ lang: appLang === 'id' ? 'ind+eng' : 'eng', psm: 'auto', scale: 'auto', contrast: true, binarize: false, invert: false, joinLines: false, cleanSpaces: true });
const PSMS: Psm[] = ['auto', 'block', 'line', 'sparse'];
const SCALES: ScaleMode[] = ['auto', '1', '2', '3'];
function loadOpts(appLang: string): Opts {
  const d = defaults(appLang);
  try {
    const v = JSON.parse(store.get(KEY) ?? 'null') as Partial<Opts> | null;
    if (!v || typeof v !== 'object') return d;
    const b = (x: unknown, f: boolean) => (typeof x === 'boolean' ? x : f);
    return { lang: isLang(v.lang) ? v.lang : d.lang, psm: PSMS.includes(v.psm as Psm) ? (v.psm as Psm) : d.psm, scale: SCALES.includes(v.scale as ScaleMode) ? (v.scale as ScaleMode) : d.scale, contrast: b(v.contrast, d.contrast), binarize: b(v.binarize, d.binarize), invert: b(v.invert, d.invert), joinLines: b(v.joinLines, d.joinLines), cleanSpaces: b(v.cleanSpaces, d.cleanSpaces) };
  } catch { return d; }
}

export default function Ocr() {
  const { lang: appLang } = useApp();
  const d = ocrDict[appLang];
  const st = useStatus();
  const [o, setO] = useState<Opts>(() => defaults(appLang));
  const [loaded, setLoaded] = useState(false);
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [meta, setMeta] = useState<{ name: string; w: number; h: number } | null>(null);
  const [rotation, setRotation] = useState<Rotation>(0);
  const [showProcessed, setShowProcessed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [prog, setProg] = useState<Progress | null>(null);
  const [result, setResult] = useState<OcrResult | null>(null);
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const session = useRef<OcrSession | null>(null);
  const manifest = useRef<Promise<Manifest | null> | null>(null);
  const set = <K extends keyof Opts>(k: K, v: Opts[K]) => setO((p) => ({ ...p, [k]: v }));

  // Pilihan terakhir diingat di perangkat ini; dibaca setelah mount supaya HTML statis tetap cocok.
  useEffect(() => { setO(loadOpts(appLang)); setLoaded(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loaded) store.set(KEY, JSON.stringify(o)); }, [o, loaded]);
  useEffect(() => () => { void session.current?.dispose(); }, []);
  useEffect(() => () => { bitmap?.close(); }, [bitmap]);

  // Pratinjau: gambar asli (hanya diputar) atau hasil olahan yang dilihat mesin OCR (tanpa pembesaran agar ringan).
  useEffect(() => {
    if (!bitmap || !previewRef.current) return;
    try { renderForOcr(bitmap, showProcessed ? { contrast: o.contrast, binarize: o.binarize, invert: o.invert, rotation, scale: '1' } : { contrast: false, binarize: false, invert: false, rotation, scale: '1' }, previewRef.current); } catch { /* abaikan */ }
  }, [bitmap, rotation, showProcessed, o.contrast, o.binarize, o.invert]);

  async function loadFile(f: File | undefined) {
    if (!f) return;
    st.clear(); setError('');
    if (f.size > MAX_FILE) return setError(d.tooLarge(MAX_FILE / 1048576));
    const head = new Uint8Array(await f.slice(0, 32).arrayBuffer());
    const t = detectType(head);
    if (!t || !OK_TYPES.has(t)) return setError(d.notImage);
    try {
      const bm = await createImageBitmap(f);
      setBitmap(bm); setMeta({ name: f.name || 'image', w: bm.width, h: bm.height }); setRotation(0); setResult(null);
    } catch { setError(d.decodeFailed); }
  }
  useEffect(() => {
    const h = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'));
      if (f) { e.preventDefault(); void loadFile(f); }
    };
    window.addEventListener('paste', h);
    return () => window.removeEventListener('paste', h);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  async function run() {
    if (!bitmap || busy) return;
    setBusy(true); setError(''); setResult(null); st.clear(); setProg({ stage: 'other', value: 0 });
    session.current ??= new OcrSession();
    try {
      const canvas = renderForOcr(bitmap, { contrast: o.contrast, binarize: o.binarize, invert: o.invert, rotation, scale: o.scale });
      manifest.current ??= loadManifest();
      setResult(await session.current.recognize(canvas, { lang: o.lang, psm: o.psm, manifest: await manifest.current }, setProg));
    } catch (e) {
      if (e instanceof Cancelled) st.ok(d.cancelled);
      else setError(d.engineFailed(e instanceof Error ? e.message : String(e)));
    } finally { setBusy(false); setProg(null); }
  }
  const cancel = () => { void session.current?.abort(); };
  function clearAll() { setBitmap(null); setMeta(null); setResult(null); setError(''); setRotation(0); st.clear(); }

  const text = useMemo(() => (result ? cleanText(result.text, { joinLines: o.joinLines, cleanSpaces: o.cleanSpaces }) : ''), [result, o.joinLines, o.cleanSpaces]);
  const stats = useMemo(() => textStats(text), [text]);
  async function copy() { if (!text) return; st.clear(); const ok = await copyText(text); if (ok) st.ok(d.copied); else st.err(d.copyFailed); }
  function download() { if (!text) return; downloadText(`${(meta?.name ?? 'ocr').replace(/\.[^.]+$/, '') || 'ocr'}.txt`, text, 'text/plain;charset=utf-8'); st.ok(d.downloaded); }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); void loadFile(e.dataTransfer.files[0]); };

  return (
    <div onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); void run(); } }}>
      {/* Catatan tool tampil di sidebar kanan (panel Detail) */}
      <DetailNote>{d.noteEngine}</DetailNote>
      <DetailNote>{d.noteTips}</DetailNote>

      <div className="opt-panel">
        <div className="opt-grid">
          <label className="field">{d.language}<Sel value={o.lang} onChange={(e) => set('lang', e.target.value)}>{LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</Sel></label>
          <label className="field">{d.layout}<Sel value={o.psm} onChange={(e) => set('psm', e.target.value as Psm)}>{PSMS.map((p) => <option key={p} value={p}>{d.layoutOptions[p]}</option>)}</Sel></label>
          <label className="field">{d.scale}<Sel value={o.scale} onChange={(e) => set('scale', e.target.value as ScaleMode)}>{SCALES.map((s) => <option key={s} value={s}>{d.scaleOptions[s]}</option>)}</Sel></label>
          <label className="inline opt-tog"><input type="checkbox" checked={o.contrast} onChange={(e) => set('contrast', e.target.checked)} /> {d.contrast}</label>
          <label className="inline opt-tog"><input type="checkbox" checked={o.binarize} onChange={(e) => set('binarize', e.target.checked)} /> {d.binarize}</label>
          <label className="inline opt-tog"><input type="checkbox" checked={o.invert} onChange={(e) => set('invert', e.target.checked)} /> {d.invert}</label>
          <label className="inline opt-tog"><input type="checkbox" checked={o.joinLines} onChange={(e) => set('joinLines', e.target.checked)} /> {d.joinLines}</label>
          <label className="inline opt-tog"><input type="checkbox" checked={o.cleanSpaces} onChange={(e) => set('cleanSpaces', e.target.checked)} /> {d.cleanSpaces}</label>
        </div>
      </div>

      <div className="toolbar" style={{ margin: '12px 0', alignItems: 'center' }}>
        {!busy && <button type="button" className="btn btn-primary" disabled={!bitmap} onClick={() => void run()}><ScanText size={16} /> {d.runBtn}</button>}
        {busy && <button type="button" className="btn" onClick={cancel}><X size={16} /> {d.cancelBtn}</button>}
        {busy && prog && (
          <span className="oc-prog" role="status">
            <progress max={1} value={prog.stage === 'recognize' || prog.value > 0 ? prog.value : undefined} aria-label={d.stages[prog.stage]} />
            <span>{d.stages[prog.stage]}{prog.stage === 'recognize' ? ` ${Math.round(prog.value * 100)}%` : ''}</span>
          </span>
        )}
        {!busy && result && <span className="text-mut small">{result.local ? d.sourceLocal : d.sourceCdn}</span>}
      </div>
      {error && <p className="status err" role="alert">{error}</p>}

      <div className="panes">
        <div className="pane" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
          <span>
            <span>{d.imageLabel}{meta && <span className="text-mut"> · {d.imageInfo(meta.name, meta.w, meta.h)}</span>}</span>
            {bitmap && (
              <span style={{ display: 'inline-flex', gap: 10 }}>
                <button type="button" className="link-btn" aria-label={d.rotateLeftAria} title={d.rotateLeftAria} onClick={() => setRotation((r) => ((r + 270) % 360) as Rotation)}><RotateCcw size={14} /></button>
                <button type="button" className="link-btn" aria-label={d.rotateRightAria} title={d.rotateRightAria} onClick={() => setRotation((r) => ((r + 90) % 360) as Rotation)}><RotateCw size={14} /></button>
                <button type="button" className="link-btn" aria-pressed={showProcessed} title={d.showProcessed} onClick={() => setShowProcessed((v) => !v)}><Eye size={14} /> {d.showProcessed}</button>
                <button type="button" className="link-btn" aria-label={d.clearAria} title={d.clearAria} onClick={clearAll}><Trash2 size={14} /></button>
              </span>
            )}
          </span>
          {!bitmap ? (
            <div className={`im-drop${over ? ' over' : ''}`} role="button" tabIndex={0} aria-label={d.dropLabel} style={{ minHeight: 260, display: 'grid', placeContent: 'center', gap: 6 }}
              onClick={() => fileRef.current?.click()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}>
              <span>{d.dropLabel}</span><span className="small">{d.dropHint}</span>
            </div>
          ) : (
            <div className={`oc-frame${over ? ' over' : ''}`}><canvas ref={previewRef} className="oc-preview" aria-label={d.imageLabel} role="img" /></div>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden aria-label={d.dropLabel} onChange={(e) => { void loadFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>

        <div className="pane">
          <span>
            <span>{d.textLabel}{text && <span className="text-mut"> · {d.stats(stats.chars, stats.words, stats.lines)}</span>}</span>
            <span style={{ display: 'inline-flex', gap: 14 }}>
              <button type="button" className="link-btn" disabled={!text} onClick={() => void copy()}><Copy size={14} /> {d.copyBtn}</button>
              <button type="button" className="link-btn" disabled={!text} onClick={download}><Download size={14} /> {d.downloadBtn}</button>
            </span>
          </span>
          <textarea className="editor oc-text" aria-label={d.textLabel} readOnly spellCheck={false} value={text} placeholder={d.textPlaceholder} />
          {result && <p className="text-mut small" style={{ margin: 0, fontWeight: 400 }}>{d.confidence(result.confidence)}{result.confidence < 60 && text ? ` · ${d.lowConfidence}` : ''}</p>}
          {result && !text && <p className="text-mut small" style={{ margin: 0, fontWeight: 400 }}>{d.noText}</p>}
        </div>
      </div>
      <StatusLine s={st.s} />
    </div>
  );
}
