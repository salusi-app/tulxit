'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useTimeI18n } from './i18n';
import { pad, parseWall, toWall, type Wall } from './utils';

const MONTHS = {
  id: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
} as const;

const MONTHS_SHORT = {
  id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
} as const;

const WEEKDAYS = {
  id: ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
} as const;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const formatWall = (w: Wall) => `${pad(w.y, 4)}-${pad(w.mo)}-${pad(w.d)}T${pad(w.h)}:${pad(w.mi)}:${pad(w.s)}`;

interface Cell { y: number; mo: number; d: number; outside: boolean }

function buildCalendar(year: number, month: number): Cell[] {
  // month is 1..12; Monday = 0 .. Sunday = 6
  const firstDow = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(year, month - 1, 0)).getUTCDate();
  const prevY = month === 1 ? year - 1 : year;
  const prevM = month === 1 ? 12 : month - 1;
  const nextY = month === 12 ? year + 1 : year;
  const nextM = month === 12 ? 1 : month + 1;

  const cells: Cell[] = [];
  for (let i = firstDow - 1; i >= 0; i--) cells.push({ y: prevY, mo: prevM, d: prevMonthDays - i, outside: true });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ y: year, mo: month, d, outside: false });
  for (let d = 1; cells.length < 42; d++) cells.push({ y: nextY, mo: nextM, d, outside: true });
  return cells;
}

interface Props {
  value: string;
  onChange: (next: string) => void;
  tz: string;
  ariaLabel?: string;
}

export default function DateTimePicker({ value, onChange, tz, ariaLabel }: Props) {
  const { lang } = useTimeI18n();
  const parsed = useMemo(() => parseWall(value) ?? parseWall(toWall(Date.now(), tz))!, [value, tz]);
  const [open, setOpen] = useState(false);
  const [viewY, setViewY] = useState(parsed.y);
  const [viewM, setViewM] = useState(parsed.mo);
  const [alignRight, setAlignRight] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Sinkronkan bulan tampilan saat popover dibuka
  useEffect(() => {
    if (!open) return;
    setViewY(parsed.y);
    setViewM(parsed.mo);
    const rect = wrapRef.current?.getBoundingClientRect();
    if (rect) setAlignRight(rect.left + 300 > window.innerWidth && rect.right > 300);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tutup saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const today = useMemo(() => parseWall(toWall(Date.now(), tz))!, [tz, open]); // eslint-disable-line react-hooks/exhaustive-deps
  const cells = useMemo(() => buildCalendar(viewY, viewM), [viewY, viewM]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewY, viewM - 1 + delta, 1));
    setViewY(dt.getUTCFullYear());
    setViewM(dt.getUTCMonth() + 1);
  };

  const pickDay = (c: Cell) => {
    onChange(formatWall({ ...parsed, y: c.y, mo: c.mo, d: c.d }));
    setViewY(c.y);
    setViewM(c.mo);
  };

  const setTimePart = (part: 'h' | 'mi' | 's', raw: string) => {
    const num = Number(raw);
    if (!Number.isFinite(num)) return;
    const max = part === 'h' ? 23 : 59;
    onChange(formatWall({ ...parsed, [part]: clamp(Math.trunc(num), 0, max) }));
  };

  const pickNow = () => {
    const nowWall = toWall(Date.now(), tz);
    onChange(nowWall);
    const w = parseWall(nowWall);
    if (w) { setViewY(w.y); setViewM(w.mo); }
  };

  const dateText = lang === 'en'
    ? `${MONTHS_SHORT.en[parsed.mo - 1]} ${pad(parsed.d)}, ${parsed.y}`
    : `${pad(parsed.d)} ${MONTHS_SHORT.id[parsed.mo - 1]} ${parsed.y}`;
  const timeText = `${pad(parsed.h)}:${pad(parsed.mi)}:${pad(parsed.s)}`;

  return (
    <div className="dtp" ref={wrapRef}>
      <button
        type="button"
        className={`dtp-trigger${open ? ' open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={ariaLabel}
      >
        <Calendar size={15} className="dtp-ico" aria-hidden />
        <span className="dtp-date">{dateText}</span>
        <span className="dtp-sep" aria-hidden>·</span>
        <span className="dtp-time">{timeText}</span>
      </button>

      {open && (
        <div className={`dtp-pop${alignRight ? ' right' : ''}`} role="dialog" aria-label={lang === 'en' ? 'Pick date and time' : 'Pilih tanggal dan waktu'}>
          <div className="dtp-head">
            <button type="button" className="dtp-nav" onClick={() => shiftMonth(-1)} aria-label={lang === 'en' ? 'Previous month' : 'Bulan sebelumnya'}>
              <ChevronLeft size={16} />
            </button>
            <div className="dtp-my">
              <select
                className="dtp-month"
                aria-label={lang === 'en' ? 'Month' : 'Bulan'}
                value={viewM}
                onChange={(e) => setViewM(Number(e.target.value))}
              >
                {MONTHS[lang].map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
              <input
                type="number"
                className="dtp-year"
                aria-label={lang === 'en' ? 'Year' : 'Tahun'}
                min={1900}
                max={2100}
                value={viewY}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  if (Number.isFinite(y) && y >= 1 && y <= 9999) setViewY(y);
                }}
              />
            </div>
            <button type="button" className="dtp-nav" onClick={() => shiftMonth(1)} aria-label={lang === 'en' ? 'Next month' : 'Bulan berikutnya'}>
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="dtp-wk" aria-hidden>
            {WEEKDAYS[lang].map((w) => <span key={w}>{w}</span>)}
          </div>

          <div className="dtp-grid">
            {cells.map((c) => {
              const isSel = c.y === parsed.y && c.mo === parsed.mo && c.d === parsed.d;
              const isToday = c.y === today.y && c.mo === today.mo && c.d === today.d;
              return (
                <button
                  key={`${c.y}-${c.mo}-${c.d}`}
                  type="button"
                  className={`dtp-day${c.outside ? ' out' : ''}${isToday ? ' today' : ''}${isSel ? ' sel' : ''}`}
                  onClick={() => pickDay(c)}
                  aria-pressed={isSel}
                >
                  {c.d}
                </button>
              );
            })}
          </div>

          <div className="dtp-trow">
            <span className="dtp-tlabel"><Clock size={14} aria-hidden /> {lang === 'en' ? 'Time' : 'Waktu'}</span>
            <div className="dtp-tinputs">
              <input type="number" min={0} max={23} value={pad(parsed.h)} onChange={(e) => setTimePart('h', e.target.value)} aria-label={lang === 'en' ? 'Hours' : 'Jam'} />
              <span>:</span>
              <input type="number" min={0} max={59} value={pad(parsed.mi)} onChange={(e) => setTimePart('mi', e.target.value)} aria-label={lang === 'en' ? 'Minutes' : 'Menit'} />
              <span>:</span>
              <input type="number" min={0} max={59} value={pad(parsed.s)} onChange={(e) => setTimePart('s', e.target.value)} aria-label={lang === 'en' ? 'Seconds' : 'Detik'} />
            </div>
          </div>

          <div className="dtp-foot">
            <button type="button" className="link-btn" onClick={pickNow}>{lang === 'en' ? 'Now' : 'Sekarang'}</button>
            <button type="button" className="btn btn-primary dtp-done" onClick={() => setOpen(false)}>{lang === 'en' ? 'Done' : 'Selesai'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
