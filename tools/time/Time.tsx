'use client';
import { useEffect, useMemo, useState } from 'react';
import CopyButton from '@/components/CopyButton';
import Tabs from '@/components/Tabs';
import CronTab from './Cron';
import DateTimePicker from './DateTimePicker';
import { useHydrated } from '@/lib/useHydrated';
import { useTimeI18n } from './i18n';
import {
  PRESET_ZONES, addDaysWall, addDuration, allZones, detectInput, diffWall, formatLong, formatOffset, isoWithOffset, parseHolidays,
  parseWall, relativeTime, toWall, tzOffsetMs, wallCmp, workingDays, zonedToEpoch, type Unit,
} from './utils';

type TabId = 'sekarang' | 'konversi' | 'selisih' | 'tambah' | 'zona' | 'cron';

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="kv">
      <span>{label}</span>
      <code>{value}</code>
      <CopyButton text={value} />
    </div>
  );
}

export default function Time() {
  const hydrated = useHydrated();
  const { lang, t } = useTimeI18n();
  const [tab, setTab] = useState<TabId>('sekarang');
  const [tz, setTz] = useState('Asia/Jakarta');
  const zones = useMemo(() => (hydrated ? allZones() : []), [hydrated]);
  const others = zones.filter((z) => !PRESET_ZONES.some((p) => p.tz === z));

  if (!hydrated) return <p className="text-mut">{t.loading}</p>;

  const tabs: { id: TabId; label: string }[] = [
    { id: 'sekarang', label: t.tabNow },
    { id: 'konversi', label: t.tabConvert },
    { id: 'selisih', label: t.tabDiff },
    { id: 'tambah', label: t.tabAdd },
    { id: 'zona', label: t.tabZones },
    { id: 'cron', label: t.tabCron },
  ];

  return (
    <div>
      <div className="toolbar">
        <label className="inline">
          {t.timezone}
          <select value={tz} onChange={(e) => setTz(e.target.value)}>
            <optgroup label={t.commonGroup}>
              {PRESET_ZONES.map((z) => (
                <option key={z.tz} value={z.tz}>
                  {lang === 'en' && z.labelEn ? z.labelEn : z.label}
                </option>
              ))}
            </optgroup>
            {others.length > 0 && (
              <optgroup label={t.allZonesGroup}>
                {others.map((z) => <option key={z} value={z}>{z}</option>)}
              </optgroup>
            )}
          </select>
        </label>
      </div>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'sekarang' && <Now tz={tz} />}
      {tab === 'konversi' && <Convert tz={tz} />}
      {tab === 'selisih' && <Diff tz={tz} />}
      {tab === 'tambah' && <Add tz={tz} />}
      {tab === 'zona' && <Zones tz={tz} />}
      {tab === 'cron' && <CronTab tz={tz} />}
    </div>
  );
}

function Now({ tz }: { tz: string }) {
  const { lang, t } = useTimeI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <div className="stack">
      <div className="big">{toWall(now, tz).replace('T', ' ')}</div>
      <Row label={t.epochSeconds} value={String(Math.floor(now / 1000))} />
      <Row label={t.epochMilliseconds} value={String(now)} />
      <Row label={`ISO 8601 (${tz})`} value={isoWithOffset(now, tz)} />
      <Row label="ISO 8601 (UTC)" value={new Date(now).toISOString()} />
      <Row label="RFC 2822" value={new Date(now).toUTCString()} />
      <Row label={t.fullDate} value={formatLong(now, tz, lang)} />
      <p className="text-mut small">{t.browserTz(browserTz)}</p>
    </div>
  );
}

