'use client';
import { useMemo, useState } from 'react';
import Tabs from '@/components/Tabs';
import Sel from '@/components/Sel';
import DetailNote from '@/components/DetailNote';
import { CodeOut } from '@/components/Field';
import CopyButton from '@/components/CopyButton';
import { useApp } from '@/lib/context';
import * as D from './lib/devcalc';
import { devcalcDict } from './i18n';

type Tab = 'base' | 'bitwise' | 'bytes' | 'chmod' | 'float';
const err = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ---------- basis angka ----------
function BasePanel() {
  const d = devcalcDict[useApp().lang].base;
  const [text, setText] = useState('255');
  const [base, setBase] = useState('0');
  const r = useMemo<{ n: bigint } | { error: string }>(() => { try { return { n: D.parseBig(text, base === '0' ? 10 : Number(base)) }; } catch (e) { return { error: err(e) }; } }, [text, base]);
  const n: bigint | null = 'n' in r ? r.n : null;
  const rows = n !== null ? D.allBases(n) : [];
  const label: Record<number, string> = { 2: d.bin, 8: d.oct, 10: d.dec, 16: d.hex };
  const grp: Record<number, number> = { 2: 4, 8: 3, 10: 3, 16: 4 };
  return (
    <div className="tool-col">
      <div className="row2" style={{ maxWidth: 560 }}>
        <label className="fld"><span>{d.input}</span><input className="input mono" value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} aria-invalid={'error' in r} /></label>
        <label className="fld"><span>{d.inBase}</span><Sel value={base} onChange={(e) => setBase(e.target.value)}><option value="0">{d.auto}</option><option value="2">{d.bin}</option><option value="8">{d.oct}</option><option value="10">{d.dec}</option><option value="16">{d.hex}</option></Sel></label>
      </div>
      <small className="text-mut">{d.inputHint}</small>
      {'error' in r && <p className="status err" role="alert">{r.error}</p>}
      {n !== null && (
        <>
          <div className="tw"><table><thead><tr><th>{d.rows}</th><th></th><th></th></tr></thead><tbody>
            {rows.map((x) => <tr key={x.base}><td>{label[x.base]}</td><td className="mono">{D.group(x.text, grp[x.base], x.base === 10 ? ',' : ' ')}</td><td><CopyButton text={x.text} /></td></tr>)}
          </tbody></table></div>
          <div className="tw"><table><thead><tr><th>{d.width}</th><th>{d.unsignedCol}</th><th>{d.signedCol}</th><th>{d.hexCol}</th></tr></thead><tbody>
            {D.BIT_WIDTHS.map((w) => {
              const ok = D.fitsBits(n, w);
              return <tr key={w}><td>{w}</td>{ok ? <><td className="mono">{D.toUnsigned(n, w).toString()}</td><td className="mono">{D.toSigned(D.toUnsigned(n, w), w).toString()}</td><td className="mono">{D.toUnsigned(n, w).toString(16).toUpperCase().padStart(w / 4, '0')}</td></> : <td colSpan={3} className="text-mut">{d.outOfRange}</td>}</tr>;
            })}
          </tbody></table></div>
          {n >= 32n && n <= 0x10ffffn && !(n >= 0xd800n && n <= 0xdfffn) && <p className="text-mut small" style={{ margin: 0 }}>{d.char}: <span className="mono">U+{n.toString(16).toUpperCase().padStart(4, '0')}</span> → <b style={{ fontSize: 18 }}>{String.fromCodePoint(Number(n))}</b></p>}
          <p className="text-mut small" style={{ margin: 0 }}>{d.bitsUsed(n < 0n ? (-n).toString(2).length : n.toString(2).length)}</p>
        </>
      )}
    </div>
  );
}

