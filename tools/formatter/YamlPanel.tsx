'use client';
import { useState } from 'react';
import { yamlErrorText } from './lib/convert';
import { IconActions, IndentSelect, InPane, OutPane, StatusLine, useStatus, type Indent } from './ui';
import { useFormatterI18n } from './i18n';

const SAMPLE = '# konfigurasi\napp:\n    nama: Tulxit   # nama aplikasi\n    port: 8080\n    tags: [a, b,   c]\n    db:\n        host: localhost\n        user: admin\n';

export default function YamlPanel() {
  const { t } = useFormatterI18n();
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [indent, setIndent] = useState<Indent>('2');
  const [sort, setSort] = useState(false);
  const st = useStatus();

  async function run(mode: 'format' | 'validate') {
    if (!input.trim()) return st.err(t.inputEmptyMsg('YAML'));
    try {
      const { parseDocument, visit, isScalar } = await import('yaml');
      const doc = parseDocument(input);
      if (doc.errors.length) { setOutput(''); return st.err(`${t.yamlInvalidPrefix}${yamlErrorText(doc.errors[0] as any)}`); }
      const warn = doc.warnings[0] ? `${t.yamlWarningPrefix}${yamlErrorText(doc.warnings[0] as any)}` : '';
      if (mode === 'validate') return st.ok(t.yamlValidMsg(warn));
      if (sort) {
        const k = (n: any) => String(isScalar(n.key) ? n.key.value : n.key);
        visit(doc, { Map(_key, map) { map.items.sort((a: any, b: any) => k(a).localeCompare(k(b))); } });
      }
      setOutput(doc.toString({ indent: indent === 'tab' ? 2 : Number(indent), lineWidth: 0 }).replace(/\n$/, ''));
      st.ok(t.yamlFormattedMsg(warn));
    } catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }

  return (
    <div>
      <div className="fmt-bar">
        <div className="fmt-seg" role="group">
          <button type="button" className="fmt-btn primary" onClick={() => run('format')}>{t.formatBtn}</button>
          <button type="button" className="fmt-btn" onClick={() => run('validate')}>{t.validateBtn}</button>
        </div>
        <IndentSelect value={indent === 'tab' ? '2' : indent} onChange={setIndent} />
        <label className="chk fmt-chip"><input type="checkbox" checked={sort} onChange={(e) => setSort(e.target.checked)} /> {t.sortKeysLabel}</label>
        <span className="grow" />
        <IconActions
          onSample={() => { setInput(SAMPLE); st.clear(); }}
          onClear={() => { setInput(''); setOutput(''); st.clear(); }}
          canClear={Boolean(input || output)}
        />
      </div>
      <div className="panes">
        <InPane placeholder={t.yamlPlaceholder} value={input} onChange={setInput} />
        <OutPane value={output} onCopied={(ok) => (ok ? st.ok(t.copiedMsg) : st.err(t.copyFailedMsg))} />
      </div>
      <StatusLine s={st.s} />
      <p className="text-mut small">{t.yamlNote}</p>
    </div>
  );
}
