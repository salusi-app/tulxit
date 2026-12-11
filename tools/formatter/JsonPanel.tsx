'use client';
import { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import JsonTree from './JsonTree';
import { describeJsonError, escapeJsonString, jsonPath, unescapeJsonString } from './lib/json';
import { IconActions, IndentSelect, InPane, OutPane, StatusLine, copyText, indentValue, useStatus, type Indent } from './ui';
import { useFormatterI18n } from './i18n';

const SAMPLE = '{"nama":"Tulxit","tool":["formatter","crypto","time"],"statis":true,"versi":{"major":0,"minor":1},"harga":[{"n":"a","p":5},{"n":"b","p":12}]}';

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, sortKeys(x)]));
  return v;
}

export default function JsonPanel() {
  const { t } = useFormatterI18n();
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [indent, setIndent] = useState<Indent>('2');
  const [sort, setSort] = useState(false);
  const [view, setView] = useState<'text' | 'tree'>('text');
  const [path, setPath] = useState('$..p');
  const st = useStatus();

  const parsed = useMemo(() => {
    const src = output && view === 'tree' ? output : input;
    if (!src.trim()) return { value: undefined as unknown, err: '' };
    try { return { value: JSON.parse(src) as unknown, err: '' }; } catch (e) { return { value: undefined, err: describeJsonError(e, src) }; }
  }, [input, output, view]);

  const matches = useMemo(() => {
    if (parsed.value === undefined || !path.trim()) return { list: [] as { path: string; value: unknown }[], err: '' };
    try { return { list: jsonPath(parsed.value, path), err: '' }; } catch (e) { return { list: [], err: e instanceof Error ? e.message : String(e) }; }
  }, [parsed, path]);

  function run(mode: 'beautify' | 'minify' | 'validate') {
    if (!input.trim()) return st.err(t.inputEmptyMsg('JSON'));
    try {
      let value: unknown = JSON.parse(input);
      if (sort) value = sortKeys(value);
      if (mode === 'validate') return st.ok(t.jsonValidMsg);
      const ind = indentValue(indent);
      const text = mode === 'minify' ? JSON.stringify(value) : JSON.stringify(value, null, ind === 'tab' ? '\t' : ind);
      setOutput(text);
      st.ok(mode === 'minify' ? t.minifiedMsg(text.length) : t.formattedSuccessMsg);
    } catch (e) { setOutput(''); st.err(describeJsonError(e, input)); }
  }

  function esc(mode: 'escape' | 'unescape') {
    try {
      setOutput(mode === 'escape' ? escapeJsonString(input) : unescapeJsonString(input));
      st.ok(mode === 'escape' ? t.escapedMsg : t.unescapedMsg);
    } catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div>
      <div className="fmt-bar">
        <div className="fmt-seg" role="group">
          <button type="button" className="fmt-btn primary" onClick={() => run('beautify')}>{t.beautifyBtn}</button>
          <button type="button" className="fmt-btn" onClick={() => run('minify')}>{t.minifyBtn}</button>
          <button type="button" className="fmt-btn" onClick={() => run('validate')}>{t.validateBtn}</button>
        </div>
        <div className="fmt-seg" role="group">
          <button type="button" className="fmt-btn" onClick={() => esc('escape')}>{t.escapeBtn}</button>
          <button type="button" className="fmt-btn" onClick={() => esc('unescape')}>{t.unescapeBtn}</button>
        </div>
        <IndentSelect value={indent} onChange={setIndent} />
        <label className="chk fmt-chip"><input type="checkbox" checked={sort} onChange={(e) => setSort(e.target.checked)} /> {t.sortKeysLabel}</label>
        <span className="grow" />
        <IconActions
          onSample={() => { setInput(SAMPLE); st.clear(); }}
          onClear={() => { setInput(''); setOutput(''); st.clear(); }}
          canClear={Boolean(input || output)}
        />
      </div>
      <div className="panes">
        <InPane placeholder={t.jsonPlaceholder} value={input} onChange={setInput} />
        <div className="pane">
          <div className="inline" style={{ justifyContent: 'space-between' }}>
            <span>{t.resultLabel}</span>
            <span className="inline">
              <button type="button" className="link-btn" disabled={!output} onClick={async () => ((await copyText(output)) ? st.ok(t.copiedMsg) : st.err(t.copyFailedMsg))}><Copy size={14} /> {t.copyBtn}</button>
              <span className="fmt-seg fmt-seg-sm" role="radiogroup">
                <button type="button" className={`fmt-btn${view === 'text' ? ' on' : ''}`} role="radio" aria-checked={view === 'text'} onClick={() => setView('text')}>{t.viewText}</button>
                <button type="button" className={`fmt-btn${view === 'tree' ? ' on' : ''}`} role="radio" aria-checked={view === 'tree'} onClick={() => setView('tree')}>{t.viewTree}</button>
              </span>
            </span>
          </div>
          {view === 'text' ? <OutPane bare label={t.resultLabel} value={output} />
            : <div className="editor jt-wrap">{parsed.value !== undefined ? <JsonTree value={parsed.value} /> : <span className="text-mut">{parsed.err || t.treeWaitingMsg}</span>}</div>}
        </div>
      </div>
      <StatusLine s={st.s} />
      <details className="note" style={{ marginTop: 12 }}>
        <summary>{t.jsonPathSummary}</summary>
        <div className="stack" style={{ marginTop: 10 }}>
          <input className="input mono" value={path} onChange={(e) => setPath(e.target.value)} placeholder={t.jsonPathPlaceholder} aria-label="JSONPath" />
          {matches.err && <p className="status err" role="alert">{matches.err}</p>}
          {parsed.err && <p className="status err" role="alert">{t.jsonPathNotValidJson(parsed.err)}</p>}
          {!matches.err && parsed.value !== undefined && <p className="text-mut small">{t.jsonPathResultsCount(matches.list.length)}</p>}
          {matches.list.length > 0 && <textarea className="editor small-editor mono" readOnly value={matches.list.map((m) => `${m.path}\n${JSON.stringify(m.value, null, 2)}`).join('\n\n')} aria-label={t.jsonPathSummary} />}
          <p className="text-mut small">{t.jsonPathSupportedNote}</p>
        </div>
      </details>
    </div>
  );
}
