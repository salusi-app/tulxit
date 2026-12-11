'use client';
import { useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import Tabs from '@/components/Tabs';
import { useApp } from '@/lib/context';
import { ID_KINDS, NANO_DEFAULT, generateIds, inspectId, type IdKind } from './lib/ids';
import { OutPane, StatusLine, copyText, useStatus } from '../formatter/ui';
import { SETS, generatePassphrase, generatePassword, strength, type PwResult } from './lib/password';
import { FAKE_FIELDS, fakeRows, toCsv, toJson, toNdjson, toSql, type FakeField } from './lib/fake';
import { generatorDict } from './i18n';
import LoremPanel from './LoremPanel';

type Tab = 'id' | 'inspect' | 'password' | 'fake' | 'lorem';

function IdPanel() {
  const { lang } = useApp();
  const d = generatorDict[lang].id;

  const [kind, setKind] = useState<IdKind>('uuid-v4');
  const [count, setCount] = useState(10);
  const [upper, setUpper] = useState(false);
  const [noHyphen, setNoHyphen] = useState(false);
  const [nanoSize, setNanoSize] = useState(21);
  const [alphabet, setAlphabet] = useState(NANO_DEFAULT);
  const [out, setOut] = useState('');
  const st = useStatus();
  const isUuid = kind.startsWith('uuid');

  function run() {
    try {
      const ids = generateIds({ kind, count, upper, noHyphen, nanoSize, nanoAlphabet: alphabet });
      setOut(ids.join('\n'));
      st.ok(d.statusSuccess(ids.length));
    } catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }
  useEffect(run, []); // eslint-disable-line react-hooks/exhaustive-deps

  function download() {
    const url = URL.createObjectURL(new Blob([out + '\n'], { type: 'text/plain' }));
    const a = document.createElement('a'); a.href = url; a.download = `${kind}.txt`; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <label className="inline">{d.type}
          <select value={kind} onChange={(e) => setKind(e.target.value as IdKind)}>
            {ID_KINDS.map((k) => <option key={k.id} value={k.id}>{d.kinds[k.id] ?? k.label}</option>)}
          </select>
        </label>
        <label className="inline">{d.count}
          <input className="input narrow" type="number" min={1} max={1000} value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label={d.countAria} />
        </label>
        {isUuid && <label className="chk"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} /> {d.uppercase}</label>}
        {isUuid && <label className="chk"><input type="checkbox" checked={noHyphen} onChange={(e) => setNoHyphen(e.target.checked)} /> {d.noHyphen}</label>}
        {kind === 'nanoid' && <label className="inline">{d.length}<input className="input narrow" type="number" min={1} max={1024} value={nanoSize} onChange={(e) => setNanoSize(Number(e.target.value))} aria-label={d.lengthAria} /></label>}
        {kind === 'nanoid' && <label className="inline">{d.alphabet}<input className="input" style={{ width: 260 }} value={alphabet} onChange={(e) => setAlphabet(e.target.value)} aria-label={d.alphabetAria} /></label>}
        <span className="grow" />
        <button type="button" className="btn btn-primary" onClick={run}><RefreshCw size={16} /> {d.generate}</button>
        <button type="button" className="btn" disabled={!out} onClick={download}><Download size={16} /> {d.downloadTxt}</button>
      </div>
      <OutPane label={d.outLabel} value={out} onCopied={(ok) => (ok ? st.ok(d.copied) : st.err(d.copyFailed))} />
      <StatusLine s={st.s} />
      <p className="text-mut small">{d.footnotes[kind]}</p>
    </div>
  );
}

