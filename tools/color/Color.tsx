'use client';
import { useMemo, useState } from 'react';
import { Pipette, RefreshCw } from 'lucide-react';
import Tabs from '@/components/Tabs';
import { useApp } from '@/lib/context';
import { SCHEMES, contrast, fixContrast, formats, nearestName, parseColor, randomColor, scheme, tailwindScale, toHex, wcag, type RGBA, type Scheme } from './lib/color';
import { copyText } from '../formatter/ui';
import { colorDict } from './i18n';

type Tab = 'convert' | 'contrast' | 'palette';
const css = (c: RGBA) => toHex(c);

function Copy({ text, label }: { text: string; label?: string }) {
  const { lang } = useApp();
  const d = colorDict[lang].common;
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="link-btn" aria-label={d.copyLabel(label ?? text)} onClick={async () => { setOk(await copyText(text)); setTimeout(() => setOk(false), 1100); }}>
      {ok ? d.copied : d.copy}
    </button>
  );
}

function Swatch({ c, label }: { c: RGBA; label?: string }) {
  const hex = toHex(c, false);
  const dark = contrast(c, { r: 255, g: 255, b: 255, a: 1 }) > 3;
  return (
    <div className="cl-sw" style={{ background: css(c), color: dark ? '#fff' : '#000' }}>
      <b>{label}</b>
      <span>{hex}</span>
      <Copy text={hex} label={hex} />
    </div>
  );
}

function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { lang } = useApp();
  const d = colorDict[lang].common;
  const c = parseColor(value);
  return (
    <div className="form-row" style={{ gap: 8, alignItems: 'end' }}>
      <label className="field" style={{ flex: 1, minWidth: 180 }}>
        {label}
        <input className="input mono" style={{ height: 38, boxSizing: 'border-box' }} spellCheck={false} aria-invalid={!c} value={value} onChange={(e) => onChange(e.target.value)} placeholder={d.colorInputPlaceholder} />
      </label>
      <input
        type="color"
        aria-label={d.colorPickerAria(label)}
        value={c ? toHex(c, false) : '#000000'}
        onChange={(e) => onChange(e.target.value)}
        style={{ width: 44, height: 38, padding: 0, border: '1px solid var(--bd)', borderRadius: 8, background: 'none', boxSizing: 'border-box' }}
      />
    </div>
  );
}

function Convert({ value, setValue }: { value: string; setValue: (v: string) => void }) {
  const { lang } = useApp();
  const d = colorDict[lang].convert;
  const c = parseColor(value);
  const [msg, setMsg] = useState('');
  const hasDropper = typeof window !== 'undefined' && 'EyeDropper' in window;

  async function pick() {
    try {
      const r = await new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper().open();
      setValue(r.sRGBHex);
    } catch {
      setMsg(d.cancelled);
    }
  }

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8, alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: 260 }}><ColorInput label={d.label} value={value} onChange={setValue} /></div>
        <button type="button" className="btn" style={{ height: 38, boxSizing: 'border-box' }} onClick={() => setValue(toHex(randomColor()))}><RefreshCw size={16} /> {d.random}</button>
        {hasDropper && <button type="button" className="btn" style={{ height: 38, boxSizing: 'border-box' }} onClick={pick}><Pipette size={16} /> {d.pickScreen}</button>}
      </div>
      {!c ? (
        <p className="status err" role="alert">{d.invalidError}</p>
      ) : (
        <>
          <div className="cl-big" style={{ background: css(c) }} aria-label={`Preview ${toHex(c)}`} />
          <div className="tw" style={{ marginTop: 12 }}>
            <table>
              <thead><tr><th>{d.colFormat}</th><th>{d.colValue}</th><th /></tr></thead>
              <tbody>
                {formats(c).map((f) => (
                  <tr key={f.label}>
                    <td>{f.label}</td>
                    <td className="mono">{f.value}</td>
                    <td><Copy text={f.value} label={f.label} /></td>
                  </tr>
                ))}
                <tr>
                  <td>{d.nearestCss}</td>
                  <td>{((n) => `${n.name}${n.exact ? '' : d.approx}`)(nearestName(c))}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
          {msg && <p className="text-mut small">{msg}</p>}
          <p className="text-mut small">{d.footnote}</p>
        </>
      )}
    </div>
  );
}

