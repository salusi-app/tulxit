'use client';
import { useState } from 'react';
import { beautifyXml, minifyXml, parseXml, XmlError } from './lib/xml';
import { runXPath } from './lib/xpath';
import { IconActions, IndentSelect, InPane, OutPane, StatusLine, useStatus, type Indent } from './ui';
import { useFormatterI18n } from './i18n';

const SAMPLE = '<?xml version="1.0" encoding="UTF-8"?><katalog><buku id="1"><judul>Belajar XML</judul><harga>50000</harga></buku><buku id="2"><judul>Belajar YAML</judul><harga>45000</harga></buku></katalog>';

export default function XmlPanel() {
  const { t } = useFormatterI18n();
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [indent, setIndent] = useState<Indent>('2');
  const [xpath, setXpath] = useState('//buku[@id="2"]/judul');
  const [xres, setXres] = useState('');
  const st = useStatus();

  function run(mode: 'beautify' | 'minify' | 'validate') {
    if (!input.trim()) return st.err(t.inputEmptyMsg('XML'));
    try {
      const nodes = parseXml(input);
      if (mode === 'validate') return st.ok(t.xmlValidMsg);
      const text = mode === 'minify' ? minifyXml(nodes) : beautifyXml(nodes, indent === 'tab' ? '\t' : ' '.repeat(Number(indent)));
      setOutput(text);
      st.ok(mode === 'minify' ? t.minifiedMsg(text.length) : t.formattedSuccessMsg);
    } catch (e) { setOutput(''); st.err(e instanceof XmlError || e instanceof Error ? e.message : String(e)); }
  }

  function evalXPath() {
    try {
      const r = runXPath(input, xpath);
      setXres(r.items.join('\n') || t.xpathNoResults);
      st.ok(t.xpathResultsMsg(r.items.length, r.kind));
    } catch (e) { setXres(''); st.err(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div>
      <div className="fmt-bar">
        <div className="fmt-seg" role="group">
          <button type="button" className="fmt-btn primary" onClick={() => run('beautify')}>{t.beautifyBtn}</button>
          <button type="button" className="fmt-btn" onClick={() => run('minify')}>{t.minifyBtn}</button>
          <button type="button" className="fmt-btn" onClick={() => run('validate')}>{t.validateBtn}</button>
        </div>
        <IndentSelect value={indent} onChange={setIndent} />
        <span className="grow" />
        <IconActions
          onSample={() => { setInput(SAMPLE); st.clear(); }}
          onClear={() => { setInput(''); setOutput(''); setXres(''); st.clear(); }}
          canClear={Boolean(input || output || xres)}
        />
      </div>
      <div className="panes">
        <InPane placeholder={t.xmlPlaceholder} value={input} onChange={setInput} />
        <OutPane value={output} onCopied={(ok) => (ok ? st.ok(t.copiedMsg) : st.err(t.copyFailedMsg))} />
      </div>
      <StatusLine s={st.s} />
      <details className="note" style={{ marginTop: 12 }}>
        <summary>{t.xpathSummary}</summary>
        <div className="stack" style={{ marginTop: 10 }}>
          <div className="toolbar">
            <input className="input mono grow" value={xpath} onChange={(e) => setXpath(e.target.value)} aria-label="XPath" />
            <button type="button" className="btn" onClick={evalXPath}>{t.xpathRunBtn}</button>
          </div>
          {xres && <textarea className="editor small-editor mono" readOnly value={xres} aria-label={t.xpathSummary} />}
          <p className="text-mut small">{t.xpathNote}</p>
        </div>
      </details>
    </div>
  );
}