function Convert({ tz }: { tz: string }) {
  const { lang, t } = useTimeI18n();
  const [text, setText] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [wall, setWall] = useState(() => toWall(Date.now(), tz));
  const found = detectInput(text, lang);
  const w = parseWall(wall);
  const epoch = w ? zonedToEpoch(w, tz) : null;

  return (
    <div className="stack">
      <h3>{t.convertHead1}</h3>
      <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t.convertPlaceholder} spellCheck={false} />
      {text.trim() && !found && <p className="status err">{t.errInvalidFormat}</p>}
      {found && (
        <>
          <p className="text-mut small">{t.detectedPrefix}{found.kind}</p>
          <Row label={t.epochSeconds} value={String(Math.floor(found.ms / 1000))} />
          <Row label={t.epochMilliseconds} value={String(found.ms)} />
          <Row label={`ISO 8601 (${tz})`} value={isoWithOffset(found.ms, tz)} />
          <Row label="ISO 8601 (UTC)" value={new Date(found.ms).toISOString()} />
          <Row label={t.fullDate} value={formatLong(found.ms, tz, lang)} />
          <Row label={t.relative} value={relativeTime(found.ms, undefined, lang)} />
        </>
      )}
      <h3>{t.convertHead2}</h3>
      <div className="inline">
        <span>{t.timeInTz(tz)}</span>
        <DateTimePicker value={wall} onChange={setWall} tz={tz} ariaLabel={t.timeInTz(tz)} />
      </div>
      {epoch !== null && (
        <>
          <Row label={t.epochSeconds} value={String(Math.floor(epoch / 1000))} />
          <Row label={t.epochMilliseconds} value={String(epoch)} />
          <Row label="ISO 8601 (UTC)" value={new Date(epoch).toISOString()} />
        </>
      )}
    </div>
  );
}

const HOLIDAY_KEY = 'tulxit:holidays';

function Diff({ tz }: { tz: string }) {
  const { t } = useTimeI18n();
  const [start, setStart] = useState(() => toWall(Date.now(), tz));
  const [end, setEnd] = useState(() => toWall(Date.now() + 7 * 86_400_000, tz));
  const [includeToday, setIncludeToday] = useState(false);
  const [workOnly, setWorkOnly] = useState(false);
  const [holidayText, setHolidayText] = useState('');

  useEffect(() => {
    try { setHolidayText(localStorage.getItem(HOLIDAY_KEY) ?? ''); } catch { /* localStorage tidak tersedia */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(HOLIDAY_KEY, holidayText); } catch { /* abaikan */ }
  }, [holidayText]);

  const a0 = parseWall(start), b0 = parseWall(end);
  let view: React.ReactNode = <p className="status err">{t.errFillStartEnd}</p>;

  if (a0 && b0) {
    const swapped = wallCmp(a0, b0) > 0;
    const a = swapped ? b0 : a0;
    const b0s = swapped ? a0 : b0;
    const b = includeToday ? addDaysWall(b0s, 1) : b0s;
    const r = diffWall(a, b);
    const parts = [
      [r.years, t.unitYears],
      [r.months, t.unitMonths],
      [r.days, t.unitDays],
      [r.hours, t.unitHours],
      [r.minutes, t.unitMinutes],
      [r.seconds, t.unitSeconds],
    ] as const;
    const text = parts.filter(([n]) => n > 0).map(([n, u]) => `${n} ${u}`).join(' ') || t.zeroSeconds;
    const wd = workOnly ? workingDays(a, b, parseHolidays(holidayText)) : null;
    view = (
      <>
        {swapped && <p className="text-mut small">{t.warnSwapped}</p>}
        <div className="big">{text}</div>
        <Row label={t.totalDays} value={String(r.totalDays)} />
        <Row label={t.totalWeeks} value={(r.totalDays / 7).toFixed(2)} />
        <Row label={t.totalHours} value={String(Math.floor(r.totalSeconds / 3600))} />
        <Row label={t.totalMinutes} value={String(Math.floor(r.totalSeconds / 60))} />
        <Row label={t.totalSeconds} value={String(r.totalSeconds)} />
        {wd !== null && <Row label={t.workDaysResult} value={String(wd)} />}
      </>
    );
  }

  return (
    <div className="stack">
      <div className="form-row">
        <div className="inline"><span>{t.startLabel}</span><DateTimePicker value={start} onChange={setStart} tz={tz} ariaLabel={t.startLabel} /></div>
        <div className="inline"><span>{t.endLabel}</span><DateTimePicker value={end} onChange={setEnd} tz={tz} ariaLabel={t.endLabel} /></div>
      </div>
      <div className="form-row">
        <label className="inline"><input type="checkbox" checked={includeToday} onChange={(e) => setIncludeToday(e.target.checked)} /> {t.includeTodayLabel}</label>
        <label className="inline"><input type="checkbox" checked={workOnly} onChange={(e) => setWorkOnly(e.target.checked)} /> {t.workOnlyLabel}</label>
      </div>
      {workOnly && (
        <label className="pane">
          <span>{t.holidaysLabel}</span>
          <textarea className="editor small-editor" value={holidayText} onChange={(e) => setHolidayText(e.target.value)} placeholder={t.holidaysPlaceholder} spellCheck={false} />
        </label>
      )}
      {view}
    </div>
  );
}

