'use client';
import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Tabs from '@/components/Tabs';
import { useApp } from '@/lib/context';
import { ENCODE_MODES, buildUrl, decode, encode, hasBadEscapes, parseUrl, rowsFromUrl, type EncodeMode, type ParsedUrl, type Row } from './lib/url';
import { HEADERS, METHODS, MIMES, STATUS } from './lib/http-data';
import { OutPane, copyText } from '../formatter/ui';
import { urlDict } from './i18n';
import { CidrPanel, PortsPanel } from './Network';

type Tab = 'parse' | 'encode' | 'query' | 'sheet' | 'cidr' | 'ports';
const SAMPLE = 'https://user:pass@contoh.id:8443/produk/baju%20koko?warna=putih&ukuran=L&ukuran=XL&q=nasi+goreng#ulasan';

function Parse() {
  const { lang } = useApp();
  const d = urlDict[lang].parse;
  const [input, setInput] = useState('');
  const { p, err } = useMemo<{ p: ParsedUrl | null; err: string }>(() => {
    if (!input.trim()) return { p: null, err: '' };
    try { return { p: parseUrl(input), err: '' }; }
    catch (e) { return { p: null, err: e instanceof Error ? e.message : String(e) }; }
  }, [input]);

  return (
    <div>
      <label className="field">{d.urlLabel}
        <input className="input mono" spellCheck={false} aria-label={d.urlLabel} value={input} onChange={(e) => setInput(e.target.value)} placeholder={d.urlPlaceholder} />
      </label>
      <div className="toolbar" style={{ marginTop: 8 }}>
        <button type="button" className="btn" onClick={() => setInput(SAMPLE)}>{d.exampleBtn}</button>
      </div>
      {err && <p className="status err" role="alert">{err}</p>}
      {p && (
        <>
          {p.warnings.map((w, i) => <p key={i} className="warn" role="status">{w}</p>)}
          <div className="tw" style={{ marginTop: 8 }}>
            <table>
              <tbody>
                {([
                  [d.scheme, p.protocol],
                  [d.username, p.username || '—'],
                  [d.password, p.password ? '•'.repeat(Math.min(p.password.length, 12)) + ` ${d.hidden}` : '—'],
                  [d.host, p.hostname],
                  [d.port, p.port || d.defaultPort],
                  [d.origin, p.origin],
                  [d.path, p.pathname],
                  [d.query, p.search || '—'],
                  [d.fragment, p.hash || '—'],
                ] as [string, string][]).map(([k, v]) => (
                  <tr key={k}>
                    <td style={{ width: 130 }}><b>{k}</b></td>
                    <td className="mono">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {p.segments.length > 0 && (
            <p className="small"><b>{d.segments}</b> {p.segments.map((s, i) => <code key={i} style={{ marginRight: 6 }}>{s}</code>)}</p>
          )}
          {p.params.length > 0 && (
            <div className="tw" style={{ marginTop: 8 }}>
              <table>
                <thead><tr><th>{d.colIndex}</th><th>{d.colParam}</th><th>{d.colValue}</th></tr></thead>
                <tbody>
                  {p.params.map(([k, v], i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td className="mono">{k}</td>
                      <td className="mono">{v === '' ? <i className="text-mut">{d.empty}</i> : v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function EncodeDecode() {
  const { lang } = useApp();
  const d = urlDict[lang].encode;

  const [text, setText] = useState('');
  const [mode, setMode] = useState<EncodeMode>('component');
  const [dir, setDir] = useState<'encode' | 'decode'>('encode');
  const [form, setForm] = useState(false);
  const [levels, setLevels] = useState(1);

  const r = useMemo(() => {
    if (!text) return { out: '', note: '', err: '' };
    try {
      if (dir === 'encode') return { out: encode(text, mode), note: '', err: '' };
      const res = decode(text, form, levels);
      return { out: res.value, note: d.decodedNote(res.passes, hasBadEscapes(res.value)), err: '' };
    } catch (e) {
      return { out: '', note: '', err: e instanceof Error ? e.message : String(e) };
    }
  }, [text, mode, dir, form, levels, d]);

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <Tabs tabs={[{ id: 'encode' as const, label: d.tabs.encode }, { id: 'decode' as const, label: d.tabs.decode }]} value={dir} onChange={setDir} />
        {dir === 'encode' ? (
          <label className="inline">{d.mode}
            <select value={mode} onChange={(e) => setMode(e.target.value as EncodeMode)}>
              {ENCODE_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
        ) : (
          <>
            <label className="chk"><input type="checkbox" checked={form} onChange={(e) => setForm(e.target.checked)} /> {d.plusSpace}</label>
            <label className="inline">{d.maxLayers}
              <input className="input narrow" type="number" min={1} max={10} value={levels} onChange={(e) => setLevels(Math.min(10, Math.max(1, Number(e.target.value) || 1)))} aria-label={d.maxLayersAria} />
            </label>
          </>
        )}
      </div>
      {dir === 'encode' && <p className="text-mut small">{ENCODE_MODES.find((m) => m.id === mode)?.hint}</p>}
      <div className="panes">
        <div className="pane"><span>{d.input}</span><textarea className="editor small-editor" aria-label={d.input} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} /></div>
        <OutPane label={d.output} value={r.out} />
      </div>
      {r.err && <p className="status err" role="alert">{r.err}</p>}
      {r.note && <p className="text-mut small" role="status">{r.note}</p>}
    </div>
  );
}

function Query() {
  const { lang } = useApp();
  const d = urlDict[lang].query;

  const [url, setUrl] = useState('https://api.contoh.id/cari?q=nasi goreng&kota=Jakarta Barat');
  const [space, setSpace] = useState<'percent' | 'plus'>('percent');
  const init = useMemo(() => rowsFromUrl(url), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [base, setBase] = useState(init.base);
  const [rows, setRows] = useState<Row[]>(init.rows);
  const [hash, setHash] = useState(init.hash);
  const out = useMemo(() => buildUrl(base, rows, { space, hash }), [base, rows, space, hash]);
  const upd = (i: number, k: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...k } : r)));

  return (
    <div>
      <label className="field">{d.pastePrompt}
        <input className="input mono" aria-label={d.pasteAria} value={url} onChange={(e) => { setUrl(e.target.value); const x = rowsFromUrl(e.target.value); setBase(x.base); setRows(x.rows); setHash(x.hash); }} />
      </label>
      <div className="stack" style={{ marginTop: 12, maxWidth: 'none' }}>
        <label className="field">{d.baseUrl}<input className="input mono" aria-label={d.baseUrlAria} value={base} onChange={(e) => setBase(e.target.value)} /></label>
        {rows.map((r, i) => (
          <div key={i} className="form-row" style={{ gap: 8 }}>
            <input type="checkbox" aria-label={d.enableAria(i + 1)} checked={r.on} onChange={(e) => upd(i, { on: e.target.checked })} />
            <input className="input mono" style={{ width: 200 }} aria-label={d.keyAria(i + 1)} placeholder={d.keyPlaceholder} value={r.key} onChange={(e) => upd(i, { key: e.target.value })} />
            <input className="input mono" style={{ flex: 1, minWidth: 180 }} aria-label={d.valAria(i + 1)} placeholder={d.valPlaceholder} value={r.value} onChange={(e) => upd(i, { value: e.target.value })} />
            <button type="button" className="btn" aria-label={d.delAria(i + 1)} onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
          </div>
        ))}
        <div className="form-row">
          <button type="button" className="btn fit" onClick={() => setRows([...rows, { key: '', value: '', on: true }])}><Plus size={14} /> {d.addParam}</button>
          <label className="inline">{d.spaceBecomes}<select value={space} onChange={(e) => setSpace(e.target.value as 'percent' | 'plus')}><option value="percent">%20</option><option value="plus">+</option></select></label>
        </div>
      </div>
      <div style={{ marginTop: 12 }}><OutPane label={d.outputLabel} value={out} /></div>
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}

type Sheet = 'status' | 'header' | 'mime' | 'method';
function CheatSheet() {
  const { lang } = useApp();
  const d = urlDict[lang].sheet;

  const [s, setS] = useState<Sheet>('status');
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState('');
  const k = q.trim().toLowerCase();
  const has = (...f: string[]) => !k || f.some((x) => x.toLowerCase().includes(k));
  const cp = async (t: string) => { await copyText(t); setCopied(t); setTimeout(() => setCopied(''), 1000); };

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <Tabs tabs={[{ id: 'status' as Sheet, label: d.tabs.status }, { id: 'header' as Sheet, label: d.tabs.header }, { id: 'mime' as Sheet, label: d.tabs.mime }, { id: 'method' as Sheet, label: d.tabs.method }]} value={s} onChange={setS} />
        <input className="input" style={{ width: 240 }} aria-label={d.searchAria} placeholder={d.searchPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="tw">
        {s === 'status' && (
          <table>
            <thead><tr><th>{d.colCode}</th><th>{d.colName}</th><th>{d.colMeaning}</th></tr></thead>
            <tbody>
              {STATUS.filter((x) => has(String(x.code), x.name, x.desc, x.tip ?? '')).map((x) => (
                <tr key={x.code}>
                  <td><b>{x.code}</b></td>
                  <td>{x.name}</td>
                  <td>{x.desc}{x.tip && <div className="text-mut small">{d.tips} {x.tip}</div>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {s === 'header' && (
          <table>
            <thead><tr><th>{d.colHeader}</th><th>{d.colKind}</th><th>{d.colFunction}</th></tr></thead>
            <tbody>
              {HEADERS.filter((x) => has(x.name, x.desc, x.kind)).map((x) => (
                <tr key={x.name}>
                  <td className="mono"><b>{x.name}</b></td>
                  <td>{x.kind === 'both' ? d.kindBoth : x.kind === 'request' ? d.kindReq : d.kindRes}</td>
                  <td>{x.desc}{x.example && <div className="mono small">{x.example} <button type="button" className="link-btn" onClick={() => cp(x.example!)}>{copied === x.example ? d.copied : d.copy}</button></div>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {s === 'mime' && (
          <table>
            <thead><tr><th>{d.colMime}</th><th>{d.colExt}</th><th>{d.colDesc}</th></tr></thead>
            <tbody>
              {MIMES.filter((x) => has(x.type, x.ext, x.desc)).map((x) => (
                <tr key={x.type}>
                  <td className="mono">{x.type} <button type="button" className="link-btn" onClick={() => cp(x.type)}>{copied === x.type ? d.copied : d.copy}</button></td>
                  <td className="mono">{x.ext}</td>
                  <td>{x.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {s === 'method' && (
          <table>
            <thead><tr><th>{d.colMethod}</th><th>{d.colSafe}</th><th>{d.colIdempotent}</th><th>{d.colBody}</th><th>{d.colFunction}</th></tr></thead>
            <tbody>
              {METHODS.filter((x) => has(x.name, x.desc)).map((x) => (
                <tr key={x.name}>
                  <td><b>{x.name}</b></td>
                  <td>{x.safe ? d.yes : d.no}</td>
                  <td>{x.idempotent ? d.yes : d.no}</td>
                  <td>{x.body}</td>
                  <td>{x.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}

export default function Url() {
  const { lang } = useApp();
  const d = urlDict[lang];
  const [tab, setTab] = useState<Tab>('parse');

  return (
    <div>
      <Tabs
        tabs={[
          { id: 'parse' as Tab, label: d.tabs.parse },
          { id: 'encode' as Tab, label: d.tabs.encode },
          { id: 'query' as Tab, label: d.tabs.query },
          { id: 'sheet' as Tab, label: d.tabs.sheet },
          { id: 'cidr' as Tab, label: d.tabs.cidr },
          { id: 'ports' as Tab, label: d.tabs.ports },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'parse' ? <Parse /> : tab === 'encode' ? <EncodeDecode /> : tab === 'query' ? <Query /> : tab === 'sheet' ? <CheatSheet /> : tab === 'cidr' ? <CidrPanel /> : <PortsPanel />}
    </div>
  );
}
