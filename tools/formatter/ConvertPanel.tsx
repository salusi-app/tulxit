'use client';
import { useEffect, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { FORMATS, convert, type Fmt } from './lib/convert';
import { IconActions, IndentSelect, InPane, OutPane, indentValue, type Indent } from './ui';
import { useFormatterI18n } from './i18n';

const SAMPLES: Record<Fmt, string> = {
  json: '{"app":{"nama":"Tulxit","port":8080,"tags":["a","b"],"aktif":true}}',
  yaml: 'app:\n  nama: Tulxit\n  port: 8080\n  tags:\n    - a\n    - b\n  aktif: true',
  xml: '<app>\n  <nama>Tulxit</nama>\n  <port>8080</port>\n  <tags>a</tags>\n  <tags>b</tags>\n</app>',
  csv: 'id,nama,aktif\n1,"Budi, S.",true\n2,Ani,false',
  properties: 'app.nama=Tulxit\napp.port=8080\napp.tags[0]=a\napp.tags[1]=b',
  env: '# gunakan __ untuk objek bersarang\nDB__HOST=localhost\nDB__PORT=5432\nAPP_NAME="Tulxit Dev"\nDEBUG=true',
  toml: '[app]\nnama = "Tulxit"\nport = 8080\ntags = ["a", "b"]\naktif = true\n\n[[server]]\nhost = "a.example.com"\n\n[[server]]\nhost = "b.example.com"',
};

export default function ConvertPanel() {
  const { t } = useFormatterI18n();
  const [from, setFrom] = useState<Fmt>('json');
  const [to, setTo] = useState<Fmt>('yaml');
  const [input, setInput] = useState('');
  const [indent, setIndent] = useState<Indent>('2');
  const [infer, setInfer] = useState(true);
  const [delim, setDelim] = useState('auto');
  const [out, setOut] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    let dead = false;
    if (!input.trim()) { setOut(''); setErr(''); return; }
    const tId = setTimeout(async () => {
      try {
        const d = delim === 'auto' ? undefined : delim === 'tab' ? '\t' : delim;
        const r = await convert(from, to, input, { infer, indent: indentValue(indent), csvDelimiter: d });
        if (!dead) { setOut(r); setErr(''); }
      } catch (e) { if (!dead) { setOut(''); setErr(e instanceof Error ? e.message : String(e)); } }
    }, 200);
    return () => { dead = true; clearTimeout(tId); };
  }, [input, from, to, indent, infer, delim]);

  const sel = (v: Fmt, set: (f: Fmt) => void, label: string) => (
    <label className="fmt-sel-label">
      <span>{label}</span>
      <span className="sel-wrap">
        <select className="sel fmt-sel" value={v} onChange={(e) => set(e.target.value as Fmt)}>
          {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
        </select>
      </span>
    </label>
  );

  return (
    <div>
      <div className="fmt-bar">
        {sel(from, setFrom, t.fromLabel)}
        <button type="button" className="btn fmt-icon-btn" aria-label={t.swapDirAria} title={t.swapDirAria} onClick={() => { setFrom(to); setTo(from); if (out) setInput(out); }}><ArrowLeftRight size={15} /></button>
        {sel(to, setTo, t.toLabel)}
        <IndentSelect value={indent} onChange={setIndent} />
        <label className="chk fmt-chip"><input type="checkbox" checked={infer} onChange={(e) => setInfer(e.target.checked)} /> {t.inferTypesLabel}</label>
        {(from === 'csv' || to === 'csv') && (
          <label className="fmt-sel-label">
            <span>{t.csvDelimLabel}</span>
            <span className="sel-wrap">
              <select className="sel fmt-sel" value={delim} onChange={(e) => setDelim(e.target.value)}>
                <option value="auto">{t.delimAuto}</option>
                <option value=",">{t.delimComma}</option>
                <option value=";">{t.delimSemicolon}</option>
                <option value="tab">{t.delimTab}</option>
                <option value="|">{t.delimPipe}</option>
              </select>
            </span>
          </label>
        )}
        <span className="grow" />
        <IconActions
          onSample={() => setInput(SAMPLES[from])}
          onClear={() => { setInput(''); setOut(''); setErr(''); }}
          canClear={Boolean(input || out)}
        />
      </div>
      <div className="panes">
        <InPane label={`${t.inputLabel} (${FORMATS.find((f) => f.id === from)!.label})`} value={input} onChange={setInput} />
        <OutPane label={`${t.resultLabel} (${FORMATS.find((f) => f.id === to)!.label})`} value={out} />
      </div>
      {err && <p className="status err" role="alert">{err}</p>}
      <p className="text-mut small">{t.convertNote}</p>
    </div>
  );
}