// ---------- bitwise ----------
function BitRow({ label, value, bits, onChange, hint }: { label: string; value: bigint; bits: D.Bits; onChange?: (v: bigint) => void; hint: (i: number, v: number) => string }) {
  const u = D.toUnsigned(value, bits);
  const per = bits === 64 ? 16 : 8;
  const cells = Array.from({ length: bits }, (_, k) => bits - 1 - k);
  return (
    <div className="bits" role="group" aria-label={label}>
      <div className="bits-label">{label}</div>
      <div className="bits-grid">
        {cells.map((i) => {
          const v = Number((u >> BigInt(i)) & 1n);
          return (
            <button key={i} type="button" className={`bit${v ? ' on' : ''}${(bits - 1 - i) % per === 0 && i !== bits - 1 ? ' gap' : ''}`} disabled={!onChange} aria-pressed={v === 1} aria-label={hint(i, v)} title={hint(i, v)} onClick={() => onChange?.(u ^ (1n << BigInt(i)))}>{v}</button>
          );
        })}
      </div>
    </div>
  );
}
function BitwisePanel() {
  const d = devcalcDict[useApp().lang].bit;
  const [a, setA] = useState('202'), [b, setB] = useState('15'), [op, setOp] = useState<D.BitOp>('and'), [bits, setBits] = useState<D.Bits>(8);
  const pa = useMemo(() => { try { return D.parseBig(a); } catch (e) { return err(e); } }, [a]);
  const pb = useMemo(() => { try { return D.parseBig(b); } catch (e) { return err(e); } }, [b]);
  const bad = typeof pa === 'string' ? pa : typeof pb === 'string' && op !== 'not' ? pb : null;
  const res = useMemo(() => { if (bad || typeof pa === 'string' || typeof pb === 'string') return null; try { return D.bitwise(pa, pb, op, bits); } catch (e) { return err(e); } }, [pa, pb, op, bits, bad]);
  const shiftOp = op === 'shl' || op === 'shr' || op === 'ushr';
  return (
    <div className="tool-col">
      <div className="row2" style={{ maxWidth: 560 }}>
        <label className="fld"><span>{d.op}</span><Sel value={op} onChange={(e) => setOp(e.target.value as D.BitOp)}>{(Object.keys(d.ops) as D.BitOp[]).map((k) => <option key={k} value={k}>{d.ops[k]}</option>)}</Sel></label>
        <label className="fld"><span>{d.width}</span><Sel value={bits} onChange={(e) => setBits(Number(e.target.value) as D.Bits)}>{D.BIT_WIDTHS.map((w) => <option key={w} value={w}>{w}</option>)}</Sel></label>
        <label className="fld"><span>{d.a}</span><input className="input mono" value={a} spellCheck={false} onChange={(e) => setA(e.target.value)} /></label>
        {op !== 'not' && <label className="fld"><span>{shiftOp ? d.shift : d.b}</span><input className="input mono" value={b} spellCheck={false} onChange={(e) => setB(e.target.value)} /></label>}
      </div>
      <small className="text-mut">{d.bitsHint}</small>
      {bad && <p className="status err" role="alert">{bad}</p>}
      {typeof res === 'string' && <p className="status err" role="alert">{res}</p>}
      {typeof pa !== 'string' && <BitRow label={d.a} value={pa} bits={bits} hint={d.bitLabel} onChange={(v) => setA(v.toString())} />}
      {op !== 'not' && !shiftOp && typeof pb !== 'string' && <BitRow label={d.b} value={pb} bits={bits} hint={d.bitLabel} onChange={(v) => setB(v.toString())} />}
      {res && typeof res !== 'string' && (
        <>
          <BitRow label={d.result} value={res.unsigned} bits={bits} hint={d.bitLabel} />
          <div className="tw"><table><tbody>
            <tr><th>{d.unsigned}</th><td className="mono">{res.unsigned.toString()}</td><td><CopyButton text={res.unsigned.toString()} /></td></tr>
            <tr><th>{d.signed}</th><td className="mono">{res.signed.toString()}</td><td><CopyButton text={res.signed.toString()} /></td></tr>
            <tr><th>{d.binary}</th><td className="mono">{D.group(res.bin, 4)}</td><td><CopyButton text={res.bin} /></td></tr>
            <tr><th>{d.hex}</th><td className="mono">0x{res.hex}</td><td><CopyButton text={'0x' + res.hex} /></td></tr>
            <tr><th>{d.ones}</th><td className="mono">{D.popcount(res.unsigned)}</td><td></td></tr>
          </tbody></table></div>
        </>
      )}
      <small className="text-mut">{d.clickBits}</small>
    </div>
  );
}