function InspectPanel() {
  const { lang } = useApp();
  const d = generatorDict[lang].inspect;

  const [input, setInput] = useState('01890a5d-ac96-774b-bcce-b302099a8057\n01ARZ3NDEKTSV4RRFFQ69G5FAV\n0ujtsYcgvSTl8PAuAdqWYSMnLOv\n550e8400-e29b-41d4-a716-446655440000');
  const rows = useMemo(() => input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 500).map((l) => ({ raw: l, r: inspectId(l) })), [input]);
  const local = (dt: Date) => dt.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', { dateStyle: 'medium', timeStyle: 'medium' });

  return (
    <div>
      <label className="field">{d.inputLabel}
        <textarea className="editor small-editor" spellCheck={false} aria-label={d.inputAria} value={input} onChange={(e) => setInput(e.target.value)} />
      </label>
      <div className="tw" style={{ marginTop: 12 }}>
        <table>
          <thead><tr><th>{d.colId}</th><th>{d.colType}</th><th>{d.colTimeUtc}</th><th>{d.colTimeLocal}</th><th>{d.colNote}</th></tr></thead>
          <tbody>
            {rows.map((x, i) => (
              <tr key={i}>
                <td className="mono">{x.raw}</td>
                <td>{x.r.type ?? '—'} {!x.r.valid && <span className="badge">{d.invalid}</span>}</td>
                <td className="mono">{x.r.time ? x.r.time.toISOString() : '—'}</td>
                <td>{x.r.time ? local(x.r.time) : '—'}</td>
                <td>{x.r.note}{x.r.variant ? ` Varian: ${x.r.variant}.` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Strength({ bits }: { bits: number }) {
  const { lang } = useApp();
  const d = generatorDict[lang].password;
  const s = strength(bits);
  const label = d.strengthLabels[s.level] ?? s.label;
  const color = ['var(--err)', '#e0a030', 'var(--ac)', 'var(--ok)'][s.level];
  return (
    <div>
      <div className="pw-bar" aria-hidden><i style={{ width: `${Math.min(100, (bits / 128) * 100)}%`, background: color }} /></div>
      <span className="small" role="status">{d.entropyText(bits, label)}</span>
    </div>
  );
}

function PasswordPanel() {
  const { lang } = useApp();
  const d = generatorDict[lang].password;

  const [mode, setMode] = useState<'pw' | 'pp'>('pw');
  const [o, setO] = useState({ length: 20, lower: true, upper: true, digits: true, symbols: true, noAmbiguous: false, symbolSet: SETS.symbols as string });
  const [pp, setPp] = useState({ words: 5, separator: '-', capitalize: false, number: false });
  const [count, setCount] = useState(5);
  const [out, setOut] = useState<PwResult[]>([]);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(-1);

  function run() {
    try {
      setOut(Array.from({ length: Math.min(20, Math.max(1, count)) }, () => (mode === 'pw' ? generatePassword(o) : generatePassphrase(pp))));
      setErr('');
    } catch (e) {
      setOut([]);
      setErr(e instanceof Error ? e.message : String(e));
    }
  }
  useEffect(run, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const chk = (k: 'lower' | 'upper' | 'digits' | 'symbols' | 'noAmbiguous', label: string) => (
    <label className="chk"><input type="checkbox" checked={o[k]} onChange={(e) => setO({ ...o, [k]: e.target.checked })} /> {label}</label>
  );

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <Tabs tabs={[{ id: 'pw' as const, label: d.tabs.pw }, { id: 'pp' as const, label: d.tabs.pp }]} value={mode} onChange={setMode} />
        <label className="inline">{d.count}<input className="input narrow" type="number" min={1} max={20} value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label={d.countAria} /></label>
        <span className="grow" /><button type="button" className="btn btn-primary" onClick={run}><RefreshCw size={16} /> {d.generate}</button>
      </div>
      {mode === 'pw' ? (
        <div className="toolbar" style={{ rowGap: 8 }}>
          <label className="inline">{d.length}<input className="input narrow" type="number" min={4} max={256} value={o.length} onChange={(e) => setO({ ...o, length: Number(e.target.value) })} aria-label={d.lengthAria} /></label>
          {chk('lower', 'a–z')}{chk('upper', 'A–Z')}{chk('digits', '0–9')}{chk('symbols', d.symbols)}{chk('noAmbiguous', d.noAmbiguous)}
          {o.symbols && <label className="inline">{d.symbols}<input className="input" style={{ width: 200 }} value={o.symbolSet} onChange={(e) => setO({ ...o, symbolSet: e.target.value })} aria-label={d.symbolsAria} /></label>}
        </div>
      ) : (
        <div className="toolbar" style={{ rowGap: 8 }}>
          <label className="inline">{d.words}<input className="input narrow" type="number" min={3} max={20} value={pp.words} onChange={(e) => setPp({ ...pp, words: Number(e.target.value) })} aria-label={d.wordsAria} /></label>
          <label className="inline">{d.separator}<input className="input narrow" maxLength={3} value={pp.separator} onChange={(e) => setPp({ ...pp, separator: e.target.value })} aria-label={d.separatorAria} /></label>
          <label className="chk"><input type="checkbox" checked={pp.capitalize} onChange={(e) => setPp({ ...pp, capitalize: e.target.checked })} /> {d.capitalize}</label>
          <label className="chk"><input type="checkbox" checked={pp.number} onChange={(e) => setPp({ ...pp, number: e.target.checked })} /> {d.number}</label>
        </div>
      )}
      {err && <p className="status err" role="alert">{err}</p>}
      <div className="stack" style={{ maxWidth: 'none' }}>
        {out.map((r, i) => (
          <div key={i}><div className="pw-row"><span style={{ flex: 1 }} aria-label={`Hasil ${i + 1}`}>{r.value}</span><button type="button" className="link-btn" onClick={async () => { await copyText(r.value); setCopied(i); setTimeout(() => setCopied(-1), 1000); }}>{copied === i ? d.copied : d.copy}</button></div>{i === 0 && <Strength bits={r.bits} />}</div>
        ))}
      </div>
      <p className="text-mut small">{mode === 'pp' ? d.footnotePp(Math.round(2 ** (Math.log2(377)))) : d.footnotePw}</p>
    </div>
  );
}

function FakePanel() {
  const { lang } = useApp();
  const d = generatorDict[lang].fake;

  const [count, setCount] = useState(20);
  const [seed, setSeed] = useState('tulxit');
  const [fields, setFields] = useState<FakeField[]>(['id', 'nama', 'email', 'telepon', 'kota']);
  const [fmt, setFmt] = useState<'json' | 'ndjson' | 'csv' | 'sql'>('json');
  const [table, setTable] = useState('pengguna');
  const { out, err } = useMemo(() => {
    try { const r = fakeRows(count, FAKE_FIELDS.filter((f) => fields.includes(f)), seed || 'tulxit'); return { out: fmt === 'json' ? toJson(r) : fmt === 'ndjson' ? toNdjson(r) : fmt === 'csv' ? toCsv(r) : toSql(r, table), err: '' }; }
    catch (e) { return { out: '', err: e instanceof Error ? e.message : String(e) }; }
  }, [count, seed, fields, fmt, table]);

  function download() {
    const u = URL.createObjectURL(new Blob([out], { type: 'text/plain' }));
    const a = document.createElement('a'); a.href = u; a.download = `data-palsu.${fmt === 'sql' ? 'sql' : fmt === 'ndjson' ? 'ndjson' : fmt}`; a.click(); URL.revokeObjectURL(u);
  }

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <label className="inline">{d.rows}<input className="input narrow" type="number" min={1} max={1000} value={count} onChange={(e) => setCount(Number(e.target.value))} aria-label={d.rowsAria} /></label>
        <label className="inline">{d.seed}<input className="input" style={{ width: 150 }} value={seed} onChange={(e) => setSeed(e.target.value)} aria-label={d.seedAria} /></label>
        <label className="inline">{d.format}<select value={fmt} onChange={(e) => setFmt(e.target.value as 'json' | 'ndjson' | 'csv' | 'sql')}><option value="json">JSON</option><option value="ndjson">NDJSON</option><option value="csv">CSV</option><option value="sql">SQL INSERT</option></select></label>
        {fmt === 'sql' && <label className="inline">{d.table}<input className="input" style={{ width: 130 }} value={table} onChange={(e) => setTable(e.target.value)} aria-label={d.tableAria} /></label>}
        <span className="grow" /><button type="button" className="btn" disabled={!out} onClick={download}><Download size={16} /> {d.download}</button>
      </div>
      <div className="toolbar" role="group" aria-label={d.columnsGroup} style={{ rowGap: 4 }}>
        {FAKE_FIELDS.map((f) => <label key={f} className="chk"><input type="checkbox" checked={fields.includes(f)} onChange={(e) => setFields(e.target.checked ? [...fields, f] : fields.filter((x) => x !== f))} /> {f}</label>)}
      </div>
      {err && <p className="status err" role="alert">{err}</p>}
      <OutPane label={d.outLabel} value={out} />
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}

export default function Generator() {
  const { lang } = useApp();
  const d = generatorDict[lang];
  const [tab, setTab] = useState<Tab>('id');

  return (
    <div>
      <Tabs
        tabs={[
          { id: 'id' as Tab, label: d.tabs.id },
          { id: 'inspect' as Tab, label: d.tabs.inspect },
          { id: 'password' as Tab, label: d.tabs.password },
          { id: 'fake' as Tab, label: d.tabs.fake },
          { id: 'lorem' as Tab, label: d.tabs.lorem },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'id' ? <IdPanel /> : tab === 'inspect' ? <InspectPanel /> : tab === 'password' ? <PasswordPanel /> : tab === 'fake' ? <FakePanel /> : <LoremPanel />}
    </div>
  );
}
