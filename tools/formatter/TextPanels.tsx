'use client';
import { useMemo, useState } from 'react';
import { analyze, cleanText, defaultClean, transform, TRANSFORMS, type CleanOptions, type TransformOp } from './lib/text';
import { IconActions, InPane, OutPane } from './ui';
import { useFormatterI18n } from './i18n';

const SAMPLE = '  Halo,   dunia!  \u200BIni  contoh teks\n\n\nHalo,   dunia!  \nCafé São Paulo  ';

export function CleanPanel() {
  const { t } = useFormatterI18n();
  const [input, setInput] = useState('');
  const [o, setO] = useState<CleanOptions>(defaultClean);
  const out = useMemo(() => cleanText(input, o), [input, o]);
  const chk = (k: keyof CleanOptions, label: string) => (
    <label className="chk fmt-chip">
      <input type="checkbox" checked={o[k] as boolean} onChange={(e) => setO({ ...o, [k]: e.target.checked })} />
      <span>{label}</span>
    </label>
  );
  return (
    <div>
      <div className="fmt-bar fmt-clean-bar">
        <div className="fmt-chips">
          {chk('invisible', t.cleanInvisible)}
          {chk('doubleSpaces', t.cleanDoubleSpaces)}
          {chk('trimLines', t.cleanTrimLines)}
          {chk('blankLines', t.cleanBlankLines)}
          {chk('dupLines', t.cleanDupLines)}
          {chk('diacritics', t.cleanDiacritics)}
          {chk('nonAscii', t.cleanNonAscii)}
          {chk('special', t.cleanSpecial)}
          {o.special && (
            <label className="fmt-sel-label">
              <span>{t.cleanKeepLabel}</span>
              <input className="input narrow fmt-keep" value={o.keep} onChange={(e) => setO({ ...o, keep: e.target.value })} aria-label={t.cleanKeepAria} />
            </label>
          )}
        </div>
        <IconActions
          onSample={() => setInput(SAMPLE)}
          onClear={() => setInput('')}
          canClear={Boolean(input)}
        />
      </div>
      <div className="panes">
        <InPane value={input} onChange={setInput} placeholder={t.cleanPlaceholder} />
        <OutPane value={out} />
      </div>
      <p className="text-mut small">{t.cleanNote}</p>
    </div>
  );
}

export function TransformPanel() {
  const { lang, t } = useFormatterI18n();
  const isEn = lang === 'en';
  const [input, setInput] = useState('');
  const [out, setOut] = useState('');
  const [op, setOp] = useState<TransformOp>('sort-asc');
  const [text, setText] = useState('');
  const [sep, setSep] = useState(', ');
  const groups = [...new Set(TRANSFORMS.map((tr) => (isEn ? tr.groupEn : tr.group)))];
  const needsText = ['add-prefix', 'add-suffix', 'del-prefix', 'del-suffix'].includes(op);
  const needsSep = op === 'join' || op === 'split';

  return (
    <div>
      <div className="fmt-bar">
        <label className="fmt-sel-label">
          <span>{t.operationLabel}</span>
          <span className="sel-wrap">
            <select className="sel fmt-sel" value={op} onChange={(e) => setOp(e.target.value as TransformOp)}>
              {groups.map((g) => (
                <optgroup key={g} label={g}>
                  {TRANSFORMS.filter((tr) => (isEn ? tr.groupEn : tr.group) === g).map((tr) => (
                    <option key={tr.id} value={tr.id}>{isEn ? tr.labelEn : tr.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </span>
        </label>
        {needsText && <label className="fmt-sel-label"><span>{t.transformTextLabel}</span><input className="input fmt-keep" style={{ width: 140 }} value={text} onChange={(e) => setText(e.target.value)} aria-label={t.transformTextAria} /></label>}
        {needsSep && <label className="fmt-sel-label"><span>{t.transformSepLabel}</span><input className="input narrow fmt-keep" value={sep} onChange={(e) => setSep(e.target.value)} aria-label={t.transformSepAria} /></label>}
        <div className="fmt-seg" role="group">
          <button type="button" className="fmt-btn primary" onClick={() => setOut(transform(input, op, { text, sep }))}>{t.applyBtn}</button>
          <button type="button" className="fmt-btn" disabled={!out} onClick={() => { setInput(out); setOut(''); }}>{t.resultToInputBtn}</button>
        </div>
        <span className="grow" />
        <IconActions onClear={() => { setInput(''); setOut(''); }} canClear={Boolean(input || out)} />
      </div>
      <div className="panes">
        <InPane value={input} onChange={setInput} placeholder={t.transformPlaceholder} />
        <OutPane value={out} />
      </div>
      <p className="text-mut small">{t.transformNote}</p>
    </div>
  );
}

export function StatsPanel() {
  const { lang, t } = useFormatterI18n();
  const [text, setText] = useState('');
  const s = useMemo(() => analyze(text), [text]);
  const cell = (label: string, v: string | number) => (
    <div className="kv" key={label}>
      <span>{label}</span>
      <code>{typeof v === 'number' ? v.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID') : v}</code>
    </div>
  );

  return (
    <div className="stack">
      <InPane label={t.statsTextLabel} value={text} onChange={setText} placeholder={t.statsPlaceholder} />
      <div className="grid2">
        {cell(t.statChars, s.chars)}
        {cell(t.statCharsNoSpace, s.charsNoSpace)}
        {cell(t.statWords, s.words)}
        {cell(t.statSentences, s.sentences)}
        {cell(t.statParagraphs, s.paragraphs)}
        {cell(t.statLines, s.lines)}
        {cell(t.statNonEmptyLines, s.nonEmptyLines)}
        {cell(t.statBytes, s.bytes)}
        {cell(t.statReadingTime, s.readingMinutes ? t.readingMinUnit(s.readingMinutes) : '-')}
      </div>
      {s.top.length > 0 && (
        <div className="tw">
          <table>
            <thead><tr><th>{t.thTopWords}</th><th>{t.thCount}</th></tr></thead>
            <tbody>{s.top.map(([w, n]) => <tr key={w}><td>{w}</td><td>{n}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