// ---------- ukuran byte ----------
function BytesPanel() {
  const d = devcalcDict[useApp().lang].bytes;
  const [v, setV] = useState('500'), [u, setU] = useState('GB');
  const num = Number(v.replace(',', '.'));
  const ok = v.trim() !== '' && Number.isFinite(num) && num >= 0;
  const rows = ok ? D.convertBytes(num, u) : [];
  const bytes = ok ? num * D.unitBytes(u) : 0;
  return (
    <div className="tool-col">
      <div className="row2" style={{ maxWidth: 420 }}>
        <label className="fld"><span>{d.value}</span><input className="input mono" inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} aria-invalid={!ok} /></label>
        <label className="fld"><span>{d.unit}</span><Sel value={u} onChange={(e) => setU(e.target.value)}>{D.ALL_UNITS.map((x) => <option key={x} value={x}>{x}</option>)}</Sel></label>
      </div>
      {ok && (
        <>
          <div className="row2">
            <div className="tw"><table><thead><tr><th colSpan={2}>{d.decimal}</th></tr></thead><tbody>{rows.filter((r) => !r.binary).map((r) => <tr key={r.unit} className={r.unit === u ? 'hl' : ''}><td>{r.unit}</td><td className="mono">{D.fmtNum(r.value)}</td></tr>)}</tbody></table></div>
            <div className="tw"><table><thead><tr><th colSpan={2}>{d.binary}</th></tr></thead><tbody>{rows.filter((r) => r.binary).map((r) => <tr key={r.unit} className={r.unit === u ? 'hl' : ''}><td>{r.unit}</td><td className="mono">{D.fmtNum(r.value)}</td></tr>)}</tbody></table></div>
          </div>
          <p className="text-mut small" style={{ margin: 0 }}>{d.total}: <span className="mono">{D.fmtNum(bytes)}</span> B · {d.human}: {D.humanBytes(bytes, false)} / {D.humanBytes(bytes, true)}</p>
        </>
      )}
      <p className="warn" style={{ margin: 0 }}>{d.note}</p>
    </div>
  );
}

