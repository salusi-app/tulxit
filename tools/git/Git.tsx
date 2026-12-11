'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Archive, ChevronDown, CircleDot, Cloud, Copy, GitBranch, History, LifeBuoy, Rocket, Search, Terminal, Undo2, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import DetailNote from '@/components/DetailNote';
import { useApp } from '@/lib/context';
import { StatusLine, copyText, useStatus } from '../formatter/ui';
import { BY_ID, ENTRIES, GROUP_ORDER, sectionCommands, type Entry, type GroupId } from './lib/content';
import { QUICK_COMMANDS, fillCommand, fillCommands, placeholdersOf, searchEntries, segments } from './lib/search';
import { gitDict, type GitDict } from './i18n';

const GROUP_ICON: Record<GroupId, LucideIcon> = {
  setup: Rocket, basic: Terminal, branch: GitBranch, remote: Cloud, stash: Archive, history: History, inspect: Search, commit: CircleDot, undo: Undo2, recover: LifeBuoy,
};

/** Perintah dengan placeholder disorot; nilai yang sudah diisi ditampilkan dengan warna aksen. */
function Cmd({ cmd, vars }: { cmd: string; vars: Record<string, string> }) {
  return <>{segments(cmd, vars).map((s, i) => (s.kind === 'plain' ? <span key={i}>{s.text}</span> : <span key={i} className={s.kind === 'ph' ? 'gd-ph' : 'gd-val'}>{s.text}</span>))}</>;
}

