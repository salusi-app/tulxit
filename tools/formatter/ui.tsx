'use client';
import { useState, type ReactNode } from 'react';
import { Copy, Eraser, FileCode2 } from 'lucide-react';
import { useFormatterI18n } from './i18n';

export type Status = { ok: boolean; msg: string } | null;

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function StatusLine({ s }: { s: Status }) {
  return s ? <p className={`status ${s.ok ? 'ok' : 'err'}`} role={s.ok ? 'status' : 'alert'}>{s.msg}</p> : null;
}

export function InPane({ label, value, onChange, placeholder }: { label?: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const { t } = useFormatterI18n();
  const effectiveLabel = label !== undefined ? label : t.inputLabel;
  return (
    <div className="pane">
      <span>{effectiveLabel}</span>
      <textarea className="editor" aria-label={effectiveLabel} spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

/** `bare` = hanya kotak hasil, tanpa judul dan tombol Salin (tombol disediakan pemanggil). */
export function OutPane({ label, value, onCopied, bare }: { label?: string; value: string; onCopied?: (ok: boolean) => void; bare?: boolean }) {
  const { t } = useFormatterI18n();
  const effectiveLabel = label !== undefined ? label : t.resultLabel;
  return (
    <div className="pane">
      {!bare && <span>{effectiveLabel} <button type="button" className="link-btn" disabled={!value} onClick={async () => onCopied?.(await copyText(value))}><Copy size={14} /> {t.copyBtn}</button></span>}
      <textarea className="editor" aria-label={effectiveLabel || t.resultLabel} readOnly spellCheck={false} value={value} placeholder={t.resultPlaceholder} />
    </div>
  );
}

export type Indent = '2' | '4' | 'tab';
export const indentValue = (i: Indent): number | 'tab' => (i === 'tab' ? 'tab' : Number(i));

export function IndentSelect({ value, onChange }: { value: Indent; onChange: (v: Indent) => void }) {
  const { t } = useFormatterI18n();
  return (
    <label className="fmt-sel-label">
      <span>{t.indentLabel}</span>
      <span className="sel-wrap">
        <select className="sel fmt-sel" value={value} onChange={(e) => onChange(e.target.value as Indent)}>
          <option value="2">{t.indent2Spaces}</option>
          <option value="4">{t.indent4Spaces}</option>
          <option value="tab">{t.indentTab}</option>
        </select>
      </span>
    </label>
  );
}

export function IconActions({ onSample, onClear, canClear = true }: { onSample?: () => void; onClear?: () => void; canClear?: boolean }) {
  const { t } = useFormatterI18n();
  return (
    <div className="fmt-icons">
      {onSample && (
        <button type="button" className="btn fmt-icon-btn" onClick={onSample} title={t.exampleBtn} aria-label={t.exampleBtn}>
          <FileCode2 size={15} />
        </button>
      )}
      {onClear && (
        <button type="button" className="btn fmt-icon-btn" disabled={!canClear} onClick={onClear} title={t.clearBtn} aria-label={t.clearBtn}>
          <Eraser size={15} />
        </button>
      )}
    </div>
  );
}

export function useStatus() {
  const [s, set] = useState<Status>(null);
  return { s, ok: (msg: string) => set({ ok: true, msg }), err: (msg: string) => set({ ok: false, msg }), clear: () => set(null) };
}

export function Group({ children }: { children: ReactNode }) { return <div className="toolbar">{children}</div>; }
