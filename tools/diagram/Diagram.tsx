'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, Code, Columns2, Copy, Download, Eye, History, Link as LinkIcon, Moon, Plus, Save, Trash2, X, ZoomIn, ZoomOut } from 'lucide-react';
import Tabs from '@/components/Tabs';
import DetailNote from '@/components/DetailNote';
import IconMenu from '@/components/IconMenu';
import { useApp } from '@/lib/context';
import { StatusLine, copyText, useStatus } from '../formatter/ui';
import { decodeHash, encodeHash } from '@/lib/hashshare';
import { downloadBlob, downloadText, svgDataUrl, svgSize, svgToPngBlob } from '@/lib/imgexport';
import { KINDS, BLOCKS, parse, serialize, toMermaid, type Ast, type Head, type Kind, type Stmt } from './lib/puml';
import { renderSvg, type Theme } from './lib/render';
import { DEFAULT_CODE, TEMPLATES } from './lib/templates';
import { addPart, apply, blockPair, insertStmts, movePart, moveStmt, newMsg, removePart, removeStmt, renameId } from './lib/builder';
import { diagramDict } from './i18n';

const DOC_KEY = 'tulxit:diagram:doc', HIST_KEY = 'tulxit:diagram:history', MAX_HIST = 10;
const KEYWORDS = ['@startuml', '@enduml', 'title', 'participant', 'actor', 'boundary', 'control', 'entity', 'database', 'collections', 'queue', 'autonumber', 'alt', 'else', 'opt', 'loop', 'par', 'also', 'break', 'critical', 'group', 'end', 'note left of', 'note right of', 'note over', 'ref over', 'activate', 'deactivate', 'destroy', 'return', 'hide footbox'];
const ARROWS: { v: string; dashed: boolean; head: Head }[] = [
  { v: '->', dashed: false, head: 'filled' }, { v: '-->', dashed: true, head: 'filled' }, { v: '->>', dashed: false, head: 'open' },
  { v: '-->>', dashed: true, head: 'open' }, { v: '->x', dashed: false, head: 'lost' }, { v: '-->x', dashed: true, head: 'lost' },
];
type Hist = { t: number; code: string };
const ls = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

