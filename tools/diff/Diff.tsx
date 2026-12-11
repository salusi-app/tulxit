'use client';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeftRight, ChevronDown, ChevronUp, Copy, Sparkles, Trash2, Upload } from 'lucide-react';
import Tabs from '@/components/Tabs';
import DetailNote from '@/components/DetailNote';
import { diffText, normalizeJson, sortKeysDeep, unifiedPatch, type DiffResult, type Seg } from './lib/diff';
import { LANGS, detectLang, tokenize, type Token } from '../codesnap/lib/highlight';
import { cellParts, changeBlocks, collapse, itemIndexOfRow, maxCols, showAll } from './lib/view';
import { copyText } from '../formatter/ui';
import { useDiffI18n } from './i18n';

type Mode = 'text' | 'json' | 'yaml';
type View = 'side' | 'unified';
const SAMPLE_A = '{\n  "nama": "Tulxit",\n  "versi": "1.0",\n  "tool": ["crypto", "time"],\n  "aktif": true\n}';
const SAMPLE_B = '{\n  "aktif": true,\n  "versi": "1.1",\n  "nama": "Tulxit",\n  "tool": ["crypto", "time", "diff"]\n}';
const CONTEXT = 3;

async function normalize(text: string, mode: Mode, sort: boolean): Promise<string> {
  if (mode === 'json') return normalizeJson(text, sort);
  if (mode === 'yaml') {
    if (!text.trim()) return '';
    const { parse, stringify } = await import('yaml');
    let v: unknown;
    try { v = parse(text); } catch (e) { throw new Error(`YAML tidak valid: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`); }
    return stringify(sort ? sortKeysDeep(v) : v, { lineWidth: 0 }).replace(/\n$/, '');
  }
  return text;
}

function Cell({ text, segs, toks, cls }: { text: string; segs?: Seg[]; toks?: Token[]; cls: string }) {
  return <>{cellParts(text, segs, toks).map((x, i) => { const c = [x.t !== 'text' ? `tk-${x.t}` : '', x.changed ? cls : ''].filter(Boolean).join(' '); return <span key={i} className={c || undefined}>{x.s}</span>; })}</>;
}

const MAX_HIGHLIGHT_CHARS = 100_000;

function FileBtn({ onText, label }: { onText: (t: string) => void; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className="link-btn" onClick={() => ref.current?.click()}><Upload size={14} /> {label}</button>
      <input ref={ref} type="file" hidden aria-label={label} onChange={async (e) => { const f = e.target.files?.[0]; if (f) onText(await f.text()); e.target.value = ''; }} />
    </>
  );
}

