'use client';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Tabs from '@/components/Tabs';
import Sel from '@/components/Sel';
import DetailNote from '@/components/DetailNote';
import { CodeOut, ColorInput, Range } from '@/components/Field';
import { useApp } from '@/lib/context';
import {
  ALIGN, DEFAULT_GLASS, DEFAULT_GRADIENT, DEFAULT_LAYOUT, DEFAULT_SHADOW, JUSTIFY, glassDecl, gradientDecl, layoutDecl, radiusDecl, shadowDecl, toCss, toStyle,
  type Decl, type Glass, type Gradient, type Layout, type Radius, type Shadow, type Stop,
} from './lib/css';
import { cssgenDict } from './i18n';

type Tab = 'shadow' | 'gradient' | 'radius' | 'glass' | 'layout';
type Bg = 'light' | 'dark' | 'checker';

function BgPick({ bg, setBg }: { bg: Bg; setBg: (b: Bg) => void }) {
  const d = cssgenDict[useApp().lang];
  return (
    <div className="chips" role="group" aria-label={d.previewBg}>
      {(['light', 'dark', 'checker'] as Bg[]).map((b) => (
        <button key={b} type="button" className={`chip${bg === b ? ' on' : ''}`} aria-pressed={bg === b} onClick={() => setBg(b)}>{b === 'light' ? d.bgLight : b === 'dark' ? d.bgDark : d.bgChecker}</button>
      ))}
    </div>
  );
}

function Output({ selector, setSelector, decls }: { selector: string; setSelector: (s: string) => void; decls: Decl[] }) {
  const d = cssgenDict[useApp().lang];
  return (
    <div className="tool-col">
      <label className="fld"><span>{d.selector}</span><input className="input mono" value={selector} spellCheck={false} onChange={(e) => setSelector(e.target.value)} /></label>
      <CodeOut label={d.css} code={toCss(selector.trim() || '.box', decls)} filename="style.css" mime="text/css" />
    </div>
  );
}

// ---------- box-shadow ----------
const SHADOW_PRESETS: Record<string, Shadow[]> = {
  soft: [{ x: 0, y: 8, blur: 24, spread: 0, color: '#000000', alpha: 0.12, inset: false }],
  layered: [{ x: 0, y: 1, blur: 2, spread: 0, color: '#000000', alpha: 0.07, inset: false }, { x: 0, y: 4, blur: 8, spread: 0, color: '#000000', alpha: 0.07, inset: false }, { x: 0, y: 16, blur: 32, spread: 0, color: '#000000', alpha: 0.1, inset: false }],
  sharp: [{ x: 6, y: 6, blur: 0, spread: 0, color: '#000000', alpha: 1, inset: false }],
  inner: [{ x: 0, y: 2, blur: 8, spread: 0, color: '#000000', alpha: 0.25, inset: true }],
  neon: [{ x: 0, y: 0, blur: 12, spread: 0, color: '#22d3ee', alpha: 0.9, inset: false }, { x: 0, y: 0, blur: 32, spread: 2, color: '#22d3ee', alpha: 0.45, inset: false }],
};
function ShadowPanel({ bg, setBg, selector, setSelector }: PanelProps) {
  const d = cssgenDict[useApp().lang], t = d.shadow;
  const [layers, setLayers] = useState<Shadow[]>([{ ...DEFAULT_SHADOW }]);
  const [sel, setSel] = useState(0);
  const cur = layers[Math.min(sel, layers.length - 1)];
  const set = (p: Partial<Shadow>) => setLayers(layers.map((l, i) => (i === sel ? { ...l, ...p } : l)));
  const decls = shadowDecl(layers);
  return (
    <div className="tool-split">
      <div className="tool-box">
        <div className="cg-layers" role="group" aria-label={t.layers}>
          {layers.map((_, i) => <button key={i} type="button" className={`chip${i === sel ? ' on' : ''}`} aria-pressed={i === sel} onClick={() => setSel(i)}>{t.layer(i + 1)}</button>)}
          {layers.length < 5 && <button type="button" className="link-btn" onClick={() => { setLayers([...layers, { ...DEFAULT_SHADOW }]); setSel(layers.length); }}><Plus size={14} /> {t.add}</button>}
          {layers.length > 1 && <button type="button" className="link-btn" onClick={() => { setLayers(layers.filter((_, i) => i !== sel)); setSel(0); }}><Trash2 size={14} /> {t.remove}</button>}
        </div>
        <Range label={t.x} value={cur.x} min={-60} max={60} unit="px" onChange={(x) => set({ x })} />
        <Range label={t.y} value={cur.y} min={-60} max={60} unit="px" onChange={(y) => set({ y })} />
        <Range label={t.blur} value={cur.blur} min={0} max={100} unit="px" onChange={(blur) => set({ blur })} />
        <Range label={t.spread} value={cur.spread} min={-40} max={60} unit="px" onChange={(spread) => set({ spread })} />
        <Range label={t.alpha} value={cur.alpha} min={0} max={1} step={0.01} onChange={(alpha) => set({ alpha })} />
        <ColorInput label={t.color} value={cur.color} onChange={(color) => set({ color })} />
        <label className="chk"><input type="checkbox" checked={cur.inset} onChange={(e) => set({ inset: e.target.checked })} /> {t.inset}</label>
        <div><div className="text-mut small">{t.presets}</div><div className="chips">{Object.keys(SHADOW_PRESETS).map((k) => <button key={k} type="button" className="chip" onClick={() => { setLayers(SHADOW_PRESETS[k].map((x) => ({ ...x }))); setSel(0); }}>{t.preset[k as keyof typeof t.preset]}</button>)}</div></div>
      </div>
      <div className="tool-col">
        <BgPick bg={bg} setBg={setBg} />
        <div className={`cg-stage ${bg}`}><div className="cg-box" style={{ ...toStyle(decls), borderRadius: 14 }}>{d.sample}</div></div>
        <Output selector={selector} setSelector={setSelector} decls={decls} />
      </div>
    </div>
  );
}