export default function Diagram() {
  const { lang } = useApp();
  const d = diagramDict[lang];

  const [code, setCode] = useState(DEFAULT_CODE);
  const [tab, setTab] = useState<'code' | 'builder' | 'templates'>('code');
  const [view, setView] = useState<'split' | 'code' | 'preview'>('split');
  const [theme, setTheme] = useState<Theme>('light');
  const [transparent, setTransparent] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [scale, setScale] = useState(2);
  const [hist, setHist] = useState<Hist[]>([]);
  const [caret, setCaret] = useState(0);
  const [dismissed, setDismissed] = useState('');
  const st = useStatus();
  const ta = useRef<HTMLTextAreaElement | null>(null);
  const pending = useRef<number | null>(null);
  const ready = useRef(false);
  const goodAst = useRef<Ast | null>(null);
  const shared = useRef<string | null>(null);

  useEffect(() => {
    (async () => {
      const sh = await decodeHash('d=', location.hash) as { c?: unknown } | null;
      if (sh && typeof sh.c === 'string') { const c = sh.c.slice(0, 200_000); shared.current = c; setCode(c); }
      else { const s = ls.get(DOC_KEY); if (s) setCode(s); }
      try { const h = JSON.parse(ls.get(HIST_KEY) ?? '[]'); if (Array.isArray(h)) setHist(h.filter((x) => x && typeof x.code === 'string' && typeof x.t === 'number').slice(0, MAX_HIST)); } catch { /* ignore */ }
      ready.current = true;
    })();
  }, []);
  useEffect(() => {
    if (!ready.current) return;
    if (location.hash && shared.current !== code) history.replaceState(null, '', location.pathname + location.search);
    const t = setTimeout(() => ls.set(DOC_KEY, code), 400); return () => clearTimeout(t);
  }, [code]);
  useEffect(() => { if (pending.current !== null && ta.current) { ta.current.setSelectionRange(pending.current, pending.current); pending.current = null; } }, [code]);

  const parsed = useMemo(() => parse(code), [code]);
  if (!parsed.errors.length) goodAst.current = parsed.ast;
  const shown = goodAst.current ?? parsed.ast;
  const svg = useMemo(() => renderSvg(shown, { theme }), [shown, theme]);
  const size = useMemo(() => svgSize(svg), [svg]);

  const word = /[@\w]+$/.exec(code.slice(0, caret))?.[0] ?? '';
  const sugg = useMemo(() => {
    if (word.length < 2 || word === dismissed) return [];
    const pool = [...KEYWORDS, ...shown.parts.map((p) => p.id)];
    return [...new Set(pool)].filter((k) => k.toLowerCase().startsWith(word.toLowerCase()) && k !== word).slice(0, 8);
  }, [word, dismissed, shown]);
  function accept(s: string) { const pos = caret - word.length; pending.current = pos + s.length; setCode(code.slice(0, pos) + s + code.slice(caret)); setCaret(pos + s.length); ta.current?.focus(); }

  const setAst = (a: Ast | null) => { if (!a) return st.err(d.structureError); st.clear(); setCode(serialize(a)); };
  const fileSvg = (bg: boolean) => renderSvg(shown, { theme, background: bg });
  async function exportPng() { try { downloadBlob('diagram.png', await svgToPngBlob(fileSvg(!transparent), scale)); st.ok(d.downloadPngToast(scale)); } catch (e) { st.err(e instanceof Error ? e.message : String(e)); } }
  async function share() {
    const { hash, tooLong } = await encodeHash('d=', { c: code });
    const url = `${location.origin}${location.pathname}#${hash}`;
    if (tooLong) return st.err(d.shareTooLong);
    st.ok((await copyText(url)) ? d.shareCopied : d.manualCopyPrompt); shared.current = code; history.replaceState(null, '', '#' + hash);
  }
  function saveVersion() {
    if (hist[0]?.code === code) return st.ok(d.alreadySaved);
    const next = [{ t: Date.now(), code }, ...hist].slice(0, MAX_HIST); setHist(next); ls.set(HIST_KEY, JSON.stringify(next)); st.ok(d.versionSaved(next.length, MAX_HIST));
  }

  const fmtDate = (t: number) => new Date(t).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID', { dateStyle: 'short', timeStyle: 'short' });

  return (
    <div className="fill-col">
      {/* Catatan tool tampil di sidebar kanan */}
      <DetailNote>{d.footnote}</DetailNote>
      <DetailNote>{d.suggestionsHint}</DetailNote>

      <div className="toolbar tbx" role="toolbar" aria-label={d.toolbarAria}>
        <div className="tbx-grp" role="group">
        <IconBtn label={d.viewSplit} pressed={view === 'split'} onClick={() => setView('split')}><Columns2 size={16} /></IconBtn>
        <IconBtn label={d.viewCode} pressed={view === 'code'} onClick={() => setView('code')}><Code size={16} /></IconBtn>
        <IconBtn label={d.viewPreview} pressed={view === 'preview'} onClick={() => setView('preview')}><Eye size={16} /></IconBtn>
        </div>
        <span className="grow" />
        <div className="tbx-grp" role="group">
        <IconBtn label={d.darkPreview} pressed={theme === 'dark'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}><Moon size={16} /></IconBtn>
        <IconBtn label={d.saveVersion} onClick={saveVersion}><Save size={16} /></IconBtn>
        <IconMenu icon={<History size={16} />} label={d.historyLabel}>
          {(close) => (
            <>
              <div className="menu-opt">{hist.length ? d.versionCount(hist.length) : d.emptyHistory}</div>
              {hist.map((h, i) => (
                <button key={h.t} type="button" role="menuitem" className="menu-item" onClick={() => { setCode(hist[i].code); st.ok(d.versionRestored); close(); }}>{fmtDate(h.t)}</button>
              ))}
            </>
          )}
        </IconMenu>
        </div>
        <div className="tbx-grp" role="group">
        <IconMenu icon={<Download size={16} />} label={d.download}>
          {(close) => (
            <>
              <button type="button" role="menuitem" className="menu-item" onClick={() => { downloadText('diagram.puml', code, 'text/plain'); close(); }}>.puml</button>
              <button type="button" role="menuitem" className="menu-item" onClick={() => { downloadText('diagram.svg', fileSvg(!transparent), 'image/svg+xml'); close(); }}>SVG</button>
              <button type="button" role="menuitem" className="menu-item" onClick={() => { exportPng(); close(); }}>PNG</button>
              <div className="menu-sep" />
              <label className="menu-opt">{d.scaleAria}
                <select aria-label={d.scaleAria} value={scale} onChange={(e) => setScale(Number(e.target.value))}><option value={1}>1x</option><option value={2}>2x</option><option value={3}>3x</option></select>
              </label>
              <label className="menu-opt"><input type="checkbox" checked={transparent} onChange={(e) => setTransparent(e.target.checked)} /> {d.transparentCheckbox}</label>
            </>
          )}
        </IconMenu>
        <IconMenu icon={<Copy size={16} />} label={d.copy}>
          {(close) => (
            <>
              <button type="button" role="menuitem" className="menu-item" onClick={async () => { st.ok((await copyText(code)) ? d.pumlCopied : d.copyFailed); close(); }}>PUML</button>
              <button type="button" role="menuitem" className="menu-item" disabled={!!parsed.errors.length} onClick={async () => { st.ok((await copyText(toMermaid(parsed.ast))) ? d.mermaidCopied : d.copyFailed); close(); }}>Mermaid</button>
            </>
          )}
        </IconMenu>
        <IconBtn label={d.share} onClick={share}><LinkIcon size={16} /></IconBtn>
        </div>
      </div>
      <StatusLine s={st.s} />

      <div className={`dg-panes ${view === 'code' ? 'only-code' : view === 'preview' ? 'only-preview' : ''}`}>
        <div className="dg-code">
          <Tabs tabs={[{ id: 'code', label: d.tabs.code }, { id: 'builder', label: d.tabs.builder }, { id: 'templates', label: d.tabs.templates }]} value={tab} onChange={setTab} />
          {tab === 'code' && (
            <>
              <textarea ref={ta} className="editor dg-editor" aria-label={d.editorAria} spellCheck={false} value={code}
                onChange={(e) => { setCode(e.target.value); setCaret(e.target.selectionStart); setDismissed(''); }}
                onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
                onKeyDown={(e) => { if (e.key === 'Tab' && sugg.length && !e.shiftKey) { e.preventDefault(); accept(sugg[0]); } else if (e.key === 'Escape' && sugg.length) { setDismissed(word); } }} />
              {sugg.length > 0 && (
                <div className="toolbar" style={{ marginBottom: 0 }} aria-label={d.suggestionsAria}>
                  {sugg.map((s, i) => <button key={s} type="button" className="btn" style={{ padding: '2px 8px', fontSize: 12.5 }} onClick={() => accept(s)}>{s}{i === 0 ? ' ⇥' : ''}</button>)}
                </div>
              )}
            </>
          )}
          {tab === 'builder' && <div className="dg-scroll"><Builder ast={parsed.errors.length ? null : parsed.ast} setAst={setAst} /></div>}
          {tab === 'templates' && (
            <div className="dg-scroll">
              <div className="grid2">
                {TEMPLATES.map((t) => (
                  <button key={t.id} type="button" className="snippet" onClick={() => { setCode(t.code); st.clear(); setTab('code'); }}>
                    <b>{t.name}</b>
                    <pre>{t.code.split('\n').slice(0, 8).join('\n')}</pre>
                  </button>
                ))}
              </div>
            </div>
          )}
          {parsed.errors.length > 0 && (
            <div className="status err" role="alert">
              {parsed.errors.slice(0, 5).map((e) => <div key={e.line + e.msg}>{d.errorsLine(e.line, e.msg)}</div>)}
              {parsed.errors.length > 5 && <div>{d.errorsMore(parsed.errors.length - 5)}</div>}
              <div style={{ marginTop: 4 }}>{d.previewFallback}</div>
            </div>
          )}
        </div>
        <div className="dg-prev">
          <span className="dg-prev-head">{d.previewLabel}
            <span className="toolbar" style={{ margin: 0 }}>
              <button type="button" className="link-btn" aria-label={d.zoomOutAria} onClick={() => setZoom(Math.max(0.25, (zoom || 1) - 0.25))}><ZoomOut size={15} /></button>
              <button type="button" className="link-btn" onClick={() => setZoom(0)}>{zoom ? `${Math.round(zoom * 100)}%` : d.zoomFit}</button>
              <button type="button" className="link-btn" aria-label={d.zoomInAria} onClick={() => setZoom(Math.min(3, (zoom || 1) + 0.25))}><ZoomIn size={15} /></button>
            </span>
          </span>
          <div className="dg-view" style={{ background: theme === 'dark' ? '#1e2227' : '#fff' }} aria-label={d.previewImgAria}>
            <img alt={d.previewImgAria} src={svgDataUrl(svg)} style={zoom ? { width: size.w * zoom } : { maxWidth: '100%', height: 'auto' }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, pressed, children }: { label: string; onClick: () => void; pressed?: boolean; children: ReactNode }) {
  return <button type="button" className={pressed === undefined ? 'btn' : 'btn tb-toggle'} onClick={onClick} aria-label={label} title={label} aria-pressed={pressed}>{children}</button>;
}

function ColorPick({ value, fallback, label, clearLabel, onChange }: { value?: string; fallback: string; label: string; clearLabel: string; onChange: (c: string | undefined) => void }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
      <input type="color" aria-label={label} title={label} value={value ?? fallback} onChange={(e) => onChange(e.target.value)}
        style={{ width: 30, height: 28, padding: 0, border: '1px solid var(--line, #cbd5e1)', borderRadius: 6, background: 'none', cursor: 'pointer', opacity: value ? 1 : 0.5 }} />
      {value && <button type="button" className="link-btn" aria-label={clearLabel} title={clearLabel} onClick={() => onChange(undefined)}><X size={12} /></button>}
    </span>
  );
}

