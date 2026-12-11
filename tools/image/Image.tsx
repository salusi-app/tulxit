'use client';
import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import Tabs from '@/components/Tabs';
import { useApp } from '@/lib/context';
import { MAX_PIXELS, MIME, bytesToBase64, detectType, fitSize, humanSize, parseDataUri, readExif, stripJpeg, stripPng, type ExifInfo } from './lib/image';
import { makeZip } from '@/lib/zip';
import { copyText } from '../formatter/ui';
import { imageDict } from './i18n';

type Tab = 'compress' | 'base64' | 'exif';
type Fmt = 'jpeg' | 'png' | 'webp';
const MAX_FILE = 30 * 1024 * 1024;

function save(blob: Blob, name: string) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
const baseName = (n: string) => n.replace(/\.[^.]+$/, '');

function Drop({ onFiles, multiple, label, hint }: { onFiles: (f: File[]) => void; multiple?: boolean; label: string; hint: string }) {
  const ref = useRef<HTMLInputElement | null>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      className={`im-drop${over ? ' over' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={() => ref.current?.click()}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ref.current?.click(); } }}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); }}
    >
      {label} <span className="small">{hint}</span>
      <input ref={ref} type="file" accept="image/*" multiple={multiple} hidden aria-label={label} onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
    </div>
  );
}

function usePaste(on: (f: File[]) => void) {
  useEffect(() => {
    const h = (e: ClipboardEvent) => {
      const fs = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (fs.length) { e.preventDefault(); on(fs); }
    };
    window.addEventListener('paste', h);
    return () => window.removeEventListener('paste', h);
  });
}

interface Item { ext?: string; id: number; name: string; origSize: number; origUrl: string; blob?: Blob; url?: string; w?: number; h?: number; err?: string; note?: string }
let nid = 1;

function Compress() {
  const { lang } = useApp();
  const d = imageDict[lang].compress;

  const [fmt, setFmt] = useState<Fmt>('webp');
  const [quality, setQuality] = useState(80);
  const [maxW, setMaxW] = useState(1600);
  const [maxH, setMaxH] = useState(0);
  const [bg, setBg] = useState('#ffffff');
  const [items, setItems] = useState<Item[]>([]);
  const files = useRef<Map<number, File>>(new Map());
  const busy = useRef(0);

  async function process(it: Item, f: File): Promise<Item> {
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      if (bmp.width * bmp.height > MAX_PIXELS) { bmp.close(); return { ...it, err: d.tooLargeErr }; }
      const { w, h } = fitSize(bmp.width, bmp.height, { maxW: maxW || undefined, maxH: maxH || undefined });
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d')!;
      if (fmt === 'jpeg') { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
      x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, w, h); bmp.close();
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, MIME[fmt], fmt === 'png' ? undefined : quality / 100));
      if (!blob || blob.type !== MIME[fmt]) return { ...it, err: d.unsupportedFmtErr(fmt) };
      return { ...it, ext: fmt === 'jpeg' ? 'jpg' : fmt, blob, url: URL.createObjectURL(blob), w, h, note: blob.size >= f.size ? d.notSmallerNote : undefined };
    } catch { return { ...it, err: d.notAnImageErr }; }
  }

  async function add(fs: File[]) {
    const ok = fs.filter((f) => f.type.startsWith('image/'));
    const skipped = fs.length - ok.length;
    const fresh: Item[] = ok.map((f) => {
      const id = nid++;
      files.current.set(id, f);
      return f.size > MAX_FILE
        ? { id, name: f.name || 'tempel.png', origSize: f.size, origUrl: '', err: d.fileExceedsMax(humanSize(MAX_FILE)) }
        : { id, name: f.name || 'tempel.png', origSize: f.size, origUrl: URL.createObjectURL(f) };
    });
    setItems((p) => [...p, ...fresh, ...(skipped ? [{ id: nid++, name: d.nonImageSkipped(skipped), origSize: 0, origUrl: '', err: d.notAnImageErr }] : [])]);
    busy.current++;
    for (const it of fresh) if (!it.err) { const r = await process(it, files.current.get(it.id)!); setItems((p) => p.map((x) => (x.id === it.id ? r : x))); }
    busy.current--;
  }
  usePaste(add);

  async function reprocess() {
    items.forEach((i) => i.url && URL.revokeObjectURL(i.url));
    setItems((p) => p.map((x) => (files.current.has(x.id) && !x.err?.startsWith('Berkas >') && !x.err?.startsWith('File >') ? { id: x.id, name: x.name, origSize: x.origSize, origUrl: x.origUrl } : x)));
    for (const it of items) {
      const f = files.current.get(it.id);
      if (!f || it.err?.startsWith('Berkas >') || it.err?.startsWith('File >')) continue;
      const r = await process({ id: it.id, name: it.name, origSize: it.origSize, origUrl: it.origUrl }, f);
      setItems((p) => p.map((x) => (x.id === it.id ? r : x)));
    }
  }

  const ext = fmt === 'jpeg' ? 'jpg' : fmt;
  const done = items.filter((i) => i.blob);
  const total = done.reduce((s, i) => s + i.origSize, 0);
  const after = done.reduce((s, i) => s + i.blob!.size, 0);

  async function zip() {
    const ent = await Promise.all(done.map(async (i, k) => ({
      path: `${baseName(i.name) || 'gambar'}${done.filter((dItem, j) => j < k && baseName(dItem.name) === baseName(i.name)).length ? `-${k}` : ''}.${i.ext ?? ext}`,
      content: new Uint8Array(await i.blob!.arrayBuffer()),
    })));
    save(new Blob([makeZip(ent) as BlobPart], { type: 'application/zip' }), 'gambar.zip');
  }

  return (
    <div>
      <Drop onFiles={add} multiple label={d.dropLabel} hint={d.dropHint} />
      <div className="toolbar" style={{ rowGap: 8, marginTop: 12 }}>
        <label className="inline">{d.format}
          <select value={fmt} onChange={(e) => setFmt(e.target.value as Fmt)}>
            <option value="webp">{d.formats.webp}</option>
            <option value="jpeg">{d.formats.jpeg}</option>
            <option value="png">{d.formats.png}</option>
          </select>
        </label>
        {fmt !== 'png' && <label className="inline">{d.quality} <input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} aria-label={d.quality} /> {quality}</label>}
        <label className="inline">{d.maxW}<input className="input narrow" type="number" min={0} max={20000} value={maxW} onChange={(e) => setMaxW(Math.max(0, Number(e.target.value) || 0))} aria-label={d.maxWAria} /></label>
        <label className="inline">{d.maxH}<input className="input narrow" type="number" min={0} max={20000} value={maxH} onChange={(e) => setMaxH(Math.max(0, Number(e.target.value) || 0))} aria-label={d.maxHAria} /></label>
        {fmt === 'jpeg' && <label className="inline">{d.bgTransparent}<input type="color" value={bg} onChange={(e) => setBg(e.target.value)} aria-label={d.bgTransparentAria} /></label>}
        <button type="button" className="btn" disabled={!items.length} onClick={reprocess}>{d.reprocess}</button>
      </div>
      {items.length > 0 && (
        <div className="tw" style={{ marginTop: 12 }}>
          <table>
            <thead><tr><th /><th>{d.colFile}</th><th>{d.colOrig}</th><th>{d.colResult}</th><th /></tr></thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td>{(i.url || i.origUrl) && <img className="im-thumb" alt="" src={i.url || i.origUrl} />}</td>
                  <td>{i.name}{i.err && <div className="status err" role="alert" style={{ margin: 0 }}>{i.err}</div>}{i.note && <div className="text-mut small">{i.note}</div>}</td>
                  <td>{humanSize(i.origSize)}</td>
                  <td>{i.blob ? <>{humanSize(i.blob.size)} · {i.w}×{i.h} <b style={{ color: i.blob.size < i.origSize ? 'var(--ok)' : 'var(--err)' }}>({i.origSize ? Math.round((i.blob.size / i.origSize - 1) * 100) : 0}%)</b></> : i.err ? '—' : d.processing}</td>
                  <td>{i.blob && <button type="button" className="btn" aria-label={`Unduh ${i.name}`} onClick={() => save(i.blob!, `${baseName(i.name)}.${i.ext ?? ext}`)}><Download size={14} /></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {done.length > 0 && (
        <div className="toolbar" style={{ marginTop: 8 }}>
          <span role="status">{d.totalSummary(humanSize(total), humanSize(after), total ? Math.round((after / total - 1) * 100) : 0)}</span>
          <span className="grow" />
          {done.length > 1 && <button type="button" className="btn" onClick={zip}><Download size={16} /> {d.downloadZip}</button>}
          <button type="button" className="btn" onClick={() => { items.forEach((i) => { i.url && URL.revokeObjectURL(i.url); i.origUrl && URL.revokeObjectURL(i.origUrl); }); files.current.clear(); setItems([]); }}>{d.clear}</button>
        </div>
      )}
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}

function Base64Tab() {
  const { lang } = useApp();
  const d = imageDict[lang].base64;

  const [out, setOut] = useState({ b64: '', mime: '', name: '', size: 0 });
  const [dataUri, setDataUri] = useState(true);
  const [paste, setPaste] = useState('');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);

  async function enc(fs: File[]) {
    const f = fs[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) return setMsg(d.tooLargeErr);
    const b = new Uint8Array(await f.arrayBuffer());
    setMsg('');
    setOut({ b64: bytesToBase64(b), mime: f.type || (detectType(b) ? MIME[detectType(b)!] : 'application/octet-stream'), name: f.name, size: f.size });
  }
  usePaste(enc);

  const decoded = (() => {
    if (!paste.trim()) return null;
    try {
      const parsed = parseDataUri(paste);
      const t = detectType(parsed.bytes);
      return { ...parsed, type: t, mime: parsed.mime || (t ? MIME[t] : 'application/octet-stream'), err: '' };
    } catch (e) {
      return { err: e instanceof Error ? e.message : String(e) } as { err: string; bytes?: Uint8Array; mime?: string; type?: undefined; hadPrefix?: undefined };
    }
  })();

  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!decoded || decoded.err || !decoded.bytes || !decoded.type || decoded.type === 'svg' || decoded.type === 'pdf') {
      setUrl('');
      return;
    }
    const u = URL.createObjectURL(new Blob([decoded.bytes as BlobPart], { type: decoded.mime }));
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [paste]); // eslint-disable-line react-hooks/exhaustive-deps

  const text = out.b64 ? (dataUri ? `data:${out.mime};base64,${out.b64}` : out.b64) : '';

  return (
    <div className="panes">
      <div className="stack" style={{ maxWidth: 'none' }}>
        <b>{d.imgToB64}</b>
        <Drop onFiles={enc} label={d.dropLabel} hint="" />
        {msg && <p className="status err" role="alert">{msg}</p>}
        {out.b64 && (
          <>
            <p className="text-mut small">{d.fileSummary(out.name, humanSize(out.size), humanSize(text.length))}</p>
            <label className="chk"><input type="checkbox" checked={dataUri} onChange={(e) => setDataUri(e.target.checked)} /> {d.dataUriPrefix}</label>
            <textarea className="editor small-editor" readOnly aria-label="Base64 output" value={text} />
            <div className="toolbar"><button type="button" className="btn" onClick={async () => { setCopied(await copyText(text)); setTimeout(() => setCopied(false), 1100); }}>{copied ? d.copied : d.copy}</button></div>
          </>
        )}
      </div>
      <div className="stack" style={{ maxWidth: 'none' }}>
        <b>{d.b64ToImg}</b>
        <textarea className="editor small-editor" aria-label={d.b64ToImg} spellCheck={false} placeholder={d.b64Placeholder} value={paste} onChange={(e) => setPaste(e.target.value)} />
        {decoded?.err && <p className="status err" role="alert">{decoded.err}</p>}
        {decoded && !decoded.err && decoded.bytes && (
          <>
            <p className="text-mut small" role="status">{d.detected(decoded.type?.toUpperCase() ?? '', decoded.mime ?? '', humanSize(decoded.bytes.length), !!decoded.hadPrefix)}</p>
            {url && <img alt="Decoded preview" src={url} style={{ maxWidth: '100%', maxHeight: 280, objectFit: 'contain', border: '1px solid var(--bd)', borderRadius: 8 }} />}
            {decoded.type === 'svg' && <p className="warn">{d.svgWarn}</p>}
            <div className="toolbar"><button type="button" className="btn" onClick={() => save(new Blob([decoded.bytes as BlobPart], { type: decoded.mime }), `hasil.${decoded.type === 'jpeg' ? 'jpg' : decoded.type ?? 'bin'}`)}><Download size={16} /> {d.download}</button></div>
          </>
        )}
      </div>
    </div>
  );
}

function ExifTab() {
  const { lang } = useApp();
  const d = imageDict[lang].exif;

  const [file, setFile] = useState<{ name: string; bytes: Uint8Array; type: ReturnType<typeof detectType> } | null>(null);
  const [info, setInfo] = useState<ExifInfo | null>(null);
  const [keepO, setKeepO] = useState(true);
  const [msg, setMsg] = useState('');

  async function open(fs: File[]) {
    const f = fs[0];
    if (!f) return;
    setMsg('');
    setInfo(null);
    if (f.size > MAX_FILE) return setMsg(imageDict[lang].compress.fileExceedsMax(humanSize(MAX_FILE)));
    const bytes = new Uint8Array(await f.arrayBuffer());
    const type = detectType(bytes);
    setFile({ name: f.name, bytes, type });
    if (type !== 'jpeg' && type !== 'png') return setMsg(d.supportedOnly);
    if (type === 'jpeg') try { setInfo(readExif(bytes)); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
  }
  usePaste(open);

  function clean() {
    if (!file) return;
    try {
      const r = file.type === 'jpeg' ? stripJpeg(file.bytes, { keepOrientation: keepO }) : stripPng(file.bytes);
      save(new Blob([r.bytes as BlobPart], { type: MIME[file.type!] }), `${baseName(file.name)}-bersih.${file.type === 'jpeg' ? 'jpg' : 'png'}`);
      setMsg(r.removed.length ? d.removedMsg(r.removed, humanSize(file.bytes.length), humanSize(r.bytes.length)) : d.noMetadataFound);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div>
      <Drop onFiles={open} label={d.dropLabel} hint="" />
      {msg && <p className="status" role="status" style={{ marginTop: 8 }}>{msg}</p>}
      {file && info && (
        <>
          {info.gps && <p className="warn" role="status"><b>{d.gpsFound(info.gps.lat, info.gps.lon, info.gps.alt)}</b></p>}
          {!info.hasExif ? <p className="text-mut">{d.noExif}</p> : (
            <div className="tw" style={{ marginTop: 8 }}>
              <table>
                <thead><tr><th>{d.colTag}</th><th>{d.colValue}</th></tr></thead>
                <tbody>
                  {info.tags.map((t) => <tr key={t.name}><td>{t.name}</td><td className="mono">{t.value}</td></tr>)}
                  {info.gps && <tr><td>GPS</td><td className="mono">{info.gps.lat}, {info.gps.lon}</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {file && (file.type === 'jpeg' || file.type === 'png') && (
        <div className="toolbar" style={{ marginTop: 12 }}>
          {file.type === 'jpeg' && <label className="chk"><input type="checkbox" checked={keepO} onChange={(e) => setKeepO(e.target.checked)} /> {d.preserveOrientation}</label>}
          <button type="button" className="btn btn-primary" onClick={clean}><Download size={16} /> {d.stripAndDownload}</button>
        </div>
      )}
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}

export default function ImageTool() {
  const { lang } = useApp();
  const d = imageDict[lang];
  const [tab, setTab] = useState<Tab>('compress');

  return (
    <div>
      <Tabs
        tabs={[
          { id: 'compress' as Tab, label: d.tabs.compress },
          { id: 'base64' as Tab, label: d.tabs.base64 },
          { id: 'exif' as Tab, label: d.tabs.exif },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'compress' ? <Compress /> : tab === 'base64' ? <Base64Tab /> : <ExifTab />}
    </div>
  );
}
