'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, Eraser, Palette, Pencil, Trash2, Type, Undo2 } from 'lucide-react';
import { StatusLine, useStatus } from '../formatter/ui';
import { useApp } from '@/lib/context';
import { idbDelete, idbGet, idbPut } from '@/lib/idb';
import { approxBytes, assertRoom } from '@/lib/quota';
import { downloadBlob } from '@/lib/imgexport';
import { COLORS, DEFAULT_COLOR, DEFAULT_SIZE, LINE_HEIGHT, MAX_OPS, MAX_SIZE, MAX_TEXT_CHARS, MIN_SIZE, PAGE_MAX, addPoint, contentBounds, drawAll, drawDot, drawLabel, drawLastSegment, eraserWidth, exportRect, fontCss, fontFamily, parseOps, penWidth, textPx, type Label, type Op, type Stroke, type ToolId } from './lib/draw';
import { coretDict } from './i18n';

const DOC_ID = 'coret-main';
const UNDO_MAX = 100;
const SAVE_DELAY_MS = 300;
const MIN_W = 200, MIN_H = 280, BOTTOM_GAP = 16;
const r1 = (n: number) => Math.round(n * 10) / 10;
const clampPage = (n: number) => Math.max(-50, Math.min(PAGE_MAX + 50, n));

export default function Coret() {
  const { lang } = useApp();
  const d = coretDict[lang];

  const [tool, setTool] = useState<ToolId>('pencil');
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [size, setSize] = useState(DEFAULT_SIZE);
  const [palette, setPalette] = useState(false);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [saved, setSaved] = useState<number | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [edit, setEdit] = useState<{ x: number; y: number; id: number } | null>(null);
  const st = useStatus();
  const wrap = useRef<HTMLDivElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const ops = useRef<Op[]>([]);
  const past = useRef<Op[][]>([]);
  const live = useRef<Stroke | null>(null);
  const extra = useRef('');
  const loaded = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const editSeq = useRef(0);
  const draft = useRef('');
  const boxRef = useRef(box);

  const ctx = () => canvas.current?.getContext('2d') ?? null;
  const redraw = useCallback(() => { const c = ctx(); if (!c) return; const b = boxRef.current; c.clearRect(0, 0, b.w, b.h); drawAll(c, ops.current, extra.current); }, []);

  const save = useCallback(async () => {
    timer.current = null; if (!loaded.current) return;
    const cur = ops.current;
    try {
      if (!cur.length) await idbDelete('documents', DOC_ID);
      else { await assertRoom(approxBytes(cur)); await idbPut('documents', { id: DOC_ID, tool: 'coret', v: 1, updated: Date.now(), ops: cur }); }
      setSaved(Date.now());
    } catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const scheduleSave = useCallback(() => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(save, SAVE_DELAY_MS); }, [save]);

  const setOps = useCallback((next: Op[], undoable: boolean, repaint: boolean) => {
    if (undoable) { past.current.push(ops.current); if (past.current.length > UNDO_MAX) past.current.shift(); }
    ops.current = next; setCount(next.length); setCanUndo(past.current.length > 0);
    if (repaint) redraw();
    scheduleSave();
  }, [redraw, scheduleSave]);

  useEffect(() => {
    const w = wrap.current; if (!w) return;
    const fit = () => {
      const cont = w.closest('.content-scroll') as HTMLElement | null;
      const top = cont ? w.getBoundingClientRect().top - cont.getBoundingClientRect().top + cont.scrollTop : w.getBoundingClientRect().top + window.scrollY;
      const avail = (cont ? cont.clientHeight : window.innerHeight) - top - BOTTOM_GAP;
      const next = { w: Math.max(MIN_W, Math.floor(w.clientWidth)), h: Math.max(MIN_H, Math.floor(avail)) };
      setBox((p) => (p.w === next.w && p.h === next.h ? p : next));
    };
    fit();
    const ro = new ResizeObserver(fit); const cont = w.closest('.content-scroll'); ro.observe(cont ?? document.documentElement);
    window.addEventListener('resize', fit);
    return () => { ro.disconnect(); window.removeEventListener('resize', fit); };
  }, []);

  useEffect(() => {
    boxRef.current = box; const c = canvas.current; if (!c || !box.w) return;
    const dpr = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));
    c.width = Math.round(box.w * dpr); c.height = Math.round(box.h * dpr); c.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }, [box, redraw]);

  useEffect(() => {
    extra.current = getComputedStyle(document.documentElement).getPropertyValue('--font-comic').trim();
    void document.fonts?.load(fontCss(20, extra.current), 'Aa').then(() => redraw()).catch(() => {});
    (async () => {
      try { const row = await idbGet<{ ops?: unknown }>('documents', DOC_ID); const l = parseOps(row?.ops); ops.current = l; setCount(l.length); redraw(); }
      catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
      finally { loaded.current = true; setReady(true); }
    })();
    return () => { if (timer.current) { clearTimeout(timer.current); void save(); } };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pos = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = canvas.current!.getBoundingClientRect(); const b = boxRef.current;
    return [clampPage((e.clientX - r.left) * (b.w / (r.width || b.w))), clampPage((e.clientY - r.top) * (b.h / (r.height || b.h)))];
  };

  const commitText = useCallback(() => {
    const e = editRef.current; if (!e) return;
    editRef.current = null; setEdit(null);
    const t = draft.current.replace(/\s+$/, '').slice(0, MAX_TEXT_CHARS); draft.current = '';
    if (!t.trim()) return;
    if (ops.current.length >= MAX_OPS) return st.err(d.tooManyOps(MAX_OPS));
    const l: Label = { k: 't', c: color, s: textPx(size), x: r1(e.x), y: r1(e.y), t };
    const c = ctx(); if (c) drawLabel(c, l, extra.current);
    setOps([...ops.current, l], true, false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color, size, setOps, d]);

  const cancelText = () => { editRef.current = null; draft.current = ''; setEdit(null); };
  const beginText = (x: number, y: number) => {
    commitText();
    const b = boxRef.current;
    const e = { x: Math.max(0, Math.min(b.w - 20, x)), y: Math.max(0, Math.min(b.h - 20, y)), id: ++editSeq.current }; editRef.current = e; draft.current = ''; setEdit(e);
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const [x, y] = pos(e); setPalette(false); e.preventDefault();
    if (tool === 'text') return beginText(x, y);
    commitText();
    canvas.current!.setPointerCapture(e.pointerId);
    const s: Stroke = { k: 's', e: tool === 'eraser', c: color, w: tool === 'eraser' ? eraserWidth(size) : penWidth(size), p: [r1(x), r1(y)] };
    live.current = s; const c = ctx(); if (c) drawDot(c, s);
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = live.current, c = ctx(); if (!s || !c) return;
    const list = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of list.length ? list : [e.nativeEvent]) { const [x, y] = pos(ev); if (addPoint(s, x, y)) drawLastSegment(c, s); }
  };
  const up = () => {
    const s = live.current; live.current = null; if (!s) return;
    if (ops.current.length >= MAX_OPS) { st.err(d.tooManyOps(MAX_OPS)); redraw(); return; }
    setOps([...ops.current, s], true, false);
  };

  const undo = useCallback(() => { const prev = past.current.pop(); if (!prev) return; cancelText(); ops.current = prev; setCount(prev.length); setCanUndo(past.current.length > 0); redraw(); scheduleSave(); }, [redraw, scheduleSave]);
  const clearAll = () => { commitText(); if (!ops.current.length) return; setOps([], true, true); st.ok(d.clearedMsg); };
  const selectTool = (t: ToolId) => { if (t !== 'text') commitText(); setTool(t); setPalette(false); };
  const pickColor = (c: string, close = true) => { setColor(c); if (tool === 'eraser') setTool('pencil'); if (close) setPalette(false); };

  useEffect(() => {
    const flush = () => { if (timer.current) { clearTimeout(timer.current); void save(); } };
    const vis = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', vis); };
  }, [save]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target; if (t instanceof HTMLTextAreaElement || t instanceof HTMLInputElement) return;
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [undo]);

  async function exportPng() {
    commitText();
    if (!ops.current.length) return st.err(d.noOpsToDownload);
    try {
      await document.fonts?.ready;
      const probe = document.createElement('canvas').getContext('2d')!;
      const r = exportRect(contentBounds(probe, ops.current, extra.current), boxRef.current.w, boxRef.current.h);
      const S = r.w * 2 > 8000 || r.h * 2 > 8000 ? 1 : 2;
      if (r.w * S > 16000 || r.h * S > 16000) throw new Error(d.tooLargeToDownload);
      const ink = document.createElement('canvas'); ink.width = r.w * S; ink.height = r.h * S;
      const ic = ink.getContext('2d')!; ic.scale(S, S); ic.translate(-r.x, -r.y); drawAll(ic, ops.current, extra.current);
      const out = document.createElement('canvas'); out.width = ink.width; out.height = ink.height;
      const oc = out.getContext('2d')!; oc.fillStyle = '#ffffff'; oc.fillRect(0, 0, out.width, out.height); oc.drawImage(ink, 0, 0);
      const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/png'));
      if (!blob) throw new Error(d.exportFailed);
      downloadBlob(`coret-${new Date().toISOString().slice(0, 16).replace(/\D/g, '')}.png`, blob); st.ok(d.pngDownloaded);
    } catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }

  const tools: [ToolId, string, string, typeof Pencil][] = [
    ['pencil', d.pencilLabel, d.pencilTip, Pencil],
    ['text', d.textLabel, d.textTip, Type],
    ['eraser', d.eraserLabel, d.eraserTip, Eraser],
  ];
  const stack = fontFamily(extra.current);

  return (
    <div className="co">
      <div className="co-bar" role="toolbar" aria-label={d.toolbarAria}>
        {tools.map(([id, label, tip, Icon]) => (
          <button key={id} type="button" className="co-tool co-icon" aria-label={label} title={tip} aria-pressed={tool === id} onClick={() => selectTool(id)}><Icon size={15} /></button>
        ))}
        <span className="md-sep" aria-hidden="true" />
        <span className="co-palwrap">
          <button type="button" className="co-tool co-icon co-icon-wide" aria-label={d.colorLabel} title={d.colorTip} aria-haspopup="true" aria-expanded={palette} onClick={() => setPalette((v) => !v)} onKeyDown={(e) => { if (e.key === 'Escape') setPalette(false); }}>
            <Palette size={15} /><span className="co-dot" style={{ background: color }} aria-hidden="true" />
          </button>
          {palette && (
            <div className="co-pop" role="group" aria-label={d.chooseColor} onKeyDown={(e) => { if (e.key === 'Escape') setPalette(false); }}>
              {COLORS.map((c) => <button key={c} type="button" className="cs-sw" aria-label={d.colorSwatchAria(c)} aria-pressed={color === c} title={c} style={{ background: c }} onClick={() => pickColor(c)} />)}
              <label className="inline">{d.moreColors} <input type="color" aria-label={d.customColorAria} value={color} onChange={(e) => pickColor(e.target.value, false)} /></label>
            </div>
          )}
        </span>
        <label className="inline co-size">{d.sizeLabel} <input type="range" aria-label={d.sizeAria} min={MIN_SIZE} max={MAX_SIZE} value={size} onChange={(e) => setSize(Number(e.target.value))} /> <span aria-hidden="true">{size}</span></label>
        <span className="grow" />
        <span className="co-saved" data-testid="co-saved" title={d.savedTitle}>{saved ? <Check size={14} aria-hidden="true" /> : null}<span className="sr-only">{saved ? d.savedSr : d.savingSr}</span></span>
        <span className="md-sep" aria-hidden="true" />
        <button type="button" className="co-icon" aria-label={d.undoAria} title={d.undoTitle} disabled={!canUndo} onClick={undo}><Undo2 size={15} /></button>
        <button type="button" className="co-icon" aria-label={d.clearAria} title={d.clearTitle} disabled={!count} onClick={clearAll}><Trash2 size={15} /></button>
        <button type="button" className="co-icon" aria-label={d.downloadAria} title={d.downloadTitle} disabled={!count} onClick={exportPng}><Download size={15} /></button>
      </div>

      <div className="co-wrap" ref={wrap} style={box.h ? { height: box.h } : undefined}>
        <canvas ref={canvas} className={`co-canvas co-cur-${tool}`} role="img" aria-label={d.canvasAria}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {edit && (
          <textarea key={edit.id} className="co-text" aria-label={d.textInputAria} rows={1} wrap="off" autoFocus spellCheck={false}
            style={{ left: edit.x, top: edit.y, color, fontFamily: stack, fontSize: textPx(size), lineHeight: LINE_HEIGHT, minWidth: 120 }}
            onInput={(e) => { const t = e.currentTarget; draft.current = t.value; t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; t.style.width = '0'; t.style.width = `${t.scrollWidth + 6}px`; }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commitText(); } else if (e.key === 'Escape') { e.preventDefault(); cancelText(); } }}
            onBlur={commitText} />
        )}
        <div className="co-toast"><StatusLine s={st.s} /></div>
      </div>
    </div>
  );
}