// ---------- chmod ----------
const MODE0 = D.parseOctal('644');
function ChmodPanel() {
  const d = devcalcDict[useApp().lang].chmod;
  const [m, setM] = useState<D.Mode>(MODE0);
  const [oct, setOct] = useState('644');
  const [e, setE] = useState('');
  const apply = (nm: D.Mode) => { setM(nm); setOct(D.toOctal(nm)); setE(''); };
  const tog = (who: 'owner' | 'group' | 'other', k: 'r' | 'w' | 'x') => apply({ ...m, [who]: { ...m[who], [k]: !m[who][k] } });
  const octal = D.toOctal(m), sym = D.toSymbolic(m);
  const cmd = [`chmod ${octal} file`, `chmod ${D.chmodClassic(m)} file`, `chmod -R ${octal} dir/`].join('\n');
  const explain = (['owner', 'group', 'other'] as const).map((w) => { const p = (['r', 'w', 'x'] as const).filter((k) => m[w][k]).map((k) => d.perms[k]); return d.can(d.who[w], p.length ? p.join(d.join) : d.nothing); });
  if (m.setuid) explain.push(d.suid); if (m.setgid) explain.push(d.sgid); if (m.sticky) explain.push(d.stk);
  return (
    <div className="tool-split">
      <div className="tool-box">
        <div className="tw"><table>
          <thead><tr><th></th><th>{d.read}</th><th>{d.write}</th><th>{d.exec}</th></tr></thead>
          <tbody>{(['owner', 'group', 'other'] as const).map((w) => <tr key={w}><th>{d[w]}</th>{(['r', 'w', 'x'] as const).map((k) => <td key={k}><input type="checkbox" checked={m[w][k]} aria-label={`${d[w]} ${k}`} onChange={() => tog(w, k)} /></td>)}</tr>)}</tbody>
        </table></div>
        <div className="form-row" role="group" aria-label={d.special}>
          <label className="chk"><input type="checkbox" checked={m.setuid} onChange={() => apply({ ...m, setuid: !m.setuid })} /> {d.setuid}</label>
          <label className="chk"><input type="checkbox" checked={m.setgid} onChange={() => apply({ ...m, setgid: !m.setgid })} /> {d.setgid}</label>
          <label className="chk"><input type="checkbox" checked={m.sticky} onChange={() => apply({ ...m, sticky: !m.sticky })} /> {d.sticky}</label>
        </div>
        <div className="row2">
          <label className="fld"><span>{d.octal}</span><input className="input mono" value={oct} inputMode="numeric" maxLength={4} spellCheck={false} aria-invalid={!!e} onChange={(ev) => { setOct(ev.target.value); try { setM(D.parseOctal(ev.target.value)); setE(''); } catch (x) { setE(err(x)); } }} /></label>
          <label className="fld"><span>{d.symbolic}</span><input className="input mono" defaultValue="" key={sym} placeholder={sym} spellCheck={false} onChange={(ev) => { try { if (ev.target.value) { const nm = D.parseSymbolic(ev.target.value); setM(nm); setOct(D.toOctal(nm)); setE(''); } } catch (x) { setE(err(x)); } }} /></label>
        </div>
        {e && <p className="status err" role="alert">{e}</p>}
        <div><div className="text-mut small">{d.presets}</div><div className="chips">{['400', '600', '644', '664', '700', '755', '775', '777', '1777', '4755'].map((p) => <button key={p} type="button" className={`chip${octal === p ? ' on' : ''}`} onClick={() => apply(D.parseOctal(p))}>{p}</button>)}</div></div>
      </div>
      <div className="tool-col">
        <div className="tw"><table><tbody>
          <tr><th>{d.octal}</th><td className="mono" style={{ fontSize: 22 }}>{octal}</td><td><CopyButton text={octal} /></td></tr>
          <tr><th>{d.symbolic}</th><td className="mono" style={{ fontSize: 18 }}>{sym}</td><td><CopyButton text={sym} /></td></tr>
        </tbody></table></div>
        <CodeOut label={d.commands} code={cmd} />
        <div className="tool-box"><h3>{d.explain}</h3><ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>{explain.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      </div>
    </div>
  );
}

// ---------- IEEE-754 ----------
function FloatPanel() {
  const d = devcalcDict[useApp().lang].float;
  const [text, setText] = useState('0.1');
  const [size, setSize] = useState<32 | 64>(32);
  const r = useMemo(() => { try { return D.parseFloatInput(text, size); } catch (e) { return err(e); } }, [text, size]);
  const f = typeof r === 'string' ? null : r;
  const diff = f && /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text.trim()) && Number.isFinite(f.value) ? f.value - Number(text) : null;
  return (
    <div className="tool-col">
      <div className="row2" style={{ maxWidth: 560 }}>
        <label className="fld"><span>{d.input}</span><input className="input mono" value={text} spellCheck={false} onChange={(e) => setText(e.target.value)} aria-invalid={typeof r === 'string'} /></label>
        <label className="fld"><span>{d.size}</span><Sel value={size} onChange={(e) => setSize(Number(e.target.value) as 32 | 64)}><option value={32}>{d.f32}</option><option value={64}>{d.f64}</option></Sel></label>
      </div>
      <small className="text-mut">{d.hint}</small>
      {typeof r === 'string' && <p className="status err" role="alert">{r}</p>}
      {f && (
        <>
          <div className="fbits mono" aria-label="bits">
            <span className="fb-s" title={d.sign}>{f.sign}</span><span className="fb-e" title={d.exponent}>{f.exponent}</span><span className="fb-m" title={d.mantissa}>{f.mantissa}</span>
          </div>
          <div className="chips"><span className="chip fb-s">{d.sign}</span><span className="chip fb-e">{d.exponent}</span><span className="chip fb-m">{d.mantissa}</span></div>
          <div className="tw"><table><tbody>
            <tr><th>{d.hex}</th><td className="mono">0x{f.hex}</td><td><CopyButton text={'0x' + f.hex} /></td></tr>
            <tr><th>{d.kind}</th><td>{d.kinds[f.kind]}</td><td></td></tr>
            {f.expValue !== null && <tr><th>{d.expValue}</th><td className="mono">{f.expValue}</td><td></td></tr>}
            <tr><th>{d.exact}</th><td className="mono" style={{ wordBreak: 'break-all' }}>{f.exact}</td><td><CopyButton text={f.exact} /></td></tr>
            {diff !== null && diff !== 0 && <tr><th>{d.approx}</th><td className="mono">{diff.toExponential(4)}</td><td></td></tr>}
          </tbody></table></div>
        </>
      )}
      <p className="text-mut small" style={{ margin: 0 }}>{d.note}</p>
    </div>
  );
}

export default function DevCalc() {
  const { lang } = useApp();
  const d = devcalcDict[lang];
  const [tab, setTab] = useState<Tab>('base');
  return (
    <div>
      <Tabs tabs={(Object.keys(d.tabs) as Tab[]).map((id) => ({ id, label: d.tabs[id] }))} value={tab} onChange={setTab} />
      {tab === 'base' ? <BasePanel /> : tab === 'bitwise' ? <BitwisePanel /> : tab === 'bytes' ? <BytesPanel /> : tab === 'chmod' ? <ChmodPanel /> : <FloatPanel />}
      <DetailNote>{d.note}</DetailNote>
    </div>
  );
}
