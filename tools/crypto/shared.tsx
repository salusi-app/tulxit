'use client';
import { cloneElement, isValidElement, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Download, Upload } from 'lucide-react';
import CopyButton from '@/components/CopyButton';
import { formatBytes, parseBytes, toHex, randomBytes, type ByteFormat } from './lib/bytes';
import { useCryptoI18n } from './i18n';

export interface Data { text: string; fmt: ByteFormat; file: { name: string; bytes: Uint8Array } | null }
export const emptyData = (fmt: ByteFormat = 'utf8'): Data => ({ text: '', fmt, file: null });
export const bytesOf = (d: Data): Uint8Array => (d.file ? d.file.bytes : parseBytes(d.text, d.fmt));
export const randomHex = (n: number) => toHex(randomBytes(n));

export const getFmtLabel = (lang: string, f: string): string =>
  f === 'utf8' ? (lang === 'en' ? 'Text' : 'Teks') : (f === 'hex' ? 'Hex' : f === 'base64' ? 'Base64' : 'Base64URL');

/** Label + kontrol. Tombol di `hint` sengaja berada di luar <label> agar label tidak menempel ke tombol; kontrol dihubungkan lewat aria-labelledby. */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  const id = useId();
  return (
    <div className="field">
      <span><span id={id}>{label}</span>{hint}</span>
      {isValidElement(children) ? cloneElement(children as ReactElement<any>, { 'aria-labelledby': id }) : children}
    </div>
  );
}

/** Input teks/file dengan pilihan format. File dibaca lokal di browser (tidak diunggah). */
export function DataInput({ label, value, onChange, formats = ['utf8', 'hex', 'base64'], allowFile = true, rows = 6, placeholder }: {
  label: string; value: Data; onChange: (d: Data) => void; formats?: ByteFormat[]; allowFile?: boolean; rows?: number; placeholder?: string;
}) {
  const { lang, t } = useCryptoI18n();
  const ref = useRef<HTMLInputElement>(null);
  async function pick(f?: File) {
    if (!f) return;
    onChange({ ...value, file: { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) } });
  }
  return (
    <div className="pane">
      <span>
        {label}
        <span className="inline">
          {formats.length > 1 && (
            <select aria-label={lang === 'en' ? `Format for ${label}` : `Format ${label}`} className="input" value={value.fmt} onChange={(e) => onChange({ ...value, fmt: e.target.value as ByteFormat })}>
              {formats.map((f) => <option key={f} value={f}>{getFmtLabel(lang, f)}</option>)}
            </select>
          )}
          {allowFile && (
            <>
              <button type="button" className="link-btn" onClick={() => ref.current?.click()}><Upload size={14} /> {t.fileLabel}</button>
              <input ref={ref} type="file" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
            </>
          )}
        </span>
      </span>
      {value.file ? (
        <div className="status ok">
          {t.fileLabel} <b>{value.file.name}</b> ({value.file.bytes.length.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} {value.file.bytes.length === 1 ? t.byteUnit : t.bytesUnit}){' '}
          <button type="button" className="link-btn" onClick={() => onChange({ ...value, file: null })}>{t.detach}</button>
        </div>
      ) : (
        <textarea className="editor" style={{ minHeight: rows * 24 }} spellCheck={false} placeholder={placeholder} value={value.text} onChange={(e) => onChange({ ...value, text: e.target.value })} />
      )}
    </div>
  );
}

function download(name: string, bytes: Uint8Array) {
  const url = URL.createObjectURL(new Blob([bytes as unknown as BlobPart]));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Kotak hasil berupa byte, dengan pilihan format keluaran, salin, dan unduh. */
export function OutBox({ label, bytes, formats = ['hex', 'base64', 'base64url', 'utf8'], fmt, onFmt, filename = 'hasil.bin' }: {
  label?: string; bytes: Uint8Array | null; formats?: (ByteFormat | 'base64url')[]; fmt: ByteFormat | 'base64url'; onFmt: (f: ByteFormat | 'base64url') => void; filename?: string;
}) {
  const { lang, t } = useCryptoI18n();
  const effectiveLabel = label ?? t.result;
  const str = bytes ? formatBytes(bytes, fmt) : '';
  return (
    <div className="pane">
      <span>
        {effectiveLabel}{bytes ? ` (${bytes.length.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')} ${bytes.length === 1 ? t.byteUnit : t.bytesUnit})` : ''}
        <span className="inline">
          <select aria-label={t.outputFmtAria} className="input" value={fmt} onChange={(e) => onFmt(e.target.value as ByteFormat | 'base64url')}>
            {formats.map((f) => <option key={f} value={f}>{getFmtLabel(lang, f)}</option>)}
          </select>
          <CopyButton text={str} />
          <button type="button" className="link-btn" disabled={!bytes} onClick={() => bytes && download(filename, bytes)}><Download size={14} /> {t.download}</button>
        </span>
      </span>
      <textarea className="editor out-box" readOnly spellCheck={false} value={str} aria-label={effectiveLabel} />
    </div>
  );
}

export function TextOut({ label, value, filename }: { label?: string; value: string; filename?: string }) {
  const { t } = useCryptoI18n();
  const effectiveLabel = label ?? t.result;
  return (
    <div className="pane">
      <span>{effectiveLabel}<span className="inline"><CopyButton text={value} />{filename && <button type="button" className="link-btn" disabled={!value} onClick={() => download(filename, new TextEncoder().encode(value))}><Download size={14} /> {t.download}</button>}</span></span>
      <textarea className="editor out-box" readOnly spellCheck={false} value={value} aria-label={effectiveLabel} />
    </div>
  );
}

export function Msg({ err, ok, warn }: { err?: string; ok?: string; warn?: string | null }) {
  return (
    <>
      {warn && <div className="warn" role="alert">⚠ {warn}</div>}
      {err && <div className="status err" role="alert">{err}</div>}
      {ok && !err && <div className="status ok">{ok}</div>}
    </>
  );
}

export function useTask() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function run(fn: () => Promise<void>) {
    setBusy(true); setErr('');
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  return { busy, err, setErr, run };
}