export default function Diff() {
  const { t } = useDiffI18n();
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [mode, setMode] = useState<Mode>('text');
  const [view, setView] = useState<View>('side');
  const [ignoreWs, setIgnoreWs] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [sortKeys, setSortKeys] = useState(true);
  const [hideSame, setHideSame] = useState(true);
  const [norm, setNorm] = useState<{ a: string; b: string; err?: string }>({ a: '', b: '' });
  const [copied, setCopied] = useState(false);
  const [wrap, setWrap] = useState(true);
  const [lang, setLang] = useState('auto');
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const [cur, setCur] = useState(-1);
  const [limit, setLimit] = useState(3000);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try { const [na, nb] = await Promise.all([normalize(a, mode, sortKeys), normalize(b, mode, sortKeys)]); if (live) setNorm({ a: na, b: nb }); }
      catch (e) { if (live) setNorm({ a: '', b: '', err: e instanceof Error ? e.message : String(e) }); }
    })();
    return () => { live = false; };
  }, [a, b, mode, sortKeys]);

  const result: DiffResult | null = useMemo(() => (norm.err ? null : diffText(norm.a, norm.b, { ignoreWhitespace: ignoreWs, ignoreCase })), [norm, ignoreWs, ignoreCase]);
  const patch = useMemo(() => (result ? unifiedPatch(result, 'a/teks-a', 'b/teks-b') : ''), [result]);
  const blocks = useMemo(() => changeBlocks(result?.rows ?? []), [result]);
  useEffect(() => { setExpanded(new Set()); setCur(-1); setLimit(3000); }, [result]);
  const items = useMemo(() => (result ? (hideSame ? collapse(result.rows, CONTEXT, expanded) : showAll(result.rows)) : []), [result, hideSame, expanded]);
  const shown = items.slice(0, limit);
  const langId = useMemo(() => {
    if (lang === 'off' || norm.a.length + norm.b.length > MAX_HIGHLIGHT_CHARS) return null;
    if (lang !== 'auto') return lang;
    if (mode !== 'text') return mode;
    const g = detectLang((norm.a + '\n' + norm.b).slice(0, 20_000));
    return g === 'plain' ? null : g;
  }, [lang, mode, norm]);
  const tokA = useMemo(() => (langId ? tokenize(norm.a, langId) : null), [langId, norm.a]);
  const tokB = useMemo(() => (langId ? tokenize(norm.b, langId) : null), [langId, norm.b]);
  const cols = useMemo(() => maxCols(result?.rows ?? []), [result]);
  const nChanges = blocks.starts.length;
  function go(delta: number) {
    if (!nChanges) return;
    const next = cur < 0 ? (delta > 0 ? 0 : nChanges - 1) : (cur + delta + nChanges) % nChanges;
    const at = itemIndexOfRow(items, blocks.starts[next]);
    if (at >= limit) setLimit(at + 500);
    setCur(next);
  }
  useEffect(() => { if (cur >= 0) boxRef.current?.querySelector(`[data-chg-start="${cur}"]`)?.scrollIntoView({ block: 'center' }); }, [cur, limit]);
  const empty = !a && !b;

  return (
    <div className="fill-col diff-fill" onKeyDown={(e) => { if (e.key === 'F7') { e.preventDefault(); go(e.shiftKey ? -1 : 1); } }}>
      {/* Catatan tool tampil di sidebar kanan (panel Detail) */}
      <DetailNote>{t.footerNote}</DetailNote>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <Tabs tabs={[{ id: 'text' as Mode, label: t.tabText }, { id: 'json' as Mode, label: 'JSON' }, { id: 'yaml' as Mode, label: 'YAML' }]} value={mode} onChange={setMode} />
        <span className="grow" />
        <button type="button" className="btn" aria-label={t.exampleBtn} title={t.exampleBtn} onClick={() => { setA(SAMPLE_A); setB(SAMPLE_B); setMode('json'); }}><Sparkles size={16} /></button>
        <button type="button" className="btn" aria-label={t.swapBtn} title={t.swapBtn} onClick={() => { const tmp = a; setA(b); setB(tmp); }}><ArrowLeftRight size={16} /></button>
        <button type="button" className="btn" aria-label={t.clearBtn} title={t.clearBtn} onClick={() => { setA(''); setB(''); }}><Trash2 size={16} /></button>
      </div>
      <div className="fmt-bar">
        <div className="fmt-chips">
          <label className="chk fmt-chip"><input type="checkbox" checked={ignoreWs} onChange={(e) => setIgnoreWs(e.target.checked)} /><span>{t.ignoreWs}</span></label>
          <label className="chk fmt-chip"><input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} /><span>{t.ignoreCase}</span></label>
          {mode !== 'text' && <label className="chk fmt-chip"><input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} /><span>{t.sortKeys}</span></label>}
          <label className="chk fmt-chip"><input type="checkbox" checked={hideSame} onChange={(e) => setHideSame(e.target.checked)} /><span>{t.hideSame}</span></label>
          <label className="chk fmt-chip"><input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} /><span>{t.wrapLines}</span></label>
        </div>
        <label className="fmt-sel-label">
          <span>{t.syntaxLabel}</span>
          <span className="sel-wrap">
            <select className="sel fmt-sel" aria-label={t.syntaxLabel} value={lang} onChange={(e) => setLang(e.target.value)}><option value="auto">{t.syntaxAuto}</option><option value="off">{t.syntaxOff}</option>{LANGS.filter((l) => l.id !== 'plain').map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          </span>
        </label>
        <label className="fmt-sel-label">
          <span>{t.viewLabel}</span>
          <span className="sel-wrap">
            <select className="sel fmt-sel" value={view} onChange={(e) => setView(e.target.value as View)}><option value="side">{t.viewSide}</option><option value="unified">{t.viewUnified}</option></select>
          </span>
        </label>
      </div>

      <div className="panes">
        <div className="pane"><span>{t.labelA} <FileBtn onText={setA} label={t.uploadA} /></span><textarea className="editor small-editor" aria-label={t.labelA} spellCheck={false} value={a} onChange={(e) => setA(e.target.value)} /></div>
        <div className="pane"><span>{t.labelB} <FileBtn onText={setB} label={t.uploadB} /></span><textarea className="editor small-editor" aria-label={t.labelB} spellCheck={false} value={b} onChange={(e) => setB(e.target.value)} /></div>
      </div>

      {norm.err && <p className="status err" role="alert">{norm.err}</p>}
      {result && !empty && (
        <div className="toolbar" style={{ marginTop: 12 }}>
          {result.identical ? <span className="status ok" role="status" style={{ margin: 0 }}>{t.identical}</span>
            : <span role="status"><b className="df-add-t">+{result.added}</b> {t.changesSummary(result.added, result.removed).replace(`+${result.added} `, '').replace(` −${result.removed} `, ' · ')}</span>}
          <span className="grow" />
          {view === 'side' && !result.identical && (
            <span className="toolbar" style={{ margin: 0 }} role="group" aria-label={t.changeNav}>
              <button type="button" className="btn" aria-label={t.prevChg} title={t.prevChg} onClick={() => go(-1)}><ChevronUp size={16} /></button>
              <span role="status" aria-live="polite" data-testid="chg-pos">{cur >= 0 ? t.changePos(cur, nChanges) : t.totalChanges(nChanges)}</span>
              <button type="button" className="btn" aria-label={t.nextChg} title={t.nextChg} onClick={() => go(1)}><ChevronDown size={16} /></button>
            </span>
          )}
          <button type="button" className="btn" disabled={!patch} onClick={async () => { setCopied(await copyText(patch)); setTimeout(() => setCopied(false), 1200); }}><Copy size={16} /> {copied ? t.copiedPatch : t.copyPatch}</button>
        </div>
      )}

      {result && !empty && !result.identical && view === 'side' && (
        <div className={`df${wrap ? '' : ' nowrap'}`} ref={boxRef} role="table" aria-label={t.viewSide} style={{ '--df-cols': cols } as CSSProperties}>
          {shown.map((it) => it.kind === 'gap' ? (
            <div key={`g${it.from}`} role="row"><div role="cell"><button type="button" className="df-gap" onClick={() => setExpanded((s) => new Set(s).add(it.from))}>{t.hiddenLines(it.n)}</button></div></div>
          ) : (
            <div key={it.idx} className={`df-row ${it.row.type}${blocks.blockOf[it.idx] === cur && cur >= 0 ? ' cur' : ''}`} role="row" data-chg-start={blocks.starts[blocks.blockOf[it.idx]] === it.idx ? blocks.blockOf[it.idx] : undefined}>
              <div className="df-no">{it.row.left?.no ?? ''}</div>
              <div className={`df-cell ${it.row.type === 'del' || it.row.type === 'mod' ? 'del' : ''}`}>{it.row.left && <Cell text={it.row.left.text} segs={it.row.left.segs} toks={tokA?.[it.row.left.no - 1]} cls="df-ch-del" />}</div>
              <div className="df-no">{it.row.right?.no ?? ''}</div>
              <div className={`df-cell ${it.row.type === 'add' || it.row.type === 'mod' ? 'add' : ''}`}>{it.row.right && <Cell text={it.row.right.text} segs={it.row.right.segs} toks={tokB?.[it.row.right.no - 1]} cls="df-ch-add" />}</div>
            </div>
          ))}
          {items.length > shown.length && <div className="df-gap">{t.showingBlocks(shown.length, items.length)}<button type="button" className="link-btn" onClick={() => setLimit((n) => n + 3000)}>{t.showMore}</button>{t.fullResultHint}</div>}
        </div>
      )}
      {result && !empty && !result.identical && view === 'unified' && (
        <pre className="df-unified" aria-label={t.viewUnified}>{patch.split('\n').map((l, i) => <div key={i} className={l.startsWith('+') && !l.startsWith('+++') ? 'add' : l.startsWith('-') && !l.startsWith('---') ? 'del' : l.startsWith('@@') ? 'hunk' : ''}>{l || ' '}</div>)}</pre>
      )}
    </div>
  );
}
