'use client';
import { useState, type ReactNode } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { downloadText } from '@/lib/imgexport';

/** Slider berlabel dengan nilai di kanan; dipakai tool generator. */
export function Range({ label, value, min, max, step = 1, unit = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="rng">
      <span className="rng-head"><span>{label}</span><output>{Number.isInteger(value) ? value : Number(value.toFixed(2))}{unit}</output></span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

/** Pemilih warna + kolom hex. */
export function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="clr">
      <span>{label}</span>
      <span className="clr-row">
        <input type="color" aria-label={label} value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)} />
        <input className="input mono" aria-label={`${label} (hex)`} value={value} maxLength={9} spellCheck={false} onChange={(e) => onChange(e.target.value)} />
      </span>
    </label>
  );
}

/** Field berlabel generik. */
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="fld"><span>{label}</span>{children}{hint && <small className="text-mut">{hint}</small>}</label>;
}

/** Kotak kode keluaran dengan tombol salin (dan unduh bila `filename` diisi). */
export function CodeOut({ code, label, filename, mime = 'text/plain', onNote }: { code: string; label?: string; filename?: string; mime?: string; onNote?: (ok: boolean) => void }) {
  const { lang } = useApp();
  const l = useHydrated() ? lang : 'en';
  const [done, setDone] = useState(false);
  async function copy() {
    let ok = true;
    try { await navigator.clipboard.writeText(code); } catch { ok = false; }
    onNote?.(ok);
    if (ok) { setDone(true); setTimeout(() => setDone(false), 1200); }
  }
  const copyLabel = done ? (l === 'en' ? 'Copied' : 'Disalin') : l === 'en' ? 'Copy' : 'Salin';
  return (
    <div className="cb">
      <div className="cb-head">
        <span>{label}</span>
        <span className="cb-acts">
          {filename && <button type="button" className="link-btn" disabled={!code} onClick={() => downloadText(filename, code, mime)} title={filename}><Download size={14} /> {filename}</button>}
          <button type="button" className="link-btn" disabled={!code} onClick={copy}>{done ? <Check size={14} /> : <Copy size={14} />} {copyLabel}</button>
        </span>
      </div>
      <pre className="cb-pre" tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}
