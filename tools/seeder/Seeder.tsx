'use client';
import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Dices, Plus, Trash2 } from 'lucide-react';
import Sel from '@/components/Sel';
import DetailNote from '@/components/DetailNote';
import { CodeOut } from '@/components/Field';
import { useApp } from '@/lib/context';
import { ALL_TYPES, COL_GROUPS, DEFAULT_NAME, PRESETS, defaultOpts, generate, newColumn, render, validate, type Column, type ColType, type Dialect, type Format } from './lib/seeder';
import { seederDict } from './i18n';

const KEY = 'tulxit:seeder:schema';
interface Saved { table: string; count: number; seed: string; format: Format; dialect: Dialect; cols: Omit<Column, 'id'>[] }

function loadSaved(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<Saved>;
    if (!s || !Array.isArray(s.cols)) return null;
    const cols = s.cols.filter((c) => c && typeof c.name === 'string' && ALL_TYPES.includes(c.type as ColType)).slice(0, 60);
    return { table: typeof s.table === 'string' ? s.table : 'users', count: Number.isInteger(s.count) ? (s.count as number) : 20, seed: typeof s.seed === 'string' ? s.seed : 'tulxit', format: (['sql', 'json', 'csv', 'laravel'] as Format[]).includes(s.format as Format) ? (s.format as Format) : 'sql', dialect: (['mysql', 'postgres', 'sqlite'] as Dialect[]).includes(s.dialect as Dialect) ? (s.dialect as Dialect) : 'mysql',
      cols: cols.map((c) => ({ name: c.name, type: c.type, nullPct: Number(c.nullPct) || 0, opts: { ...defaultOpts(c.type), ...(c.opts && typeof c.opts === 'object' ? c.opts : {}) } })) };
  } catch { return null; }
}
const withIds = (cols: Omit<Column, 'id'>[]): Column[] => cols.map((c) => newColumn(c.type, c.name, c.opts, c.nullPct));

function OptInput({ k, col, set }: { k: string; col: Column; set: (o: Record<string, string>) => void }) {
  const d = seederDict[useApp().lang].opt;
  const label = d[k as keyof typeof d] as string;
  const wide = k === 'list' || k === 'pattern' || k === 'value';
  const isDate = k === 'from' || k === 'to';
  return (
    <label className="seed-opt" style={wide ? { flex: '1 1 220px' } : undefined}>
      <span>{label}</span>
      <input className={`input${wide ? ' mono' : ''}`} type={isDate ? 'date' : 'text'} inputMode={wide || isDate ? undefined : 'decimal'} value={col.opts[k] ?? ''} aria-label={`${col.name}: ${label}`} onChange={(e) => set({ ...col.opts, [k]: e.target.value })} />
    </label>
  );
}