function Contrast({ fg, setFg, bg, setBg }: { fg: string; setFg: (v: string) => void; bg: string; setBg: (v: string) => void }) {
  const { lang } = useApp();
  const d = colorDict[lang].contrast;
  const f = parseColor(fg), b = parseColor(bg);
  const v = f && b ? wcag(f, b) : null;
  const fix = (t: number) => (f && b ? fixContrast(f, b, t) : null);

  const Row = ({ n, ok, need }: { n: string; ok: boolean; need: string }) => (
    <tr>
      <td>{n}</td>
      <td>{need}</td>
      <td><b style={{ color: ok ? 'var(--ok)' : 'var(--err)' }}>{ok ? d.pass : d.fail}</b></td>
    </tr>
  );

  return (
    <div>
      <div className="panes">
        <ColorInput label={d.fgLabel} value={fg} onChange={setFg} />
        <ColorInput label={d.bgLabel} value={bg} onChange={setBg} />
      </div>
      <div className="toolbar" style={{ marginTop: 8 }}>
        <button type="button" className="btn" onClick={() => { setFg(bg); setBg(fg); }}>{d.swap}</button>
      </div>
      {v && f && b ? (
        <>
          <div className="cl-prev" style={{ background: css(b), color: css(f) }}>
            <div style={{ fontSize: 28, fontWeight: 700 }}>{d.previewLarge}</div>
            <div style={{ fontSize: 16 }}>{d.previewNormal}</div>
          </div>
          <p style={{ fontSize: 22, margin: '12px 0 4px' }}><b>{v.ratio.toFixed(2)} : 1</b></p>
          <div className="tw">
            <table>
              <thead><tr><th>{d.colCriteria}</th><th>{d.colRequirement}</th><th>{d.colResult}</th></tr></thead>
              <tbody>
                <Row n={d.critAaNormal} need="≥ 4.5" ok={v.aaNormal} />
                <Row n={d.critAaLarge} need="≥ 3" ok={v.aaLarge} />
                <Row n={d.critAaaNormal} need="≥ 7" ok={v.aaaNormal} />
                <Row n={d.critAaaLarge} need="≥ 4.5" ok={v.aaaLarge} />
                <Row n={d.critUi} need="≥ 3" ok={v.ui} />
              </tbody>
            </table>
          </div>
          {!v.aaNormal && (
            <div className="stack" style={{ marginTop: 12 }}>
              <b className="small">{d.suggestionsTitle}</b>
              {[4.5, 7].map((t) => {
                const s = fix(t);
                return s ? (
                  <div key={t} className="form-row" style={{ gap: 8 }}>
                    <span className="cl-dot" style={{ background: css(s) }} />
                    <span>AA/AAA {t}:1 → <code>{toHex(s, false)}</code> ({contrast(s, b).toFixed(2)}:1)</span>
                    <button type="button" className="link-btn" onClick={() => setFg(toHex(s, false))}>{d.apply}</button>
                  </div>
                ) : (
                  <span key={t} className="text-mut small">{d.unreachable(t)}</span>
                );
              })}
            </div>
          )}
          {(f.a < 1 || b.a < 1) && <p className="text-mut small">{d.alphaFootnote}</p>}
        </>
      ) : <p className="status err" role="alert">{d.invalidError}</p>}
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}

function Palette({ value, setValue }: { value: string; setValue: (v: string) => void }) {
  const { lang } = useApp();
  const d = colorDict[lang].palette;
  const c = parseColor(value);
  const [sch, setSch] = useState<Scheme>('triadic');
  const [name, setName] = useState('brand');
  const scale = useMemo(() => (c ? tailwindScale(c) : []), [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const cssVars = scale.map((s) => `  --${name}-${s.step}: ${toHex(s.color, false)};`).join('\n');
  const tw = `${name}: {\n${scale.map((s) => `  ${s.step}: '${toHex(s.color, false)}',`).join('\n')}\n}`;

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <div style={{ flex: 1, minWidth: 260 }}><ColorInput label={d.baseLabel} value={value} onChange={setValue} /></div>
        <label className="inline">{d.schemeLabel}
          <select value={sch} onChange={(e) => setSch(e.target.value as Scheme)}>
            {SCHEMES.map((s) => <option key={s.id} value={s.id}>{d.schemes[s.id] ?? s.label}</option>)}
          </select>
        </label>
      </div>
      {!c ? <p className="status err" role="alert">{d.invalidError}</p> : (
        <>
          <div className="cl-row">{scheme(c, sch).map((x, i) => <Swatch key={i} c={x} />)}</div>
          <h3 style={{ margin: '20px 0 8px' }}>{d.scaleTitle}</h3>
          <div className="cl-row">{scale.map((s) => <Swatch key={s.step} c={s.color} label={String(s.step)} />)}</div>
          <div className="toolbar" style={{ marginTop: 12 }}>
            <label className="inline">{d.nameLabel}<input className="input" style={{ width: 120 }} value={name} onChange={(e) => setName(e.target.value.replace(/[^a-z0-9-]/gi, '').slice(0, 20) || 'brand')} /></label>
            <Copy text={`:root {\n${cssVars}\n}`} label={d.cssVarsLabel} /> <span className="text-mut small">{d.cssVarsLabel}</span>
            <Copy text={tw} label={d.tailwindLabel} /> <span className="text-mut small">{d.tailwindLabel}</span>
          </div>
          <p className="text-mut small">{d.footnote}</p>
        </>
      )}
    </div>
  );
}

export default function Color() {
  const { lang } = useApp();
  const d = colorDict[lang];
  const [tab, setTab] = useState<Tab>('convert');
  const [value, setValue] = useState('#3069e0');
  const [fg, setFg] = useState('#767676');
  const [bg, setBg] = useState('#ffffff');

  return (
    <div>
      <Tabs
        tabs={[
          { id: 'convert' as Tab, label: d.tabs.convert },
          { id: 'contrast' as Tab, label: d.tabs.contrast },
          { id: 'palette' as Tab, label: d.tabs.palette },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'convert' ? <Convert value={value} setValue={setValue} /> : tab === 'contrast' ? <Contrast fg={fg} setFg={setFg} bg={bg} setBg={setBg} /> : <Palette value={value} setValue={setValue} />}
    </div>
  );
}
