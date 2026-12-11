'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { Download, Eye, FilePlus, FolderOpen, Play, Save, Share2, Terminal, Trash2 } from 'lucide-react';
import DetailNote from '@/components/DetailNote';
import { useApp } from '@/lib/context';
import { STARTER, buildSrcdoc, cloneProject, validatePath, validateProject, normalizePath, type Project } from './lib/project';
import { makeZip } from './lib/zip';
import { decodeShare, encodeShare } from './lib/share';
import { listProjects, loadProject, removeProject, saveProject, type SavedProject } from './lib/projects';
import { StatusLine, copyText, useStatus } from '../formatter/ui';
import { livecodeDict } from './i18n';

type Line = { kind: 'log' | 'info' | 'warn' | 'error' | 'debug' | 'in' | 'out' | 'sys'; text: string };
const MAX_LINES = 1000;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

function useSplit(initial: number, min: number, max: number, axis: 'x' | 'y', box: { current: HTMLElement | null }, label: string) {
  const [v, setV] = useState(initial);
  const drag = useRef(false);
  return {
    v,
    props: {
      role: 'separator', tabIndex: 0, 'aria-orientation': axis === 'x' ? ('vertical' as const) : ('horizontal' as const), 'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuenow': Math.round(v),
      'aria-label': label,
      onPointerDown: (e: PointerEvent<HTMLElement>) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = true; },
      onPointerUp: () => { drag.current = false; },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        if (!drag.current || !box.current) return;
        const r = box.current.getBoundingClientRect();
        setV(clamp((axis === 'x' ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height) * 100, min, max));
      },
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        const dec = axis === 'x' ? 'ArrowLeft' : 'ArrowUp', inc = axis === 'x' ? 'ArrowRight' : 'ArrowDown';
        if (e.key === dec) { e.preventDefault(); setV((x) => clamp(x - 3, min, max)); }
        if (e.key === inc) { e.preventDefault(); setV((x) => clamp(x + 3, min, max)); }
      },
    },
  };
}