export default function Seeder() {
  const { lang } = useApp();
  const d = seederDict[lang];
  const [table, setTable] = useState('users');
  const [count, setCount] = useState(20);
  const [seed, setSeed] = useState('tulxit');
  const [format, setFormat] = useState<Format>('sql');
  const [dialect, setDialect] = useState<Dialect>('mysql');
  const [cols, setCols] = useState<Column[]>(() => PRESETS.users.make());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = loadSaved();
    if (s) { setTable(s.table); setCount(s.count); setSeed(s.seed); setFormat(s.format); setDialect(s.dialect); setCols(withIds(s.cols)); }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ table, count, seed, format, dialect, cols: cols.map(({ name, type, nullPct, opts }) => ({ name, type, nullPct, opts })) } satisfies Saved)); } catch { /* penyimpanan penuh atau dimatikan */ }
  }, [ready, table, count, seed, format, dialect, cols]);

  const errors = useMemo(() => validate(table, cols, count), [table, cols, count]);
  const result = useMemo(() => {
    if (errors.length) return null;
    const g = generate(table, cols, count, seed);
    return { g, out: render(table, g, format, dialect) };
  }, [errors, table, cols, count, seed, format, dialect]);

  const patch = (id: string, p: Partial<Column>) => setCols((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const changeType = (c: Column, type: ColType) => patch(c.id, { type, opts: defaultOpts(type), name: c.name === DEFAULT_NAME[c.type] || !c.name ? DEFAULT_NAME[type] : c.name });
  const move = (i: number, dir: -1 | 1) => setCols((cs) => { const j = i + dir; if (j < 0 || j >= cs.length) return cs; const n = [...cs]; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const addCol = () => setCols((cs) => {
    const used = new Set(cs.map((c) => c.name.toLowerCase()));
    let name = 'kolom', n = 1; while (used.has(name)) name = `kolom_${++n}`;
    return [...cs, newColumn('int', name)];
  });
  const optKeys = (t: ColType) => Object.keys(defaultOpts(t));

  return (
    <div className="tool-col">
      <div className="seed-top">
        <label className="fld"><span>{d.table}</span><input className="input mono" value={table} spellCheck={false} onChange={(e) => setTable(e.target.value)} aria-invalid={!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)} /></label>
        <label className="fld"><span>{d.rows}</span><input className="input" type="number" min={1} max={5000} value={count} onChange={(e) => setCount(Math.floor(Number(e.target.value)))} /></label>
        <label className="fld"><span>{d.seed}</span>
          <span className="clr-row"><input className="input mono" value={seed} spellCheck={false} onChange={(e) => setSeed(e.target.value)} /><button type="button" className="btn" title={d.newSeed} aria-label={d.newSeed} onClick={() => setSeed(Math.random().toString(36).slice(2, 8))} style={{ height: 32, padding: '0 9px' }}><Dices size={16} /></button></span>
        </label>
        <label className="fld"><span>{d.format}</span><Sel value={format} onChange={(e) => setFormat(e.target.value as Format)}>{(Object.keys(d.formats) as Format[]).map((f) => <option key={f} value={f}>{d.formats[f]}</option>)}</Sel></label>
        {format === 'sql' && <label className="fld"><span>{d.dialect}</span><Sel value={dialect} onChange={(e) => setDialect(e.target.value as Dialect)}><option value="mysql">MySQL / MariaDB</option><option value="postgres">PostgreSQL</option><option value="sqlite">SQLite</option></Sel></label>}
      </div>

      <div className="form-row" style={{ gap: 8 }}>
        <span className="text-mut small">{d.presets}:</span>
        <div className="chips">{(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((k) => <button key={k} type="button" className="chip" onClick={() => { setTable(PRESETS[k].table); setCols(PRESETS[k].make()); }}>{d.preset[k]}</button>)}</div>
      </div>

      <div className="tool-box">
        <div className="form-row" style={{ justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0 }}>{d.columns} ({cols.length})</h3>
          <span style={{ display: 'inline-flex', gap: 12 }}>
            {cols.length > 0 && <button type="button" className="link-btn" onClick={() => setCols([])}>{d.clear}</button>}
            <button type="button" className="link-btn" disabled={cols.length >= 60} onClick={addCol}><Plus size={14} /> {d.add}</button>
          </span>
        </div>
        {cols.length === 0 && <p className="text-mut small" style={{ margin: 0 }}>{d.empty}</p>}
        <div className="seed-cols">
          {cols.map((c, i) => (
            <div key={c.id} className="seed-col">
              <div className="seed-col-main">
                <label className="seed-opt seed-name"><span>{d.colName}</span><input className="input mono" value={c.name} spellCheck={false} aria-label={`${d.colName} ${i + 1}`} aria-invalid={!/^[A-Za-z_][A-Za-z0-9_]*$/.test(c.name)} onChange={(e) => patch(c.id, { name: e.target.value })} /></label>
                <label className="seed-opt seed-type"><span>{d.colType}</span>
                  <Sel value={c.type} aria-label={`${d.colType} ${c.name}`} onChange={(e) => changeType(c, e.target.value as ColType)}>
                    {COL_GROUPS.map((g) => <optgroup key={g.group} label={d.groups[g.group]}>{g.types.map((t) => <option key={t} value={t}>{d.types[t]}</option>)}</optgroup>)}
                  </Sel>
                </label>
                <label className="seed-opt seed-null" title={d.nullTitle}><span>{d.nullPct}</span><input className="input" type="number" min={0} max={100} value={c.nullPct} disabled={c.type === 'autoinc' || c.type === 'null'} aria-label={`${d.nullPct} ${c.name}`} onChange={(e) => patch(c.id, { nullPct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} /></label>
                <span className="seed-acts">
                  <button type="button" className="btn" aria-label={d.up} title={d.up} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
                  <button type="button" className="btn" aria-label={d.down} title={d.down} disabled={i === cols.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
                  <button type="button" className="btn" aria-label={`${d.remove}: ${c.name}`} title={d.remove} onClick={() => setCols((cs) => cs.filter((x) => x.id !== c.id))}><Trash2 size={14} /></button>
                </span>
              </div>
              {optKeys(c.type).length > 0 && (
                <div className="seed-col-opts">
                  {optKeys(c.type).map((k) => <OptInput key={k} k={k} col={c} set={(opts) => patch(c.id, { opts })} />)}
                  {c.type === 'pattern' && <small className="text-mut" style={{ flexBasis: '100%' }}>{d.opt.patternHelp}</small>}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {errors.length > 0 && <div className="status err" role="alert"><b>{d.errors}</b><ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{errors.slice(0, 6).map((e, i) => <li key={i}>{e}</li>)}</ul></div>}
      {result && (
        <>
          <small className="text-mut">{d.summary(result.g.rows.length, result.g.names.length)}</small>
          <CodeOut label={d.out} code={result.out.code} filename={result.out.filename} mime={result.out.mime} />
          <div className="tool-box">
            <h3>{d.preview}</h3>
            <div className="tw"><table>
              <thead><tr>{result.g.names.map((n) => <th key={n}>{n}</th>)}</tr></thead>
              <tbody>{result.g.rows.slice(0, 5).map((r, i) => <tr key={i}>{r.map((v, k) => <td key={k} className={v === null ? 'text-mut' : typeof v === 'number' ? 'mono' : undefined}>{v === null ? 'NULL' : String(v)}</td>)}</tr>)}</tbody>
            </table></div>
          </div>
        </>
      )}
      <DetailNote>{d.note}</DetailNote>
    </div>
  );
}
