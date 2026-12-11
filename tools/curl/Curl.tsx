'use client';
import { useMemo, useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import Tabs from '@/components/Tabs';
import { useApp } from '@/lib/context';
import { buildCurl, detectShell, generateCode, parseCurl, TARGETS, type CurlForm, type FormField, type Shell, type Target } from './lib/curl';
import { OutPane, StatusLine, useStatus } from '../formatter/ui';
import { curlDict } from './i18n';

const SAMPLE = `curl 'https://api.example.com/v1/users?page=1' \\
  -X POST \\
  -H 'Content-Type: application/json' \\
  -H 'Authorization: Bearer eyJhbGciOi...' \\
  --data-raw '{"nama":"Budi","umur":30}' \\
  --compressed`;

function ToCode() {
  const { lang } = useApp();
  const d = curlDict[lang].toCode;
  const [input, setInput] = useState('');
  const [target, setTarget] = useState<Target>('fetch');
  const st = useStatus();

  const { out, notes, shell, err } = useMemo(() => {
    if (!input.trim()) return { out: '', notes: [] as string[], shell: '' as Shell | '', err: '' };
    try {
      const sh = detectShell(input);
      const r = parseCurl(input, sh);
      return { out: generateCode(r, target), notes: r.notes, shell: sh, err: '' };
    } catch (e) {
      return { out: '', notes: [], shell: '' as const, err: e instanceof Error ? e.message : String(e) };
    }
  }, [input, target]);

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <label className="inline">{d.langOrLib}
          <select value={target} onChange={(e) => setTarget(e.target.value as Target)}>{TARGETS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
        </label>
        {shell && <span className="badge">{d.detectedShell(shell)}</span>}
        <span className="grow" />
        <button type="button" className="btn" aria-label={d.exampleBtn} title={d.exampleBtn} onClick={() => setInput(SAMPLE)}><Sparkles size={16} /></button>
        <button type="button" className="btn" aria-label={d.clearBtn} title={d.clearBtn} onClick={() => setInput('')}><Trash2 size={16} /></button>
      </div>
      <div className="panes">
        <div className="pane"><span>{d.inputLabel}</span><textarea className="editor" aria-label={d.inputLabel} spellCheck={false} value={input} onChange={(e) => setInput(e.target.value)} placeholder={d.inputPlaceholder} /></div>
        <OutPane label={d.outputLabel} value={out} onCopied={(ok) => (ok ? st.ok(d.copied) : st.err(d.copyFailed))} />
      </div>
      {err && <p className="status err" role="alert">{err}</p>}
      {notes.map((n, i) => <p key={i} className="warn" style={{ marginTop: 8 }}>{n}</p>)}
      <StatusLine s={st.s} />
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}

function FromForm() {
  const { lang } = useApp();
  const d = curlDict[lang].fromForm;

  const [method, setMethod] = useState('POST');
  const [url, setUrl] = useState('https://api.example.com/v1/users');
  const [headers, setHeaders] = useState<[string, string][]>([['Content-Type', 'application/json']]);
  const [body, setBody] = useState('{"nama":"Budi"}');
  const [multipart, setMultipart] = useState(false);
  const [fields, setFields] = useState<FormField[]>([{ name: 'nama', value: 'Budi' }]);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [flags, setFlags] = useState({ insecure: false, follow: false, compressed: false });
  const [shell, setShell] = useState<Shell>('bash');

  const { out, err } = useMemo(() => {
    const f: CurlForm = { method, url, headers: headers.filter(([k]) => k.trim()), body: multipart ? undefined : body, form: multipart ? fields.filter((x) => x.name.trim()) : undefined, auth: user ? { user, pass } : undefined, ...flags };
    try { return { out: buildCurl(f, shell), err: '' }; } catch (e) { return { out: '', err: e instanceof Error ? e.message : String(e) }; }
  }, [method, url, headers, body, multipart, fields, user, pass, flags, shell]);

  const setH = (i: number, j: 0 | 1, v: string) => setHeaders(headers.map((h, k) => (k === i ? (j === 0 ? [v, h[1]] : [h[0], v]) : h) as [string, string]));

  return (
    <div>
      <div className="form-row" style={{ marginBottom: 12 }}>
        <label className="field" style={{ width: 130 }}>{d.method}<select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>{['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="field grow" style={{ flex: 1, minWidth: 260 }}>{d.url}<input className="input mono" aria-label={d.url} value={url} onChange={(e) => setUrl(e.target.value)} /></label>
      </div>
      <div className="stack" style={{ maxWidth: 'none' }}>
        <b className="small">{d.headersTitle}</b>
        {headers.map(([k, v], i) => (
          <div key={i} className="form-row" style={{ gap: 8 }}>
            <input className="input mono" style={{ width: 220 }} aria-label={d.headerNameAria(i + 1)} placeholder={d.headerNamePlaceholder} value={k} onChange={(e) => setH(i, 0, e.target.value)} />
            <input className="input mono" style={{ flex: 1, minWidth: 200 }} aria-label={d.headerValAria(i + 1)} placeholder={d.headerValPlaceholder} value={v} onChange={(e) => setH(i, 1, e.target.value)} />
            <button type="button" className="btn" aria-label={d.delHeaderAria(i + 1)} onClick={() => setHeaders(headers.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
          </div>
        ))}
        <button type="button" className="btn fit" onClick={() => setHeaders([...headers, ['', '']])}><Plus size={14} /> {d.addHeader}</button>

        <label className="chk"><input type="checkbox" checked={multipart} onChange={(e) => setMultipart(e.target.checked)} /> {d.multipartCheckbox}</label>
        {!multipart ? (
          <label className="field">{d.bodyLabel}<textarea className="editor small-editor" aria-label={d.bodyLabel} spellCheck={false} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        ) : (
          <>
            {fields.map((f, i) => (
              <div key={i} className="form-row" style={{ gap: 8 }}>
                <input className="input mono" style={{ width: 160 }} aria-label={d.fieldNameAria(i + 1)} placeholder={d.fieldNamePlaceholder} value={f.name} onChange={(e) => setFields(fields.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                <input className="input mono" style={{ flex: 1, minWidth: 200 }} aria-label={d.fieldValAria(i + 1)} placeholder={d.fieldValPlaceholder(!!f.file)} value={f.value} onChange={(e) => setFields(fields.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} />
                <label className="chk"><input type="checkbox" checked={!!f.file} onChange={(e) => setFields(fields.map((x, k) => (k === i ? { ...x, file: e.target.checked } : x)))} /> {d.fileCheckbox}</label>
                <button type="button" className="btn" aria-label={d.delFieldAria(i + 1)} onClick={() => setFields(fields.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
              </div>
            ))}
            <button type="button" className="btn fit" onClick={() => setFields([...fields, { name: '', value: '' }])}><Plus size={14} /> {d.addField}</button>
          </>
        )}
        <div className="form-row">
          <label className="inline">{d.basicAuth}<input className="input" style={{ width: 140 }} aria-label={d.userAria} placeholder={d.userPlaceholder} value={user} onChange={(e) => setUser(e.target.value)} /><input className="input" style={{ width: 140 }} aria-label={d.passAria} placeholder={d.passPlaceholder} type="password" value={pass} onChange={(e) => setPass(e.target.value)} /></label>
          <label className="chk"><input type="checkbox" checked={flags.follow} onChange={(e) => setFlags({ ...flags, follow: e.target.checked })} /> {d.followRedirects}</label>
          <label className="chk"><input type="checkbox" checked={flags.compressed} onChange={(e) => setFlags({ ...flags, compressed: e.target.checked })} /> {d.compressed}</label>
          <label className="chk"><input type="checkbox" checked={flags.insecure} onChange={(e) => setFlags({ ...flags, insecure: e.target.checked })} /> {d.insecure}</label>
          <label className="inline">{d.shell}<select value={shell} onChange={(e) => setShell(e.target.value as Shell)}><option value="bash">bash / sh</option><option value="cmd">Windows cmd</option></select></label>
        </div>
      </div>
      {err && <p className="status err" role="alert">{err}</p>}
      <div style={{ marginTop: 12 }}><OutPane label={d.outLabel} value={out} /></div>
    </div>
  );
}

export default function Curl() {
  const { lang } = useApp();
  const d = curlDict[lang];
  const [tab, setTab] = useState<'code' | 'form'>('code');

  return (
    <div>
      <Tabs
        tabs={[
          { id: 'code' as const, label: d.tabs.code },
          { id: 'form' as const, label: d.tabs.form },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'code' ? <ToCode /> : <FromForm />}
    </div>
  );
}
