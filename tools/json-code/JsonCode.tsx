'use client';
import { useMemo, useState } from 'react';
import { Copy, Sparkles, Trash2 } from 'lucide-react';
import Sel from '@/components/Sel';
import { useApp } from '@/lib/context';
import { defaultOptions, generate, LANGS, type Lang, type Options, type Output } from './lib/gen';
import { copyText } from '../formatter/ui';
import { jsonCodeDict } from './i18n';

const SAMPLE = JSON.stringify({
  id: 1, userName: 'budi', email: 'budi@contoh.co.id', saldo: 1250000.5, aktif: true, dibuat: '2026-11-20T10:30:00Z', lahir: '1990-05-01',
  alamat: { jalan: 'Jl. Merdeka 1', kota: 'Jakarta', geo: { lat: -6.2, lng: 106.8 } }, tags: ['dev', 'admin'],
  pesanan: [{ orderId: 9007199254740, total: 150000, catatan: null, items: [{ sku: 'A1', qty: 2 }] }, { orderId: 2, total: 99000.5, kupon: 'HEMAT', items: [] }],
}, null, 2);

function Unit({ name, code, copyLabel, copiedLabel }: { name: string; code: string; copyLabel: string; copiedLabel: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="pane" style={{ marginTop: 10 }}>
      <span>{name} <button type="button" className="link-btn" onClick={async () => { setDone(await copyText(code)); setTimeout(() => setDone(false), 1200); }}><Copy size={14} /> {done ? copiedLabel : copyLabel}</button></span>
      <pre className="jc-code" aria-label={`Kode ${name}`}>{code}</pre>
    </div>
  );
}

export default function JsonCode() {
  const { lang } = useApp();
  const d = jsonCodeDict[lang];

  const [json, setJson] = useState('');
  const [o, setO] = useState<Options>(defaultOptions);
  const [copied, setCopied] = useState(false);
  const set = <K extends keyof Options>(k: K, v: Options[K]) => setO((p) => ({ ...p, [k]: v }));

  const { out, err } = useMemo<{ out: Output | null; err: string }>(() => {
    if (!json.trim()) return { out: null, err: '' };
    try { return { out: generate(json, o), err: '' }; } catch (e) { return { out: null, err: e instanceof Error ? e.message : String(e) }; }
  }, [json, o]);

  const java = o.lang === 'java';
  return (
    <div>
      <div className="opt-row">
        <div className="opt-panel">
          <div className="opt-grid">
            <label className="field">{d.langLabel}
              <Sel value={o.lang} onChange={(e) => set('lang', e.target.value as Lang)}>{LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</Sel>
            </label>
            <label className="field">{d.rootClass}<input className="input" value={o.rootName} onChange={(e) => set('rootName', e.target.value)} aria-label={d.rootClassAria} /></label>
            {(java || o.lang === 'kotlin' || o.lang === 'csharp') && <label className="field">{d.packageOrNamespace(o.lang === 'csharp')}<input className="input" value={o.pkg} onChange={(e) => set('pkg', e.target.value)} aria-label="Package" /></label>}
            {o.lang !== 'jsonschema' && (
              <>
                {java && (
                  <label className="field">{d.styleLabel}
                    <Sel value={o.javaStyle} onChange={(e) => set('javaStyle', e.target.value as Options['javaStyle'])}>
                      <option value="lombok">{d.javaStyles.lombok}</option>
                      <option value="record">{d.javaStyles.record}</option>
                      <option value="plain">{d.javaStyles.plain}</option>
                    </Sel>
                  </label>
                )}
                {o.lang === 'python' && (
                  <label className="field">{d.styleLabel}
                    <Sel value={o.pyStyle} onChange={(e) => set('pyStyle', e.target.value as Options['pyStyle'])}>
                      <option value="dataclass">{d.pythonStyles.dataclass}</option>
                      <option value="pydantic">{d.pythonStyles.pydantic}</option>
                    </Sel>
                  </label>
                )}
                <label className="field">{d.naming}
                  <Sel value={o.naming} onChange={(e) => set('naming', e.target.value as Options['naming'])}>
                    <option value="auto">{d.namingOptions.auto}</option>
                    <option value="camel">{d.namingOptions.camel}</option>
                    <option value="snake">{d.namingOptions.snake}</option>
                    <option value="keep">{d.namingOptions.keep}</option>
                  </Sel>
                </label>
                <label className="field">{d.intType}
                  <Sel value={o.intType} onChange={(e) => set('intType', e.target.value as Options['intType'])}>
                    <option value="auto">{d.intOptions.auto}</option>
                    <option value="int">{d.intOptions.int}</option>
                    <option value="long">{d.intOptions.long}</option>
                  </Sel>
                </label>
                <label className="field">{d.decimalType}
                  <Sel value={o.decimalType} onChange={(e) => set('decimalType', e.target.value as Options['decimalType'])}>
                    <option value="double">{d.decimalOptions.double}</option>
                    <option value="bigdecimal">{d.decimalOptions.bigdecimal}</option>
                  </Sel>
                </label>
                {java && <label className="inline opt-tog"><input type="checkbox" checked={o.javaInner} onChange={(e) => set('javaInner', e.target.checked)} /> {d.innerStaticClass}</label>}
                {java && <label className="inline opt-tog"><input type="checkbox" checked={o.javaOptional} onChange={(e) => set('javaOptional', e.target.checked)} /> {d.javaOptional}</label>}
                {o.lang === 'ts' && <label className="inline opt-tog"><input type="checkbox" checked={o.zod} onChange={(e) => set('zod', e.target.checked)} /> {d.zodSchema}</label>}
                <label className="inline opt-tog"><input type="checkbox" checked={o.dates} onChange={(e) => set('dates', e.target.checked)} /> {d.detectDates}</label>
              </>
            )}
          </div>
        </div>
        <div className="opt-actions">
          <button type="button" className="btn" aria-label={d.exampleBtn} title={d.exampleBtn} onClick={() => setJson(SAMPLE)}><Sparkles size={16} /></button>
          <button type="button" className="btn" aria-label={d.clearBtn} title={d.clearBtn} onClick={() => setJson('')}><Trash2 size={16} /></button>
        </div>
      </div>
      <div className="panes">
        <div className="pane"><span>{d.sampleJsonLabel}</span><textarea className="editor" aria-label={d.sampleJsonLabel} spellCheck={false} value={json} onChange={(e) => setJson(e.target.value)} placeholder={d.sampleJsonPlaceholder} /></div>
        <div className="pane">
          <span>{d.outputLabel} {out && <button type="button" className="link-btn" onClick={async () => { setCopied(await copyText(out.full)); setTimeout(() => setCopied(false), 1200); }}><Copy size={14} /> {copied ? d.copied : d.copyAll}</button>}</span>
          {err && <p className="status err" role="alert" style={{ marginTop: 0 }}>{err}</p>}
          {!err && !out && <div className="editor text-mut" style={{ minHeight: 360 }}>{d.emptyOutput}</div>}
          {out && (java && !o.javaInner ? <div>{out.units.map((u) => <Unit key={u.name} name={`${u.name}.java`} code={u.code} copyLabel={d.copyClass} copiedLabel={d.copied} />)}</div> : o.lang === 'jsonschema' || out.units.length === 1 ? <pre className="jc-code" aria-label={d.outputLabel}>{out.full}</pre> : <div>{out.header && <pre className="jc-code" aria-label="Header">{out.header.trimEnd()}</pre>}{out.units.map((u) => <Unit key={u.name} name={u.name} code={u.code} copyLabel={d.copyClass} copiedLabel={d.copied} />)}</div>)}
        </div>
      </div>
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}
