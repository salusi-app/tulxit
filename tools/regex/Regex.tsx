'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '@/lib/context';
import { explainRegex, getCommonPatterns, runRegex, type MatchInfo, type RegexResult } from './lib/engine';
import { copyText } from '../formatter/ui';
import { regexDict } from './i18n';

const Rich = ({ t }: { t: string }) => <>{t.split('`').map((s, i) => (i % 2 ? <code key={i}>{s}</code> : s))}</>;

function Highlighted({ text, matches, matchTitle, emptyText, ariaLabel }: { text: string; matches: MatchInfo[]; matchTitle: (n: number) => string; emptyText: string; ariaLabel: string }) {
  const parts: React.ReactNode[] = [];
  let pos = 0;
  matches.forEach((m, i) => {
    if (m.end === m.index) return; // empty matches have no width
    if (m.index < pos) return;
    if (m.index > pos) parts.push(<span key={`t${i}`}>{text.slice(pos, m.index)}</span>);
    parts.push(<mark key={`m${i}`} className={`rx-m${i % 2 ? ' alt' : ''}`} title={matchTitle(i + 1)}>{text.slice(m.index, m.end)}</mark>);
    pos = m.end;
  });
  if (pos < text.length) parts.push(<span key="end">{text.slice(pos)}</span>);
  return <pre className="rx-out" aria-label={ariaLabel}>{parts.length ? parts : <span className="text-mut">{emptyText}</span>}</pre>;
}

