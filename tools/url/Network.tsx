'use client';
import { useMemo, useState } from 'react';
import Sel from '@/components/Sel';
import CopyButton from '@/components/CopyButton';
import { CodeOut } from '@/components/Field';
import { useApp } from '@/lib/context';
import { analyze, analyzeV4, containsV4, parseV4, rangeToCidrs, splitV4, type V4Info, type V6Info } from './lib/cidr';
import { filterPorts } from './lib/ports';
import { networkDict } from './networkI18n';

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function CidrPanel() {
  const d = networkDict[useApp().lang].cidr;
  const [input, setInput] = useState('192.168.1.130/26');
  const r = useMemo<V4Info | V6Info | string>(() => { try { return analyze(input); } catch (e) { return msg(e); } }, [input]);
  const info = typeof r === 'string' ? null : r;
  const [np, setNp] = useState(0);
  const v4 = info?.kind === 'v4' ? info : null;
  const split = useMemo(() => { if (!v4) return null; const p = np && np >= v4.prefix ? np : Math.min(32, v4.prefix + 2); try { return { p, ...splitV4(v4.network, v4.prefix, p) }; } catch { return null; } }, [v4, np]);
  const [from, setFrom] = useState('192.168.1.5'), [to, setTo] = useState('192.168.1.20');
  const rg = useMemo(() => { try { return rangeToCidrs(from, to); } catch (e) { return msg(e); } }, [from, to]);
  const [probe, setProbe] = useState('192.168.1.150');
  const inside = useMemo(() => { if (!v4) return null; try { parseV4(probe); return containsV4(v4.cidr, probe); } catch { return null; } }, [v4, probe]);

  const rows: [keyof typeof d.rows, string][] = info
    ? info.kind === 'v4'
      ? [['cidr', info.cidr], ['ip', info.ip], ['netmask', info.netmask], ['wildcard', info.wildcard], ['network', info.network], ['broadcast', info.broadcast], ['first', info.first], ['last', info.last], ['total', info.total.toLocaleString()], ['usable', info.usable.toLocaleString()], ['ipClass', info.ipClass], ['scope', d.scopes[info.scope] ?? info.scope], ['binaryMask', info.binaryMask]]
      : [['cidr', info.cidr], ['ip', info.ip], ['expanded', info.expanded], ['prefix', String(info.prefix)], ['network', info.network], ['first', info.first], ['last', info.last], ['total', info.total], ['scope', d.scopes[info.scope] ?? info.scope]]
    : [];
  return (
    <div className="tool-col">
      <label className="fld" style={{ maxWidth: 520 }}><span>{d.input}</span><input className="input mono" value={input} placeholder={d.placeholder} spellCheck={false} onChange={(e) => setInput(e.target.value)} aria-invalid={typeof r === 'string'} /></label>
      {typeof r === 'string' && <p className="status err" role="alert">{r}</p>}
      {info && <div className="tw"><table><tbody>{rows.map(([k, v]) => <tr key={k}><th style={{ width: '34%' }}>{d.rows[k]}</th><td className="mono">{v}</td><td style={{ width: 80 }}><CopyButton text={v} label={d.copy} /></td></tr>)}</tbody></table></div>}
      {v4 && split && (
        <div className="tool-box">
          <h3>{d.split}</h3>
          <label className="fld" style={{ maxWidth: 200 }}><span>{d.newPrefix}</span><Sel value={split.p} onChange={(e) => setNp(Number(e.target.value))}>{Array.from({ length: 33 - v4.prefix }, (_, i) => v4.prefix + i).map((p) => <option key={p} value={p}>/{p}</option>)}</Sel></label>
          <small className="text-mut">{d.splitSummary(split.total, split.subnets.length)}</small>
          <CodeOut label={`/${split.p}`} code={split.subnets.join('\n')} />
        </div>
      )}
      <div className="tool-box">
        <h3>{d.range}</h3>
        <div className="row2" style={{ maxWidth: 520 }}>
          <label className="fld"><span>{d.from}</span><input className="input mono" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="fld"><span>{d.to}</span><input className="input mono" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        {typeof rg === 'string' ? <p className="status err" role="alert">{rg}</p> : <CodeOut label={d.rangeOut} code={rg.join('\n')} />}
      </div>
      {v4 && (
        <div className="tool-box">
          <h3>{d.contains}</h3>
          <label className="fld" style={{ maxWidth: 260 }}><span>{d.ipToCheck}</span><input className="input mono" value={probe} onChange={(e) => setProbe(e.target.value)} /></label>
          {inside !== null && <p className="small" style={{ margin: 0, color: inside ? 'var(--ok, #16a34a)' : 'var(--err, #dc2626)', fontWeight: 600 }}>{inside ? d.yes : d.no}</p>}
        </div>
      )}
      <p className="text-mut small" style={{ margin: 0 }}>{d.note}</p>
    </div>
  );
}

export function PortsPanel() {
  const { lang } = useApp();
  const d = networkDict[lang].ports;
  const [q, setQ] = useState('');
  const [dev, setDev] = useState(false);
  const idx = lang === 'en' ? 1 : 0;
  const rows = useMemo(() => filterPorts(q, dev, idx), [q, dev, idx]);
  return (
    <div className="tool-col">
      <div className="toolbar">
        <input className="input" style={{ minWidth: 260 }} value={q} placeholder={d.search} aria-label={d.search} onChange={(e) => setQ(e.target.value)} />
        <label className="chk"><input type="checkbox" checked={dev} onChange={(e) => setDev(e.target.checked)} /> {d.devOnly}</label>
        <span className="grow" /><span className="text-mut small">{d.count(rows.length)}</span>
      </div>
      <div className="tw"><table>
        <thead><tr><th>{d.colPort}</th><th>{d.colProto}</th><th>{d.colService}</th><th>{d.colDesc}</th></tr></thead>
        <tbody>{rows.length ? rows.map((r) => <tr key={r.port + r.name}><td className="mono"><b>{r.port}</b></td><td>{r.proto}</td><td>{r.name}</td><td>{r.d[idx]}</td></tr>) : <tr><td colSpan={4} className="text-mut">{d.empty}</td></tr>}</tbody>
      </table></div>
      <p className="text-mut small" style={{ margin: 0 }}>{d.note}</p>
    </div>
  );
}
void analyzeV4;