// ---------- gradient ----------
const GRADIENT_PRESETS: Record<string, Gradient> = {
  sunset: { type: 'linear', angle: 135, shape: 'circle', stops: [{ color: '#f59e0b', alpha: 1, pos: 0 }, { color: '#ec4899', alpha: 1, pos: 55 }, { color: '#6366f1', alpha: 1, pos: 100 }] },
  ocean: { type: 'linear', angle: 180, shape: 'circle', stops: [{ color: '#22d3ee', alpha: 1, pos: 0 }, { color: '#1d4ed8', alpha: 1, pos: 100 }] },
  mint: { type: 'linear', angle: 120, shape: 'circle', stops: [{ color: '#bbf7d0', alpha: 1, pos: 0 }, { color: '#34d399', alpha: 1, pos: 100 }] },
  aurora: { type: 'conic', angle: 0, shape: 'circle', stops: [{ color: '#22d3ee', alpha: 1, pos: 0 }, { color: '#a78bfa', alpha: 1, pos: 40 }, { color: '#f472b6', alpha: 1, pos: 70 }, { color: '#22d3ee', alpha: 1, pos: 100 }] },
  mono: { type: 'radial', angle: 0, shape: 'circle', stops: [{ color: '#ffffff', alpha: 1, pos: 0 }, { color: '#111827', alpha: 1, pos: 100 }] },
};
function GradientPanel({ bg, setBg, selector, setSelector }: PanelProps) {
  const d = cssgenDict[useApp().lang], t = d.gradient;
  const [g, setG] = useState<Gradient>(DEFAULT_GRADIENT);
  const [sel, setSel] = useState(0);
  const setStop = (i: number, p: Partial<Stop>) => setG({ ...g, stops: g.stops.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const decls = gradientDecl(g);
  return (
    <div className="tool-split">
      <div className="tool-box">
        <label className="fld"><span>{t.type}</span><Sel value={g.type} onChange={(e) => setG({ ...g, type: e.target.value as Gradient['type'] })}><option value="linear">{t.linear}</option><option value="radial">{t.radial}</option><option value="conic">{t.conic}</option></Sel></label>
        {g.type !== 'radial' && <Range label={t.angle} value={g.angle} min={0} max={360} unit="°" onChange={(angle) => setG({ ...g, angle })} />}
        {g.type === 'radial' && <label className="fld"><span>{t.shape}</span><Sel value={g.shape} onChange={(e) => setG({ ...g, shape: e.target.value as Gradient['shape'] })}><option value="circle">{t.circle}</option><option value="ellipse">{t.ellipse}</option></Sel></label>}
        <div className="cg-stops" role="group" aria-label={t.stops}>
          {g.stops.map((s, i) => (
            <div key={i} className={`cg-stop${i === sel ? ' on' : ''}`} onFocus={() => setSel(i)}>
              <input type="color" aria-label={`${t.color} ${i + 1}`} value={s.color} onChange={(e) => setStop(i, { color: e.target.value })} />
              <input type="range" aria-label={`${t.pos} ${i + 1}`} min={0} max={100} value={s.pos} onChange={(e) => setStop(i, { pos: Number(e.target.value) })} style={{ accentColor: 'var(--ac)' }} />
              <input className="input" aria-label={`${t.alpha} ${i + 1}`} type="number" min={0} max={1} step={0.05} value={s.alpha} onChange={(e) => setStop(i, { alpha: Math.min(1, Math.max(0, Number(e.target.value))) })} style={{ height: 30, padding: '0 6px' }} />
              <button type="button" className="btn" aria-label={t.removeStop} title={t.removeStop} disabled={g.stops.length <= 2} onClick={() => setG({ ...g, stops: g.stops.filter((_, j) => j !== i) })} style={{ height: 30, padding: '0 8px' }}><Trash2 size={14} /></button>
            </div>
          ))}
          {g.stops.length < 8 && <button type="button" className="link-btn" onClick={() => setG({ ...g, stops: [...g.stops, { color: '#ffffff', alpha: 1, pos: 100 }] })}><Plus size={14} /> {t.addStop}</button>}
        </div>
        <div><div className="text-mut small">{t.presets}</div><div className="chips">{Object.keys(GRADIENT_PRESETS).map((k) => <button key={k} type="button" className="chip" onClick={() => setG({ ...GRADIENT_PRESETS[k], stops: GRADIENT_PRESETS[k].stops.map((s) => ({ ...s })) })}>{t.preset[k as keyof typeof t.preset]}</button>)}</div></div>
      </div>
      <div className="tool-col">
        <BgPick bg={bg} setBg={setBg} />
        <div className={`cg-stage ${bg}`}><div className="cg-box" style={{ ...toStyle(decls), width: 260, height: 170, borderRadius: 14, color: '#fff' }}>{d.sample}</div></div>
        <Output selector={selector} setSelector={setSelector} decls={decls} />
      </div>
    </div>
  );
}

// ---------- border-radius ----------
const RADIUS_PRESETS: Record<string, Omit<Radius, 'unit'> & { unit?: Radius['unit'] }> = {
  none: { tl: 0, tr: 0, br: 0, bl: 0 }, soft: { tl: 12, tr: 12, br: 12, bl: 12 }, pill: { tl: 200, tr: 200, br: 200, bl: 200 },
  leaf: { tl: 0, tr: 60, br: 0, bl: 60, unit: '%' }, blob: { tl: 30, tr: 70, br: 40, bl: 60, unit: '%' },
};
function RadiusPanel({ bg, setBg, selector, setSelector }: PanelProps) {
  const d = cssgenDict[useApp().lang], t = d.radius;
  const [r, setR] = useState<Radius>({ tl: 16, tr: 16, br: 16, bl: 16, unit: 'px' });
  const [linked, setLinked] = useState(true);
  const max = r.unit === '%' ? 100 : r.unit === 'rem' ? 10 : 200;
  const setC = (k: 'tl' | 'tr' | 'br' | 'bl', v: number) => setR(linked ? { ...r, tl: v, tr: v, br: v, bl: v } : { ...r, [k]: v });
  const decls = radiusDecl(r);
  return (
    <div className="tool-split">
      <div className="tool-box">
        <div className="row2">
          <label className="fld"><span>{t.unit}</span><Sel value={r.unit} onChange={(e) => setR({ ...r, unit: e.target.value as Radius['unit'] })}><option value="px">px</option><option value="%">%</option><option value="rem">rem</option></Sel></label>
          <label className="chk" style={{ alignSelf: 'end', paddingBottom: 6 }}><input type="checkbox" checked={linked} onChange={(e) => setLinked(e.target.checked)} /> {t.linked}</label>
        </div>
        {linked ? <Range label={t.all} value={r.tl} min={0} max={max} step={r.unit === 'rem' ? 0.25 : 1} unit={r.unit} onChange={(v) => setC('tl', v)} /> : (
          <>
            <Range label={t.tl} value={r.tl} min={0} max={max} step={r.unit === 'rem' ? 0.25 : 1} unit={r.unit} onChange={(v) => setC('tl', v)} />
            <Range label={t.tr} value={r.tr} min={0} max={max} step={r.unit === 'rem' ? 0.25 : 1} unit={r.unit} onChange={(v) => setC('tr', v)} />
            <Range label={t.br} value={r.br} min={0} max={max} step={r.unit === 'rem' ? 0.25 : 1} unit={r.unit} onChange={(v) => setC('br', v)} />
            <Range label={t.bl} value={r.bl} min={0} max={max} step={r.unit === 'rem' ? 0.25 : 1} unit={r.unit} onChange={(v) => setC('bl', v)} />
          </>
        )}
        <div><div className="text-mut small">{t.presets}</div><div className="chips">{Object.keys(RADIUS_PRESETS).map((k) => <button key={k} type="button" className="chip" onClick={() => { const p = RADIUS_PRESETS[k]; setR({ tl: p.tl, tr: p.tr, br: p.br, bl: p.bl, unit: p.unit ?? 'px' }); setLinked(p.tl === p.tr && p.tr === p.br && p.br === p.bl); }}>{t.preset[k as keyof typeof t.preset]}</button>)}</div></div>
      </div>
      <div className="tool-col">
        <BgPick bg={bg} setBg={setBg} />
        <div className={`cg-stage ${bg}`}><div className="cg-box" style={{ ...toStyle(decls), width: 200, height: 160, background: 'linear-gradient(135deg,#6366f1,#ec4899)', color: '#fff' }}>{d.sample}</div></div>
        <Output selector={selector} setSelector={setSelector} decls={decls} />
      </div>
    </div>
  );
}

// ---------- glassmorphism ----------
function GlassPanel({ selector, setSelector }: PanelProps) {
  const d = cssgenDict[useApp().lang], t = d.glass;
  const [g, setG] = useState<Glass>(DEFAULT_GLASS);
  const decls = glassDecl(g);
  return (
    <div className="tool-split">
      <div className="tool-box">
        <Range label={t.alpha} value={g.alpha} min={0} max={1} step={0.01} onChange={(alpha) => setG({ ...g, alpha })} />
        <Range label={t.blur} value={g.blur} min={0} max={40} unit="px" onChange={(blur) => setG({ ...g, blur })} />
        <Range label={t.saturate} value={g.saturate} min={100} max={250} unit="%" onChange={(saturate) => setG({ ...g, saturate })} />
        <Range label={t.border} value={g.borderAlpha} min={0} max={1} step={0.01} onChange={(borderAlpha) => setG({ ...g, borderAlpha })} />
        <Range label={t.radius} value={g.radius} min={0} max={48} unit="px" onChange={(radius) => setG({ ...g, radius })} />
        <ColorInput label={t.color} value={g.color} onChange={(color) => setG({ ...g, color })} />
        <label className="chk"><input type="checkbox" checked={g.shadow} onChange={(e) => setG({ ...g, shadow: e.target.checked })} /> {t.shadow}</label>
        <p className="text-mut small" style={{ margin: 0 }}>{t.note}</p>
      </div>
      <div className="tool-col">
        <div className="cg-glass-bg"><div className="cg-glass" style={toStyle(decls)}><b>{t.title}</b>{t.body}</div></div>
        <Output selector={selector} setSelector={setSelector} decls={decls} />
      </div>
    </div>
  );
}

// ---------- flexbox / grid ----------
function LayoutPanel({ selector, setSelector }: PanelProps) {
  const d = cssgenDict[useApp().lang], t = d.layout;
  const [l, setL] = useState<Layout>(DEFAULT_LAYOUT);
  const [n, setN] = useState(6);
  const decls = layoutDecl(l);
  const sizes = [44, 72, 56, 88, 48, 64];
  return (
    <div className="tool-split">
      <div className="tool-box">
        <label className="fld"><span>{t.mode}</span><Sel value={l.mode} onChange={(e) => setL({ ...l, mode: e.target.value as Layout['mode'] })}><option value="flex">flex</option><option value="grid">grid</option></Sel></label>
        {l.mode === 'flex' ? (
          <div className="row2">
            <label className="fld"><span>{t.direction}</span><Sel value={l.direction} onChange={(e) => setL({ ...l, direction: e.target.value as Layout['direction'] })}>{Object.entries(t.dir).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Sel></label>
            <label className="fld"><span>{t.wrap}</span><Sel value={l.wrap} onChange={(e) => setL({ ...l, wrap: e.target.value as Layout['wrap'] })}><option value="nowrap">nowrap</option><option value="wrap">wrap</option><option value="wrap-reverse">wrap-reverse</option></Sel></label>
          </div>
        ) : (
          <>
            <label className="chk"><input type="checkbox" checked={l.autoFit} onChange={(e) => setL({ ...l, autoFit: e.target.checked })} /> {t.autoFit}</label>
            {l.autoFit ? <Range label={t.minCol} value={l.minCol} min={60} max={300} unit="px" onChange={(minCol) => setL({ ...l, minCol })} /> : <Range label={t.columns} value={l.columns} min={1} max={8} onChange={(columns) => setL({ ...l, columns })} />}
          </>
        )}
        <div className="row2">
          <label className="fld"><span>{t.justify}</span><Sel value={l.justify} onChange={(e) => setL({ ...l, justify: e.target.value })}>{JUSTIFY.map((j) => <option key={j} value={j}>{j}</option>)}</Sel></label>
          <label className="fld"><span>{t.align}</span><Sel value={l.align} onChange={(e) => setL({ ...l, align: e.target.value })}>{ALIGN.map((j) => <option key={j} value={j}>{j}</option>)}</Sel></label>
        </div>
        <Range label={t.gap} value={l.gap} min={0} max={48} unit="px" onChange={(gap) => setL({ ...l, gap })} />
        <Range label={t.items} value={n} min={1} max={12} onChange={setN} />
      </div>
      <div className="tool-col">
        <div className="cg-lay" style={toStyle(decls)}>
          {Array.from({ length: n }, (_, i) => <div key={i} className="cg-item" style={{ minHeight: l.align === 'stretch' ? undefined : sizes[i % sizes.length], minWidth: l.mode === 'flex' ? 56 : undefined }}>{i + 1}</div>)}
        </div>
        <Output selector={selector} setSelector={setSelector} decls={decls} />
      </div>
    </div>
  );
}

interface PanelProps { bg: Bg; setBg: (b: Bg) => void; selector: string; setSelector: (s: string) => void }

export default function CssGen() {
  const { lang } = useApp();
  const d = cssgenDict[lang];
  const [tab, setTab] = useState<Tab>('shadow');
  const [bg, setBg] = useState<Bg>('light');
  const [selector, setSelector] = useState('.box');
  const p = { bg, setBg, selector, setSelector };
  return (
    <div>
      <Tabs tabs={(Object.keys(d.tabs) as Tab[]).map((id) => ({ id, label: d.tabs[id] }))} value={tab} onChange={setTab} />
      {tab === 'shadow' ? <ShadowPanel {...p} /> : tab === 'gradient' ? <GradientPanel {...p} /> : tab === 'radius' ? <RadiusPanel {...p} /> : tab === 'glass' ? <GlassPanel {...p} /> : <LayoutPanel {...p} />}
      <DetailNote>{d.note}</DetailNote>
    </div>
  );
}
