'use client';
import { useMemo, useState } from 'react';
import CopyButton from '@/components/CopyButton';
import { CRON_PRESETS, describeCron, nextRuns, parseCron } from './cronSchedule';
import { formatLong, isoWithOffset, relativeTime } from './utils';
import { useTimeI18n } from './i18n';

export default function CronTab({ tz }: { tz: string }) {
  const { lang, t } = useTimeI18n();
  const [expr, setExpr] = useState('*/15 9-17 * * 1-5');
  const [count, setCount] = useState(5);
  const [base, setBase] = useState(() => Date.now());

  const res = useMemo(() => {
    try {
      const c = parseCron(expr);
      return { desc: describeCron(c, lang), runs: nextRuns(c, base, tz, count), err: '' };
    } catch (e) { return { desc: '', runs: [] as number[], err: e instanceof Error ? e.message : String(e) }; }
  }, [expr, count, tz, base, lang]);

  return (
    <div className="stack wide">
      <div className="toolbar">
        <label className="inline">{t.cronPresetsLabel}
          <select value="" onChange={(e) => { if (e.target.value) { setExpr(e.target.value); setBase(Date.now()); } }} aria-label={t.cronSelectPreset}>
            <option value="">{t.cronSelectPlaceholder}</option>
            {CRON_PRESETS.map((p) => <option key={p.expr} value={p.expr}>{lang === 'en' ? p.labelEn : p.label} ({p.expr})</option>)}
          </select>
        </label>
        <label className="inline">{t.cronCountLabel}
          <select value={count} onChange={(e) => setCount(Number(e.target.value))}><option value={5}>5</option><option value={10}>10</option><option value={20}>20</option></select>
        </label>
        <button type="button" className="btn" onClick={() => setBase(Date.now())}>{t.cronCalcFromNow}</button>
      </div>
      <input className="input mono" style={{ fontSize: 18 }} value={expr} onChange={(e) => { setExpr(e.target.value); setBase(Date.now()); }} spellCheck={false} aria-label={t.cronExprAria} placeholder="*/5 * * * *" />
      {res.err && <p className="status err" role="alert">{res.err}</p>}
      {res.desc && <p className="status ok" role="status"><b>{res.desc}</b></p>}
      {res.desc && res.runs.length === 0 && <p className="warn" role="alert">{t.cronNoRunsWarn}</p>}
      {res.runs.length > 0 && (
        <div className="tw"><table>
          <thead><tr><th>#</th><th>{t.cronThTimeIn(tz)}</th><th>ISO</th><th>{t.cronThRelative}</th><th /></tr></thead>
          <tbody>{res.runs.map((r, i) => (
            <tr key={r}><td>{i + 1}</td><td>{formatLong(r, tz, lang)}</td><td className="mono">{isoWithOffset(r, tz)}</td><td>{relativeTime(r, base, lang)}</td><td><CopyButton text={isoWithOffset(r, tz)} /></td></tr>
          ))}</tbody>
        </table></div>
      )}
      <details className="note">
        <summary>{t.cronHelpSummary}</summary>
        <ul>
          <li>{t.cronHelpRule1}</li>
          <li>{t.cronHelpRule2}</li>
          <li>{t.cronHelpRule3}</li>
          <li>{t.cronHelpRule4}</li>
        </ul>
      </details>
    </div>
  );
}