interface CardProps {
  entry: Entry; lang: 'id' | 'en'; d: GitDict; open: boolean; showGroup: boolean;
  vars: Record<string, string>; setVar: (k: string, v: string) => void; copy: (t: string) => void; onToggle: () => void;
}
function Card({ entry: e, lang, d, open, showGroup, vars, setVar, copy, onToggle }: CardProps) {
  const Icon = GROUP_ICON[e.group];
  const first = e.sections[0]?.steps.find((s) => s.cmd)?.cmd?.split('\n')[0];
  const phs = open ? placeholdersOf(e) : [];
  return (
    <article className={`gd-card${open ? ' open' : ''}`} id={`git-${e.id}`}>
      <button type="button" className="gd-head" aria-expanded={open} aria-controls={`gd-body-${e.id}`} onClick={onToggle}>
        <span className="gd-ic" aria-hidden="true"><Icon size={16} /></span>
        <span className="gd-main">
          <span className="gd-title">{e.q[lang]}</span>
          {!open && <span className="gd-sum">{e.summary[lang]}</span>}
        </span>
        {showGroup && <span className="gd-badge">{d.groups[e.group]}</span>}
        <ChevronDown size={18} className="gd-chev" aria-hidden="true" />
        <span className="sr-only">{open ? d.close : d.open}</span>
      </button>
      {!open && first && (
        <div className="gd-peek">
          <code><span className="gd-prompt" aria-hidden="true">$</span> <Cmd cmd={first} vars={vars} /></code>
          <button type="button" className="gd-copy" aria-label={d.copyCmdAria} title={d.copyCmdAria} onClick={() => copy(fillCommand(first, vars))}><Copy size={14} /></button>
        </div>
      )}
      {open && (
        <div className="gd-body" id={`gd-body-${e.id}`}>
          <p className="gd-text">{e.summary[lang]}</p>
          {e.warn && <p className="gd-warn" role="note"><strong>{d.warnLabel}</strong> {e.warn[lang]}</p>}
          {phs.length > 0 && (
            <fieldset className="gd-fill">
              <legend>{d.fillTitle}</legend>
              <div className="gd-fill-grid">
                {phs.map((p) => (
                  <label key={p} className="gd-field">
                    <span>{d.ph[p]?.label ?? p}</span>
                    <input className="input" value={vars[p] ?? ''} maxLength={200} spellCheck={false} placeholder={d.ph[p]?.example} onChange={(ev) => setVar(p, ev.target.value)} />
                  </label>
                ))}
              </div>
              <small className="text-mut">{d.fillHint}</small>
            </fieldset>
          )}
          {e.sections.map((sec, si) => (
            <section key={si} className="gd-sec">
              {sec.title && <h3 className="gd-h3">{sec.title[lang]}</h3>}
              <ol className="gd-steps">
                {sec.steps.map((s, k) => (
                  <li key={k}>
                    <p>{s.text[lang]}</p>
                    {s.code && (
                      <div className="gd-cmd">
                        <pre className="gd-code"><code>{s.code.split('\n').map((line, i) => <span key={i} className="gd-line"><Cmd cmd={line} vars={vars} />{'\n'}</span>)}</code></pre>
                        <button type="button" className="gd-copy" aria-label={d.copyCmdAria} title={d.copyCmdAria} onClick={() => copy(fillCommands(s.code!, vars))}><Copy size={14} /></button>
                      </div>
                    )}
                    {s.cmd && (
                      <div className="gd-cmd">
                        <pre><code>{s.cmd.split('\n').map((line, i) => <span key={i} className="gd-line"><span className="gd-prompt" aria-hidden="true">$</span> <Cmd cmd={line} vars={vars} />{'\n'}</span>)}</code></pre>
                        <button type="button" className="gd-copy" aria-label={d.copyCmdAria} title={d.copyCmdAria} onClick={() => copy(fillCommands(s.cmd!, vars))}><Copy size={14} /></button>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
              {sec.steps.filter((s) => s.cmd).length > 1 && <button type="button" className="link-btn" onClick={() => copy(fillCommands(sectionCommands(sec), vars))}><Copy size={14} /> {d.copyAll}</button>}
            </section>
          ))}
          {e.notes && e.notes.length > 0 && (
            <section className="gd-sec">
              <h3 className="gd-h3">{d.notesLabel}</h3>
              <ul className="gd-notes">{e.notes.map((n, i) => <li key={i}>{n[lang]}</li>)}</ul>
            </section>
          )}
        </div>
      )}
    </article>
  );
}

export default function Git() {
  const { lang } = useApp();
  const d = gitDict[lang];
  const st = useStatus();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<GroupId | 'all'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [vars, setVars] = useState<Record<string, string>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const needle = q.trim();

  const found = useMemo(() => searchEntries(ENTRIES, needle, (g) => d.groups[g]), [needle, d]);
  const list = group === 'all' ? found : found.filter((e) => e.group === group);
  const grouped = !needle && group === 'all';
  const single = needle !== '' && list.length === 1;

  // Tautan langsung: /git/#<id> membuka topik tersebut.
  useEffect(() => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (BY_ID.has(h)) { setOpen(h); setTimeout(() => document.getElementById(`git-${h}`)?.scrollIntoView({ block: 'start' }), 60); }
  }, []);
  // Pintasan: "/" fokus ke pencarian, Esc mengosongkannya.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (ev.key === '/' && !typing && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); inputRef.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  async function copy(text: string) { const ok = await copyText(text); if (ok) st.ok(d.copied); else st.err(d.copyFailed); }
  const toggle = (id: string) => {
    const next = open === id ? null : id;
    setOpen(next);
    try { history.replaceState(null, '', next ? `#${next}` : location.pathname + location.search); } catch { /* abaikan */ }
  };
  const setVar = (k: string, v: string) => setVars((p) => ({ ...p, [k]: v }));
  const card = (e: Entry, showGroup: boolean) => <Card key={e.id} entry={e} lang={lang} d={d} open={single || open === e.id} showGroup={showGroup} vars={vars} setVar={setVar} copy={copy} onToggle={() => toggle(e.id)} />;
  const groupCount = (g: GroupId) => found.filter((e) => e.group === g).length;

  return (
    <div className="gd">
      <DetailNote>{d.sourceBefore} <a href="https://dangitgit.com/" target="_blank" rel="noopener noreferrer">dangitgit.com</a> {d.sourceAfter}</DetailNote>
      <DetailNote>{d.usageNote}</DetailNote>

      <div className="gd-search">
        <Search size={18} className="gd-search-ic" aria-hidden="true" />
        <input ref={inputRef} className="gd-input" type="text" role="searchbox" value={q} placeholder={d.searchPlaceholder} aria-label={d.searchPlaceholder} autoComplete="off" spellCheck={false}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { setQ(''); (e.target as HTMLInputElement).blur(); } }} />
        {q ? <button type="button" className="gd-clear" aria-label={d.clear} title={d.clear} onClick={() => { setQ(''); inputRef.current?.focus(); }}><X size={16} /></button> : <kbd className="gd-kbd" aria-hidden="true">/</kbd>}
      </div>

      <div className="gd-chips" role="group" aria-label={d.groups.basic}>
        <button type="button" className={`chip${group === 'all' ? ' on' : ''}`} aria-pressed={group === 'all'} onClick={() => setGroup('all')}>{d.all} <span className="gd-n">{found.length}</span></button>
        {GROUP_ORDER.map((g) => { const n = groupCount(g); return (
          <button key={g} type="button" className={`chip${group === g ? ' on' : ''}`} aria-pressed={group === g} disabled={n === 0 && group !== g} onClick={() => setGroup(g)}>{d.groups[g]} <span className="gd-n">{n}</span></button>
        ); })}
      </div>

      {grouped && (
        <div className="gd-quick">
          <span className="gd-quick-label">{d.quickTitle}</span>
          <div className="gd-quick-list">
            {QUICK_COMMANDS.map((c) => (
              <button key={c} type="button" className="gd-qchip" title={d.quickAria} aria-label={`${d.quickAria}: ${fillCommand(c, vars)}`} onClick={() => copy(fillCommand(c, vars))}><code><Cmd cmd={c} vars={vars} /></code></button>
            ))}
          </div>
        </div>
      )}
      <StatusLine s={st.s} />

      <p className="gd-meta" aria-live="polite">{needle ? d.resultsFor(list.length, needle) : d.count(list.length)}</p>

      {list.length === 0 ? (
        <div className="gd-empty">
          <p><strong>{d.noResult(needle)}</strong></p>
          <p className="text-mut">{d.noResultHint}</p>
          <button type="button" className="btn" onClick={() => { setQ(''); setGroup('all'); }}>{d.showAll}</button>
        </div>
      ) : grouped ? (
        GROUP_ORDER.filter((g) => list.some((e) => e.group === g)).map((g) => {
          const Icon = GROUP_ICON[g];
          return (
            <section key={g} className="gd-group" aria-label={d.groups[g]}>
              <h2 className="gd-gh"><Icon size={15} aria-hidden="true" /> {d.groups[g]} <span className="gd-n">{list.filter((e) => e.group === g).length}</span></h2>
              <div className="gd-list">{list.filter((e) => e.group === g).map((e) => card(e, false))}</div>
            </section>
          );
        })
      ) : (
        <div className="gd-list">{list.map((e) => card(e, group === 'all'))}</div>
      )}
    </div>
  );
}
