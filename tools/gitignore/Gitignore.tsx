'use client';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Copy, Download, Trash2, X } from 'lucide-react';
import DetailNote from '@/components/DetailNote';
import { useApp } from '@/lib/context';
import { downloadText } from '@/lib/imgexport';
import { StatusLine, copyText, useStatus } from '../formatter/ui';
import { BY_ID, generate, normalizeSelection, suggest } from './lib/gitignore';
import { PRESETS } from './lib/templates';
import { gitignoreDict } from './i18n';

const KEY = 'tulxit:gitignore';
const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

export default function Gitignore() {
  const { lang } = useApp();
  const d = gitignoreDict[lang];
  const st = useStatus();
  const [sel, setSel] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const quiet = useRef(false);
  const listId = useId();
  const optId = (id: string) => `${listId}-${id}`;

  // Pilihan terakhir diingat di perangkat ini (localStorage), dibaca setelah mount agar HTML statis tetap cocok.
  useEffect(() => {
    try { setSel(normalizeSelection(JSON.parse(store.get(KEY) ?? '[]'))); } catch { /* abaikan data rusak */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) store.set(KEY, JSON.stringify(sel)); }, [sel, loaded]);

  const options = useMemo(() => suggest(q, sel), [q, sel]);
  const out = useMemo(() => generate(sel), [sel]);
  const lines = out ? out.trimEnd().split('\n').length : 0;
  const activeOpt = open ? options[Math.min(active, options.length - 1)] : undefined;

  useEffect(() => { if (activeOpt) document.getElementById(optId(activeOpt.id))?.scrollIntoView({ block: 'nearest' }); }); // eslint-disable-line react-hooks/exhaustive-deps

  // Daftar ditutup setelah memilih supaya tidak menutupi preset dan hasil; mengetik, ArrowDown, atau klik kotak membukanya lagi.
  // Mengembalikan fokus ke input tanpa membuka daftar (fokus dari pengguna tetap membukanya).
  const focusQuiet = () => { quiet.current = true; inputRef.current?.focus(); quiet.current = false; };
  const add = (id: string) => { setSel((s) => (s.includes(id) ? s : [...s, id])); setQ(''); setActive(0); setOpen(false); focusQuiet(); };
  const remove = (id: string) => setSel((s) => s.filter((x) => x !== id));
  const applyPreset = (ids: string[]) => setSel((s) => normalizeSelection([...s, ...ids]));

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    const n = options.length;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) { setOpen(true); setActive(0); } else if (n) setActive((a) => (a + 1) % n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!open) { setOpen(true); setActive(Math.max(0, n - 1)); } else if (n) setActive((a) => (a - 1 + n) % n); }
    else if (e.key === 'Enter') { if (open && activeOpt) { e.preventDefault(); add(activeOpt.id); } }
    else if (e.key === 'Escape') { if (open) { e.preventDefault(); setOpen(false); } }
    else if (e.key === 'Backspace' && !q && sel.length) setSel((s) => s.slice(0, -1));
  }

  async function copy() { st.clear(); if (out) { const ok = await copyText(out); if (ok) st.ok(d.copied); else st.err(d.copyFailed); } }
  function download() { if (out) { downloadText('.gitignore', out, 'text/plain;charset=utf-8'); st.ok(d.downloaded); } }

  return (
    <div>
      {/* Catatan tool tampil di sidebar kanan (panel Detail) */}
      <DetailNote>{d.note}</DetailNote>
      <DetailNote>{d.orderNote}</DetailNote>

      <div className="toolbar" style={{ alignItems: 'flex-start', marginBottom: 8 }}>
        <div className="gi-wrap">
          <div className="gi-box" onClick={() => { inputRef.current?.focus(); setOpen(true); }}>
            {sel.length > 0 && (
              <ul className="gi-chips" aria-label={d.selectedAria}>
                {sel.map((id) => (
                  <li key={id} className="gi-chip">{BY_ID.get(id)?.name}
                    <button type="button" aria-label={d.removeAria(BY_ID.get(id)?.name ?? id)} title={d.removeAria(BY_ID.get(id)?.name ?? id)} onClick={(e) => { e.stopPropagation(); remove(id); setOpen(false); focusQuiet(); }}><X size={12} /></button>
                  </li>
                ))}
              </ul>
            )}
            <input
              ref={inputRef} className="gi-input" role="combobox" aria-label={d.pickerLabel} aria-autocomplete="list" aria-expanded={open} aria-controls={listId}
              aria-activedescendant={activeOpt ? optId(activeOpt.id) : undefined} autoComplete="off" spellCheck={false}
              value={q} placeholder={sel.length ? '' : d.placeholder}
              onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
              onFocus={() => { if (!quiet.current) setOpen(true); }} onBlur={() => setOpen(false)} onKeyDown={onKeyDown}
            />
          </div>
          {open && (
            <ul id={listId} role="listbox" aria-label={d.pickerLabel} className="gi-list" onMouseDown={(e) => e.preventDefault()}>
              {options.length === 0 && <li role="presentation" className="gi-empty">{d.noMatch(q)}</li>}
              {options.map((t, i) => (
                <li key={t.id} id={optId(t.id)} role="option" aria-selected={activeOpt?.id === t.id} className="gi-opt" onMouseEnter={() => setActive(i)} onClick={() => add(t.id)}>
                  <span>{t.name}{t.hint && <small className="gi-hint">{t.hint}</small>}</span><small>{d.groups[t.group]}</small>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="button" className="btn" aria-label={d.clearAria} title={d.clearAria} disabled={!sel.length} onClick={() => { setSel([]); setOpen(false); focusQuiet(); }}><Trash2 size={16} /></button>
      </div>

      <div className="gi-presets">
        <span className="text-mut small">{d.presetsLabel}</span>
        {PRESETS.map((p) => <button key={p.id} type="button" className="btn gi-preset" onClick={() => applyPreset(p.ids)}>{p.name}</button>)}
      </div>

      <div className="pane gi-out">
        <span>
          <span>{d.outputLabel}{out && <span className="text-mut"> · {d.stats(sel.length, lines)}</span>}</span>
          <span style={{ display: 'inline-flex', gap: 14 }}>
            <button type="button" className="link-btn" disabled={!out} onClick={copy}><Copy size={14} /> {d.copyBtn}</button>
            <button type="button" className="link-btn" disabled={!out} onClick={download}><Download size={14} /> {d.downloadBtn}</button>
          </span>
        </span>
        <textarea className="editor mono" aria-label={d.outputLabel} readOnly spellCheck={false} value={out} placeholder={d.outputPlaceholder} />
      </div>
      <StatusLine s={st.s} />
    </div>
  );
}