const UNIT_KEYS: Unit[] = ['second', 'minute', 'hour', 'day', 'week', 'month', 'year'];

function Add({ tz }: { tz: string }) {
  const { lang, t } = useTimeI18n();
  const [base, setBase] = useState(() => toWall(Date.now(), tz));
  const [sign, setSign] = useState<1 | -1>(1);
  const [amount, setAmount] = useState('30');
  const [unit, setUnit] = useState<Unit>('day');
  const w = parseWall(base);
  const n = Number(amount);
  const ok = w && amount.trim() !== '' && Number.isFinite(n);
  const result = ok ? addDuration(w, sign * n, unit, tz) : null;

  return (
    <div className="stack">
      <div className="form-row">
        <div className="inline"><span>{t.initialDateLabel}</span><DateTimePicker value={base} onChange={setBase} tz={tz} ariaLabel={t.initialDateLabel} /></div>
        <label className="inline">
          <select value={sign} onChange={(e) => setSign(Number(e.target.value) as 1 | -1)}>
            <option value={1}>{t.addOp}</option>
            <option value={-1}>{t.subOp}</option>
          </select>
          <input className="input narrow" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <select value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
            {UNIT_KEYS.map((u) => <option key={u} value={u}>{t.units[u]}</option>)}
          </select>
        </label>
      </div>
      {result === null ? <p className="status err">{t.errFillValidBaseAmount}</p> : (
        <>
          <div className="big">{toWall(result, tz).replace('T', ' ')}</div>
          <Row label={t.fullDate} value={formatLong(result, tz, lang)} />
          <Row label={`ISO 8601 (${tz})`} value={isoWithOffset(result, tz)} />
          <Row label={t.epochSeconds} value={String(Math.floor(result / 1000))} />
        </>
      )}
      <p className="text-mut small">{t.addNote}</p>
    </div>
  );
}

function Zones({ tz }: { tz: string }) {
  const { lang, t } = useTimeI18n();
  const [base, setBase] = useState(() => toWall(Date.now(), tz));
  const w = parseWall(base);
  const epoch = w ? zonedToEpoch(w, tz) : null;
  return (
    <div className="stack">
      <div className="inline"><span>{t.timeInTz(tz)}</span><DateTimePicker value={base} onChange={setBase} tz={tz} ariaLabel={t.timeInTz(tz)} /></div>
      <button className="btn fit" onClick={() => setBase(toWall(Date.now(), tz))}>{t.useCurrentTime}</button>
      {epoch === null ? <p className="status err">{t.errFillValidDate}</p> : (
        <div className="tw">
          <table>
            <thead><tr><th>{t.thZone}</th><th>{t.thTime}</th><th>{t.thUtcOffset}</th></tr></thead>
            <tbody>
              {PRESET_ZONES.map((z) => (
                <tr key={z.tz} className={z.tz === tz ? 'hl' : ''}>
                  <td>{(lang === 'en' && z.labelEn) ? z.labelEn : z.label}<br /><span className="text-mut small">{z.tz}</span></td>
                  <td><code>{toWall(epoch, z.tz).replace('T', ' ')}</code></td>
                  <td>{formatOffset(tzOffsetMs(epoch, z.tz))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