export default function Livecode() {
  const { lang } = useApp();
  const d = livecodeDict[lang];

  const [project, setProject] = useState<Project>(() => cloneProject(STARTER));
  const [active, setActive] = useState('index.html');
  const [savedId, setSavedId] = useState<string | undefined>();
  const [dirty, setDirty] = useState(false);
  const [doc, setDoc] = useState('');
  const [auto, setAuto] = useState(true);
  const [clearOnRun, setClearOnRun] = useState(true);
  const [showTerminal, setShowTerminal] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [lines, setLines] = useState<Line[]>([]);
  const [repl, setRepl] = useState('');
  const [adding, setAdding] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameTo, setRenameTo] = useState('');
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedProject[] | null>(null);
  const [fromLink, setFromLink] = useState(false);
  const [trap, setTrap] = useState(true);
  const st = useStatus();

  const frame = useRef<HTMLIFrameElement | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  const left = useRef<HTMLDivElement | null>(null);
  const logEnd = useRef<HTMLDivElement | null>(null);
  const hist = useRef<string[]>([]);
  const hpos = useRef(-1);
  const evalId = useRef(0);
  const colSplit = useSplit(58, 30, 80, 'x', root, d.splitAriaX);
  const rowSplit = useSplit(66, 25, 85, 'y', left, d.splitAriaY);

  const file = project.files.find((f) => f.path === active) ?? project.files[0];
  const push = useCallback((l: Line) => setLines((p) => [...p.slice(-(MAX_LINES - 1)), l]), []);

  const run = useCallback((p: Project) => {
    const r = buildSrcdoc(p);
    if (clearOnRun) setLines([]);
    if (r.missing.length) setLines((x) => [...x, { kind: 'warn', text: d.missingFilesMsg(r.missing) }]);
    setDoc(r.html);
  }, [clearOnRun, d]);

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const data = e.data as { tulxit?: number; type?: string; data?: { level?: Line['kind']; text?: string; id?: number; error?: string } };
      if (!data || data.tulxit !== 1 || !data.data) return;
      if (data.type === 'console') push({ kind: data.data.level ?? 'log', text: String(data.data.text ?? '') });
      else if (data.type === 'result') push(data.data.error !== undefined ? { kind: 'error', text: String(data.data.error) } : { kind: 'out', text: String(data.data.text ?? '') });
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [push]);

  useEffect(() => {
    (async () => {
      if (location.hash.startsWith('#p=')) {
        const p = await decodeShare(location.hash);
        if (p) { setProject(p); setActive(p.files.find((f) => f.path === 'index.html')?.path ?? p.files[0]?.path ?? ''); setFromLink(true); setDirty(true); history.replaceState(null, '', location.pathname + location.search); return; }
        st.err(d.invalidShareLink);
      }
      run(STARTER);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!auto || fromLink) return;
    const t = setTimeout(() => run(project), 600);
    return () => clearTimeout(t);
  }, [project, auto, fromLink, run]);

  useEffect(() => { logEnd.current?.scrollIntoView?.({ block: 'end' }); }, [lines]);

  const edit = (content: string) => { setProject((p) => ({ ...p, files: p.files.map((f) => (f.path === file.path ? { ...f, content } : f)) })); setDirty(true); };
  const runNow = () => { setFromLink(false); const err = validateProject(project); if (err) return st.err(err); run(project); st.clear(); };

  function onEditorKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runNow(); return; }
    if (e.key === 'Escape') { setTrap(false); return; }
    if (e.key === 'Tab' && trap && !e.shiftKey) {
      e.preventDefault();
      const t = e.currentTarget, s = t.selectionStart, en = t.selectionEnd;
      edit(file.content.slice(0, s) + '  ' + file.content.slice(en));
      requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2; });
    } else if (e.key !== 'Tab' && e.key !== 'Shift') setTrap(true);
  }

  function addFile() {
    const path = normalizePath(adding ?? '');
    const err = validatePath(path, project.files.map((f) => f.path)) ?? (project.files.length >= 50 ? d.maxFilesLimit : null);
    if (err) return st.err(err);
    setProject({ ...project, files: [...project.files, { path, content: '' }] }); setActive(path); setAdding(null); setDirty(true); st.clear();
  }
  function renameFile(from: string) {
    const to = normalizePath(renameTo);
    if (to === from) return setRenaming(null);
    const err = validatePath(to, project.files.map((f) => f.path));
    if (err) return st.err(err);
    setProject({ ...project, files: project.files.map((f) => (f.path === from ? { ...f, path: to } : f)) }); if (active === from) setActive(to); setRenaming(null); setDirty(true); st.clear();
  }
  function delFile(path: string) {
    if (confirmDel !== path) { setConfirmDel(path); setTimeout(() => setConfirmDel((c) => (c === path ? null : c)), 3000); return; }
    const files = project.files.filter((f) => f.path !== path);
    setProject({ ...project, files }); if (active === path) setActive(files[0]?.path ?? ''); setConfirmDel(null); setDirty(true);
  }

  function evalRepl() {
    const code = repl.trim(); if (!code) return;
    hist.current = [code, ...hist.current.filter((x) => x !== code)].slice(0, 50); hpos.current = -1;
    push({ kind: 'in', text: code }); setRepl('');
    const w = frame.current?.contentWindow;
    if (!w || !doc) return push({ kind: 'sys', text: d.previewNotRunning });
    w.postMessage({ tulxit: 1, type: 'eval', code, id: ++evalId.current }, '*');
  }
  function onReplKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') { e.preventDefault(); evalRepl(); }
    else if (e.key === 'ArrowUp' && hist.current.length) { e.preventDefault(); hpos.current = Math.min(hist.current.length - 1, hpos.current + 1); setRepl(hist.current[hpos.current]); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); hpos.current = Math.max(-1, hpos.current - 1); setRepl(hpos.current < 0 ? '' : hist.current[hpos.current]); }
  }

  async function save() {
    const err = validateProject(project); if (err) return st.err(err);
    try { const s = await saveProject(project, savedId); setSavedId(s.id); setDirty(false); st.ok(d.savedSuccess(s.name)); if (saved) setSaved(await listProjects()); }
    catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }
  async function openList() { try { setSaved(saved ? null : await listProjects()); } catch (e) { st.err(e instanceof Error ? e.message : String(e)); } }
  async function openProject(id: string) {
    try { const p = await loadProject(id); if (!p) return st.err(d.projectNotFound); const c = { name: p.name, files: p.files }; setProject(c); setActive(c.files.find((f) => f.path === 'index.html')?.path ?? c.files[0]?.path ?? ''); setSavedId(id); setDirty(false); setFromLink(false); run(c); setSaved(null); st.ok(d.openedSuccess(p.name)); }
    catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }
  async function delSaved(id: string) { try { await removeProject(id); setSaved(await listProjects()); if (id === savedId) setSavedId(undefined); } catch (e) { st.err(e instanceof Error ? e.message : String(e)); } }
  function newProject() { if (dirty && !window.confirm(d.unsavedConfirm)) return; const c = cloneProject(STARTER); setProject(c); setActive('index.html'); setSavedId(undefined); setDirty(false); setFromLink(false); run(c); st.clear(); }

  function exportZip() {
    const err = validateProject(project); if (err) return st.err(err);
    const url = URL.createObjectURL(new Blob([makeZip(project.files.map((f) => ({ path: f.path, content: f.content })))], { type: 'application/zip' }));
    const a = document.createElement('a'); a.href = url; a.download = `${(project.name || 'proyek').replace(/[^\w.-]+/g, '-')}.zip`; a.click(); URL.revokeObjectURL(url);
    st.ok(d.zipDownloaded);
  }
  async function share() {
    const err = validateProject(project); if (err) return st.err(err);
    const { hash, tooLong } = await encodeShare(project);
    if (tooLong) return st.err(d.shareTooLong(hash.length.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')));
    const ok = await copyText(`${location.origin}${location.pathname}#${hash}`);
    st.ok(ok ? d.shareCopied : d.shareCopyFailed);
    history.replaceState(null, '', '#' + hash);
  }

  const srcDoc = useMemo(() => doc, [doc]);
  const style = { ['--lc-left' as string]: `${colSplit.v}%`, ['--lc-top' as string]: `${rowSplit.v}%` };

  return (
    <div>
      {/* Catatan tool tampil di sidebar kanan (panel Detail) */}
      <DetailNote>{d.footnote}</DetailNote>
      <DetailNote><b>{d.otherModesSummary}.</b> {d.otherModesText}</DetailNote>
      <div className="toolbar tbx" style={{ rowGap: 8 }} role="toolbar" aria-label="Livecode">
        <button type="button" className="btn btn-primary" onClick={runNow}><Play size={14} /> {d.run}</button>
        <label className="chk"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> {d.autoRun}</label>
        <label className="chk"><input type="checkbox" checked={clearOnRun} onChange={(e) => setClearOnRun(e.target.checked)} /> {d.clearTerminal}</label>
        <div className="lc-togs tbx-grp" role="group">
          <button
            type="button"
            className={`btn lc-tog${showTerminal ? ' on' : ''}`}
            aria-pressed={showTerminal}
            aria-label={d.toggleTerminal(showTerminal)}
            title={d.toggleTerminal(showTerminal)}
            onClick={() => setShowTerminal((v) => !v)}
          >
            <Terminal size={16} />
          </button>
          <button
            type="button"
            className={`btn lc-tog${showPreview ? ' on' : ''}`}
            aria-pressed={showPreview}
            aria-label={d.togglePreview(showPreview)}
            title={d.togglePreview(showPreview)}
            onClick={() => setShowPreview((v) => !v)}
          >
            <Eye size={16} />
          </button>
        </div>
        <span className="grow" />
        <input className="input" style={{ width: 150 }} aria-label={d.projectNameAria} value={project.name} maxLength={80} onChange={(e) => { setProject({ ...project, name: e.target.value }); setDirty(true); }} />
        <div className="tbx-grp" role="group">
          <button type="button" className="btn" aria-label={d.newProject} title={d.newProject} onClick={newProject}><FilePlus size={16} /></button>
          <button type="button" className="btn" aria-label={d.save} title={d.save} onClick={save}><Save size={16} />{dirty && <span className="tbx-dot" aria-hidden="true" />}</button>
          <button type="button" className="btn" aria-label={d.open} title={d.open} onClick={openList} aria-expanded={!!saved}><FolderOpen size={16} /></button>
        </div>
        <div className="tbx-grp" role="group">
          <button type="button" className="btn" aria-label={d.zip} title={d.zip} onClick={exportZip}><Download size={16} /></button>
          <button type="button" className="btn" aria-label={d.share} title={d.share} onClick={share}><Share2 size={16} /></button>
        </div>
      </div>

      {fromLink && <p className="warn" role="status">{d.fromLinkWarning}</p>}
      {saved && (
        <div className="tw" style={{ marginBottom: 12 }} aria-label={d.savedTableTitle}>
          <table><thead><tr><th>{d.savedTableTitle}</th><th>{d.savedModifiedCol}</th><th /></tr></thead><tbody>
            {saved.length === 0 && <tr><td colSpan={3} className="text-mut">{d.noSavedProjects}</td></tr>}
            {saved.map((s) => <tr key={s.id}><td><button type="button" className="link-btn" onClick={() => openProject(s.id)}>{s.name || d.untitled}</button> <span className="text-mut small">{d.filesCount(s.files.length)}</span></td><td>{new Date(s.updated).toLocaleString(lang === 'en' ? 'en-US' : 'id-ID')}</td><td><button type="button" className="btn" aria-label={`Hapus ${s.name}`} onClick={() => delSaved(s.id)}><Trash2 size={14} /></button></td></tr>)}
          </tbody></table>
        </div>
      )}

      <div className={`lc${showPreview ? '' : ' no-preview'}`} ref={root} style={style}>
        <div className={`lc-left${showTerminal ? '' : ' no-term'}`} ref={left}>
          <div className="lc-top">
            <nav className="lc-files" aria-label={d.explorerAria}>
              {project.files.map((f) => (
                <div key={f.path} className={`lc-file${f.path === file?.path ? ' on' : ''}`}>
                  {renaming === f.path ? (
                    <input className="input" autoFocus aria-label={d.renameFileAria(f.path)} value={renameTo} onChange={(e) => setRenameTo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') renameFile(f.path); if (e.key === 'Escape') setRenaming(null); }} onBlur={() => setRenaming(null)} />
                  ) : (
                    <>
                      <button type="button" className="lc-name" onClick={() => setActive(f.path)} onDoubleClick={() => { setRenaming(f.path); setRenameTo(f.path); }} title={d.fileNameTip} aria-current={f.path === file?.path}>{f.path}</button>
                      <button type="button" className="lc-x" aria-label={d.confirmDeleteAria(f.path)} onClick={() => delFile(f.path)}>{confirmDel === f.path ? d.surePrompt : '×'}</button>
                    </>
                  )}
                </div>
              ))}
              {adding === null
                ? <button type="button" className="link-btn" style={{ padding: '6px 8px' }} onClick={() => setAdding('')}>{d.newFileBtn}</button>
                : <input className="input" autoFocus aria-label={d.newFileNameAria} placeholder={d.newFileNamePlaceholder} value={adding} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addFile(); if (e.key === 'Escape') setAdding(null); }} onBlur={() => !adding && setAdding(null)} />}
            </nav>
            {file ? (
              <textarea className="lc-editor" aria-label={`Editor: ${file.path}`} spellCheck={false} value={file.content} onChange={(e) => edit(e.target.value)} onKeyDown={onEditorKey} />
            ) : <div className="lc-editor text-mut" style={{ padding: 12 }}>{d.noFilesMsg}</div>}
          </div>
          <div {...rowSplit.props} className="lc-sep lc-sep-y" />
          <div className="lc-term" role="region" aria-label={d.termAria}>
            <div className="lc-log" role="log" aria-live="polite">
              {lines.length === 0 && <div className="lc-l sys">{d.emptyLogMsg}</div>}
              {lines.map((l, i) => <div key={i} className={`lc-l ${l.kind}`}>{l.kind === 'in' ? '› ' : l.kind === 'out' ? '← ' : ''}{l.text}</div>)}
              <div ref={logEnd} />
            </div>
            <div className="lc-in"><span aria-hidden>›</span><input aria-label={d.replAria} spellCheck={false} placeholder={d.replPlaceholder} value={repl} onChange={(e) => setRepl(e.target.value)} onKeyDown={onReplKey} /><button type="button" className="link-btn" onClick={() => setLines([])}>{d.clearBtn}</button></div>
          </div>
        </div>
        <div {...colSplit.props} className="lc-sep lc-sep-x" />
        <div className="lc-right">
          <iframe ref={frame} title={d.frameTitle} sandbox="allow-scripts allow-forms allow-modals" srcDoc={srcDoc} className="lc-frame" />
        </div>
      </div>

      <StatusLine s={st.s} />
    </div>
  );
}
