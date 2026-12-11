'use client';
import { useState } from 'react';
import Tabs from '@/components/Tabs';
import { LANGS, SQL_DIALECTS, beautify, minify, type Lang, type SqlDialect } from './lib/code';
import { IconActions, IndentSelect, InPane, OutPane, StatusLine, indentValue, useStatus, type Indent } from './ui';
import { useFormatterI18n } from './i18n';

const SAMPLES: Record<Lang, string> = {
  sql: "select u.id,u.name,count(o.id) as total from users u left join orders o on o.user_id=u.id where u.active=1 and o.created_at>='2026-01-01' group by u.id,u.name having count(o.id)>0 order by total desc limit 10;",
  html: '<div class="card"><h1>Judul</h1><p>Halo   <b>dunia</b></p><ul><li>satu</li><li>dua</li></ul></div>',
  css: 'a{color:red;margin:0 auto}.card>h1{font-size:2em}@media (min-width:600px){.card{display:flex}}',
  js: 'function halo(nama){const pesan="Halo, "+nama;if(nama){console.log(pesan)}return pesan}',
  ts: 'interface User{id:number;name:string}\nfunction sapa(u:User):string{return `Halo ${u.name}`}',
};

export default function CodePanel() {
  const { t } = useFormatterI18n();
  const [lang, setLang] = useState<Lang>('sql');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [indent, setIndent] = useState<Indent>('2');
  const [dialect, setDialect] = useState<SqlDialect>('sql');
  const [busy, setBusy] = useState(false);
  const st = useStatus();

  async function run(mode: 'beautify' | 'minify') {
    setBusy(true); st.clear();
    try {
      const r = mode === 'beautify' ? await beautify(lang, input, { indent: indentValue(indent), dialect }) : await minify(lang, input);
      setOutput(r);
      st.ok(mode === 'beautify' ? t.formattedSuccessMsg : t.codeMinifiedMsg(input.length, r.length));
    } catch (e) { setOutput(''); st.err(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  }

  return (
    <div>
      <Tabs tabs={LANGS} value={lang} onChange={(l) => { setLang(l); setOutput(''); st.clear(); }} />
      <div className="fmt-bar">
        <div className="fmt-seg" role="group">
          <button type="button" className="fmt-btn primary" disabled={busy} onClick={() => run('beautify')}>{busy ? t.processingBtn : t.beautifyBtn}</button>
          <button type="button" className="fmt-btn" disabled={busy} onClick={() => run('minify')}>{t.minifyBtn}</button>
        </div>
        <IndentSelect value={indent} onChange={setIndent} />
        {lang === 'sql' && (
          <label className="fmt-sel-label">
            <span>{t.dialectLabel}</span>
            <span className="sel-wrap">
              <select className="sel fmt-sel" value={dialect} onChange={(e) => setDialect(e.target.value as SqlDialect)}>
                {SQL_DIALECTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </span>
          </label>
        )}
        <span className="grow" />
        <IconActions
          onSample={() => { setInput(SAMPLES[lang]); st.clear(); }}
          onClear={() => { setInput(''); setOutput(''); st.clear(); }}
          canClear={Boolean(input || output)}
        />
      </div>
      <div className="panes">
        <InPane placeholder={t.codePlaceholder(LANGS.find((l) => l.id === lang)!.label)} value={input} onChange={setInput} />
        <OutPane value={output} onCopied={(ok) => (ok ? st.ok(t.copiedMsg) : st.err(t.copyFailedMsg))} />
      </div>
      <StatusLine s={st.s} />
      <p className="text-mut small">{t.codeNote}</p>
    </div>
  );
}