function Builder({ ast, setAst }: { ast: Ast | null; setAst: (a: Ast | null) => void }) {
  const { lang } = useApp();
  const d = diagramDict[lang].builder;
  const [idErr, setIdErr] = useState('');
  if (!ast) return <p className="text-mut">{d.fixErrorsPrompt}</p>;
  const ids = ast.parts.map((p) => p.id);
  const sel = (v: string, on: (x: string) => void, label: string) => <select aria-label={label} className="input" value={v} onChange={(e) => on(e.target.value)}>{ids.map((i) => <option key={i} value={i}>{i}</option>)}</select>;
  const patch = (i: number, p: Partial<Stmt>) => setAst(apply(ast, (c) => { Object.assign(c.stmts[i], p); }));
  let depth = 0;
  return (
    <div>
      <p className="text-mut" style={{ fontSize: 12.5, margin: '0 0 8px', fontWeight: 400 }}>{d.hint}</p>
      <h2 style={{ fontSize: 15 }}>{d.participants}</h2>
      {ast.parts.map((p, i) => (
        <div key={p.id} className="form-row" style={{ gap: 6, marginBottom: 6 }}>
          <select aria-label={`Jenis ${p.id}`} className="input" value={p.kind} onChange={(e) => setAst(apply(ast, (c) => { c.parts[i].kind = e.target.value as Kind; }))}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
          <input aria-label={`ID ${p.id}`} className="input mono narrow" defaultValue={p.id} key={p.id} onBlur={(e) => { if (e.target.value === p.id) return; const r = renameId(ast, p.id, e.target.value.trim()); if (!r) { setIdErr(d.invalidId(e.target.value)); e.target.value = p.id; } else { setIdErr(''); setAst(r); } }} />
          <input aria-label={`Label ${p.id}`} className="input" style={{ flex: 1, minWidth: 100 }} value={p.label} onChange={(e) => setAst(apply(ast, (c) => { c.parts[i].label = e.target.value; }))} />
          <ColorPick value={p.color} fallback="#e8eefc" label={d.colorAria(p.id)} clearLabel={d.clearColorAria(p.id)} onChange={(c) => setAst(apply(ast, (x) => { if (c) x.parts[i].color = c; else delete x.parts[i].color; }))} />
          <button type="button" className="link-btn" aria-label={d.moveUpAria(p.id)} onClick={() => setAst(movePart(ast, p.id, -1))}><ArrowUp size={14} /></button>
          <button type="button" className="link-btn" aria-label={d.moveDownAria(p.id)} onClick={() => setAst(movePart(ast, p.id, 1))}><ArrowDown size={14} /></button>
          <button type="button" className="link-btn" aria-label={d.deleteAria(p.id)} onClick={() => setAst(removePart(ast, p.id))}><Trash2 size={14} /></button>
        </div>
      ))}
      {idErr && <p className="status err" role="alert">{idErr}</p>}
      <button type="button" className="btn" onClick={() => setAst(addPart(ast))}><Plus size={14} /> {d.addParticipant}</button>
      <h2 style={{ fontSize: 15, marginTop: 16 }}>{d.steps}</h2>
      {ast.stmts.map((s, i) => {
        if (s.k === 'end' || s.k === 'else') depth = Math.max(0, depth - (s.k === 'end' ? 1 : 0));
        const pad = (s.k === 'else' ? Math.max(0, depth - 1) : depth) * 14;
        if (s.k === 'block') depth++;
        const L = d.stepIndex(i + 1);
        let body;
        if (s.k === 'msg') {
          const av = ARROWS.find((a) => a.dashed === s.dashed && a.head === s.head)!.v;
          body = <>
            {sel(s.from, (v) => patch(i, { from: v }), `Dari, ${L}`)}
            <select aria-label={`Panah, ${L}`} className="input" value={av} onChange={(e) => { const a = ARROWS.find((x) => x.v === e.target.value)!; patch(i, { dashed: a.dashed, head: a.head }); }}>{ARROWS.map((a) => <option key={a.v}>{a.v}</option>)}</select>
            {sel(s.to, (v) => patch(i, { to: v }), `Ke, ${L}`)}
            <select aria-label={`Aktivasi, ${L}`} className="input narrow" value={s.act ?? ''} onChange={(e) => setAst(apply(ast, (c) => { const m = c.stmts[i] as typeof s; if (e.target.value) m.act = e.target.value as typeof s.act; else delete m.act; }))}><option value="">—</option><option>++</option><option>--</option></select>
            <input aria-label={`Teks, ${L}`} className="input" style={{ flex: 1, minWidth: 100 }} value={s.text} onChange={(e) => patch(i, { text: e.target.value })} />
          </>;
        } else if (s.k === 'note') {
          body = <>
            <select aria-label={`Posisi, ${L}`} className="input" value={`${s.shape} ${s.side}`} onChange={(e) => { const [shape, side] = e.target.value.split(' '); patch(i, { shape, side } as Partial<Stmt>); }}><option>note left</option><option>note right</option><option>note over</option><option>ref over</option></select>
            {sel(s.on[0], (v) => patch(i, { on: [v, ...s.on.slice(1)] } as Partial<Stmt>), `Target, ${L}`)}
            <input aria-label={`Teks, ${L}`} className="input" style={{ flex: 1, minWidth: 100 }} value={s.text} onChange={(e) => patch(i, { text: e.target.value })} />
          </>;
        } else if (s.k === 'block') {
          body = <><select aria-label={`Jenis blok, ${L}`} className="input" value={s.type} onChange={(e) => patch(i, { type: e.target.value } as Partial<Stmt>)}>{BLOCKS.map((b) => <option key={b}>{b}</option>)}</select>
            <input aria-label={`Label, ${L}`} className="input" style={{ flex: 1, minWidth: 100 }} value={s.label} onChange={(e) => patch(i, { label: e.target.value })} /></>;
        } else if (s.k === 'else') {
          body = <><span className="mono">{s.word}</span><input aria-label={`Label, ${L}`} className="input" style={{ flex: 1, minWidth: 100 }} value={s.label} onChange={(e) => patch(i, { label: e.target.value })} /></>;
        } else if (s.k === 'end') body = <span className="mono text-mut">end</span>;
        else if (s.k === 'activate' || s.k === 'deactivate' || s.k === 'destroy') body = <><span className="mono">{s.k}</span>{sel(s.who, (v) => patch(i, { who: v } as Partial<Stmt>), `Participant, ${L}`)}</>;
        else if (s.k === 'divider' || s.k === 'delay') body = <><span className="mono">{s.k === 'divider' ? '==' : '...'}</span><input aria-label={`Teks, ${L}`} className="input" style={{ flex: 1, minWidth: 100 }} value={s.text} onChange={(e) => patch(i, { text: e.target.value })} /></>;
        else if (s.k === 'space') body = <><span className="mono">spasi</span><input aria-label={`Piksel, ${L}`} type="number" min={1} max={400} className="input narrow" value={s.px} onChange={(e) => patch(i, { px: Math.max(1, Math.min(400, Number(e.target.value) || 1)) } as Partial<Stmt>)} /></>;
        else if (s.k === 'autonumber') body = <><span className="mono">autonumber</span><input aria-label={`Mulai, ${L}`} type="number" min={1} className="input narrow" value={s.start} onChange={(e) => patch(i, { start: Math.max(1, Number(e.target.value) || 1) } as Partial<Stmt>)} /><input aria-label={`Langkah, ${L}`} type="number" min={1} className="input narrow" value={s.step} onChange={(e) => patch(i, { step: Math.max(1, Number(e.target.value) || 1) } as Partial<Stmt>)} /></>;
        const colorable = s.k === 'msg' || s.k === 'note' || s.k === 'block';
        const sc = colorable ? (s as { color?: string }).color : undefined;
        return (
          <div key={i} className="form-row" style={{ gap: 6, marginBottom: 6, paddingLeft: pad }}>
            {body}
            {colorable && <ColorPick value={sc} fallback={s.k === 'msg' ? '#334155' : s.k === 'note' ? '#fff8c5' : '#cbd5e1'} label={d.colorAria(L)} clearLabel={d.clearColorAria(L)} onChange={(c) => setAst(apply(ast, (x) => { const t = x.stmts[i] as { color?: string }; if (c) t.color = c; else delete t.color; }))} />}
            <button type="button" className="link-btn" aria-label={d.moveUpAria(L)} onClick={() => setAst(moveStmt(ast, i, -1))}><ArrowUp size={14} /></button>
            <button type="button" className="link-btn" aria-label={d.moveDownAria(L)} onClick={() => setAst(moveStmt(ast, i, 1))}><ArrowDown size={14} /></button>
            <button type="button" className="link-btn" aria-label={`Sisipkan pesan setelah ${L}`} onClick={() => ids.length && setAst(insertStmts(ast, i + 1, [newMsg(ast)]))}><Plus size={14} /></button>
            <button type="button" className="link-btn" aria-label={d.deleteAria(L)} onClick={() => setAst(removeStmt(ast, i))}><Trash2 size={14} /></button>
          </div>
        );
      })}
      <div className="toolbar" style={{ marginTop: 8 }}>
        <button type="button" className="btn" disabled={!ids.length} onClick={() => setAst(insertStmts(ast, ast.stmts.length, [newMsg(ast)]))}><Plus size={14} /> Pesan</button>
        <button type="button" className="btn" disabled={!ids.length} onClick={() => setAst(insertStmts(ast, ast.stmts.length, [{ k: 'note', shape: 'note', side: 'over', on: [ids[0]], text: 'catatan' }]))}><Plus size={14} /> Catatan</button>
        <button type="button" className="btn" onClick={() => setAst(insertStmts(ast, ast.stmts.length, blockPair('alt')))}><Plus size={14} /> {d.blockType}</button>
        <button type="button" className="btn" onClick={() => setAst(insertStmts(ast, ast.stmts.length, [{ k: 'divider', text: 'Fase' }]))}><Plus size={14} /> Pemisah</button>
      </div>
    </div>
  );
}