export default function Regex() {
  const { lang } = useApp();
  const d = regexDict[lang];
  const commonPatterns = useMemo(() => getCommonPatterns(lang), [lang]);

  const [pattern, setPattern] = useState(d.defaultPattern);
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState(d.defaultText);
  const [repl, setRepl] = useState(d.defaultRepl);
  const [useRepl, setUseRepl] = useState(false);
  const [res, setRes] = useState<RegexResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const seq = useRef(0);

  // Sync untouched default samples when toggling language
  useEffect(() => {
    const other = regexDict[lang === 'en' ? 'id' : 'en'];
    setPattern((cur) => (cur === other.defaultPattern ? d.defaultPattern : cur));
    setText((cur) => (cur === other.defaultText ? d.defaultText : cur));
    setRepl((cur) => (cur === other.defaultRepl ? d.defaultRepl : cur));
  }, [lang, d]);

  useEffect(() => {
    const id = ++seq.current;
    setBusy(true);
    const t = setTimeout(async () => {
      const r = await runRegex({ pattern, flags, text, replacement: useRepl ? repl : undefined }, 1500, lang);
      if (id === seq.current) { setRes(r); setBusy(false); }
    }, 200);
    return () => clearTimeout(t);
  }, [pattern, flags, text, repl, useRepl, lang]);

  const explained = useMemo(() => { try { return explainRegex(pattern, lang); } catch { return []; } }, [pattern, lang]);
  const toggle = (f: string) => setFlags(flags.includes(f) ? flags.replace(f, '') : flags + f);
  const matches = res?.ok ? res.matches : [];
  const hasNamed = matches.some((m) => m.groups.some((g) => g.name));

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <label className="field grow" style={{ minWidth: 260 }}>{d.patternLabel}
          <input className="input mono" spellCheck={false} aria-label={d.patternAria} placeholder={d.patternPlaceholder} value={pattern} onChange={(e) => setPattern(e.target.value)} />
        </label>
        <label className="inline">{d.commonLabel}
          <select value="" aria-label={d.commonLabel} onChange={(e) => { const p = commonPatterns[Number(e.target.value)]; if (p) { setPattern(p.pattern); setFlags(p.flags); setText(p.sample); } }}>
            <option value="">{d.selectPrompt}</option>
            {commonPatterns.map((p, i) => <option key={p.name} value={i}>{d.commonPatterns[p.name] ?? p.name}</option>)}
          </select>
        </label>
      </div>
      <div className="toolbar" role="group" aria-label={d.flagsGroup}>
        {d.flags.map(({ f, label }) => <label key={f} className="chk"><input type="checkbox" checked={flags.includes(f)} onChange={() => toggle(f)} /> {label}</label>)}
      </div>

      {res && !res.ok && <p className="status err" role="alert">{res.error}</p>}
      {res?.ok && <p className="status ok" role="status">{d.statusOk(matches.length, res.truncated, res.ms, busy)}</p>}

      <div className="panes" style={{ marginTop: 12 }}>
        <div className="pane">
          <span>{d.testText}</span>
          <textarea className="editor" aria-label={d.testText} placeholder={d.testPlaceholder} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="pane">
          <span>{d.highlight}</span>
          <Highlighted text={text} matches={matches} matchTitle={d.matchTitle} emptyText={d.emptyTest} ariaLabel={d.highlightAria} />
        </div>
      </div>

      {matches.length > 0 && (
        <div className="tw" style={{ marginTop: 16 }}>
          <table>
            <thead><tr><th>{d.colIndex}</th><th>{d.colPosition}</th><th>{d.colMatch}</th><th>{d.colGroups}</th></tr></thead>
            <tbody>
              {matches.slice(0, 200).map((m, i) => (
                <tr key={i}>
                  <td>{i + 1}</td><td className="mono">{m.index}–{m.end}</td><td className="mono">{m.text === '' ? <i className="text-mut">{d.emptyMatch}</i> : m.text}</td>
                  <td className="mono">{m.groups.length === 0 ? '—' : m.groups.map((g) => <div key={g.index}>{g.name ? `${g.index} · ${g.name}` : g.index}: {g.value === undefined ? <i className="text-mut">{d.notParticipated}</i> : JSON.stringify(g.value)}</div>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {matches.length > 200 && <p className="text-mut small" style={{ padding: '0 12px' }}>{d.showingFirst(200, matches.length)}</p>}
        </div>
      )}

      <div className="stack" style={{ marginTop: 16 }}>
        <label className="chk"><input type="checkbox" checked={useRepl} onChange={(e) => setUseRepl(e.target.checked)} /> {d.replaceMode}</label>
        {useRepl && (
          <>
            <label className="field">{lang === 'id' ? (
              <>Pengganti (<code>$1</code>, <code>$&amp;</code>{hasNamed ? <>, <code>{'$<nama>'}</code></> : null})</>
            ) : (
              <>Replacement (<code>$1</code>, <code>$&amp;</code>{hasNamed ? <>, <code>{'$<name>'}</code></> : null})</>
            )}
              <input className="input mono" aria-label={d.replacementAria} placeholder={d.replacementPlaceholder} value={repl} onChange={(e) => setRepl(e.target.value)} />
            </label>
            <div className="pane">
              <span>{d.replaceResult} <button type="button" className="link-btn" disabled={!res?.ok || res.replaced === undefined} onClick={async () => { if (res?.ok && res.replaced !== undefined) { await copyText(res.replaced); setCopied('replace'); } }}>{copied === 'replace' ? d.copied : d.copy}</button></span>
              <pre className="rx-out">{res?.ok ? res.replaced : ''}</pre>
            </div>
          </>
        )}
      </div>

      <details open style={{ marginTop: 16 }}>
        <summary><b>{d.explanationTitle}</b></summary>
        {explained.length === 0 ? <p className="text-mut small">{d.explanationEmpty}</p> : (
          <div className="tw" style={{ marginTop: 8 }}>
            <table>
              <thead><tr><th>{d.colToken}</th><th>{d.colMeaning}</th></tr></thead>
              <tbody>{explained.map((e, i) => <tr key={i}><td className="mono" style={{ paddingLeft: 12 + e.depth * 18 }}>{e.token}</td><td>{e.desc}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </details>

      <details style={{ marginTop: 12 }}>
        <summary><b>{d.javaDiffTitle}</b></summary>
        <p className="warn" style={{ marginTop: 8 }}>{d.javaDiffWarn}</p>
        <div className="tw" style={{ marginTop: 8 }}>
          <table>
            <thead><tr><th>{d.colTopic}</th><th>JavaScript</th><th>Java</th></tr></thead>
            <tbody>{d.javaDiffs.map((diff) => <tr key={diff.topic}><td><b>{diff.topic}</b></td><td><Rich t={diff.js} /></td><td><Rich t={diff.java} /></td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
