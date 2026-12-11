// Cron: parser (5 atau 6 field, nama bulan/hari, @alias), penjelasan bahasa Indonesia/Inggris, dan jadwal berikutnya per zona waktu.
// Tanpa dependensi. Semantik hari mengikuti Vixie cron: bila tanggal dan hari-minggu sama-sama dibatasi, salah satu yang cocok sudah cukup.
import { DAY, toWall, zonedToEpoch, type Wall } from './utils';
import type { Lang } from '@/lib/store';

export interface CronField { set: number[]; raw: string; star: boolean }
export interface Cron { sec: CronField | null; minute: CronField; hour: CronField; dom: CronField; month: CronField; dow: CronField }

const MONTHS_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DOW_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const CRON_PRESETS: { expr: string; label: string; labelEn: string }[] = [
  { expr: '* * * * *', label: 'Setiap menit', labelEn: 'Every minute' },
  { expr: '*/5 * * * *', label: 'Setiap 5 menit', labelEn: 'Every 5 minutes' },
  { expr: '0 * * * *', label: 'Setiap jam', labelEn: 'Every hour' },
  { expr: '0 9 * * *', label: 'Setiap hari pukul 09:00', labelEn: 'Every day at 09:00' },
  { expr: '0 9 * * 1-5', label: 'Hari kerja pukul 09:00', labelEn: 'Weekdays at 09:00' },
  { expr: '0 0 * * 0', label: 'Setiap Minggu tengah malam', labelEn: 'Every Sunday at midnight' },
  { expr: '0 0 1 * *', label: 'Tanggal 1 tiap bulan', labelEn: 'First day of every month' },
  { expr: '0 0 1 1 *', label: 'Tiap tahun baru', labelEn: 'Every New Year' },
  { expr: '*/15 9-17 * * 1-5', label: 'Tiap 15 menit jam kerja', labelEn: 'Every 15 minutes during working hours' },
];

const ALIASES: Record<string, string> = {
  '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *',
};

function parseField(raw: string, name: string, min: number, max: number, names?: string[], nameBase = 0): CronField {
  const text = raw.trim();
  if (/[LW#]/i.test(text) && !(names && names.some((n) => text.toUpperCase().includes(n)) && !/[LW#]/.test(text.toUpperCase().replace(new RegExp(names.join('|'), 'g'), '')))) {
    throw new Error(`Field ${name}: karakter L, W, dan # (gaya Quartz) belum didukung.`);
  }
  const num = (s: string): number => {
    const up = s.toUpperCase();
    const ni = names ? names.indexOf(up) : -1;
    const v = ni >= 0 ? ni + nameBase : /^\d+$/.test(s) ? Number(s) : NaN;
    if (Number.isNaN(v)) throw new Error(`Field ${name}: nilai "${s}" tidak valid.`);
    if (v < min || v > max) throw new Error(`Field ${name}: ${s} di luar rentang ${min}-${max}.`);
    return v;
  };
  const out = new Set<number>();
  for (const part of text.split(',')) {
    if (!part) throw new Error(`Field ${name}: elemen kosong pada daftar.`);
    const [rangePart, stepPart, extra] = part.split('/');
    if (extra !== undefined) throw new Error(`Field ${name}: "${part}" memiliki lebih dari satu "/".`);
    let step = 1;
    if (stepPart !== undefined) {
      if (!/^\d+$/.test(stepPart) || Number(stepPart) < 1) throw new Error(`Field ${name}: langkah "/${stepPart}" harus bilangan bulat >= 1.`);
      step = Number(stepPart);
    }
    let a: number, b: number;
    if (rangePart === '*' || rangePart === '?') { a = min; b = max; }
    else if (rangePart.includes('-')) {
      const [x, y] = rangePart.split('-');
      a = num(x); b = num(y);
      if (a > b) throw new Error(`Field ${name}: rentang ${rangePart} terbalik.`);
    } else { a = num(rangePart); b = stepPart !== undefined ? max : a; }
    for (let v = a; v <= b; v += step) out.add(v);
  }
  const set = [...out].sort((x, y) => x - y);
  if (set.length === 0) throw new Error(`Field ${name}: himpunan nilai kosong.`);
  return { set, raw: text, star: (text === '*' || text === '?') };
}

export function parseCron(expr: string): Cron {
  const trimmed = expr.trim();
  if (!trimmed) throw new Error('Ekspresi cron kosong.');
  const resolved = ALIASES[trimmed] ?? trimmed;
  if (resolved === '@reboot') throw new Error('@reboot tidak didukung (hanya waktu berulang).');
  const tokens = resolved.split(/\s+/);
  if (tokens.length !== 5 && tokens.length !== 6) {
    throw new Error(`Ekspresi harus memiliki 5 field (atau 6 dengan detik), ditemukan ${tokens.length}.`);
  }
  let sec: CronField | null = null;
  let minuteTok: string, hourTok: string, domTok: string, monthTok: string, dowTok: string;
  if (tokens.length === 6) {
    [sec, minuteTok, hourTok, domTok, monthTok, dowTok] = [
      parseField(tokens[0], 'detik', 0, 59),
      tokens[1], tokens[2], tokens[3], tokens[4], tokens[5],
    ];
  } else {
    [minuteTok, hourTok, domTok, monthTok, dowTok] = tokens;
  }
  const minute = parseField(minuteTok, 'menit', 0, 59);
  const hour = parseField(hourTok, 'jam', 0, 23);
  const dom = parseField(domTok, 'hari-bulan', 1, 31);
  const month = parseField(monthTok, 'bulan', 1, 12, MON_NAMES, 1);
  const dow = parseField(dowTok, 'hari-minggu', 0, 7, DOW_NAMES, 0);
  const dset = new Set(dow.set.map((x) => (x === 7 ? 0 : x)));
  dow.set = [...dset].sort((a, b) => a - b);
  return { sec, minute, hour, dom, month, dow };
}

function dayMatches(c: Cron, y: number, mo: number, d: number): boolean {
  if (!c.month.set.includes(mo)) return false;
  const domOk = c.dom.set.includes(d);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  const dowOk = c.dow.set.includes(dt.getUTCDay());
  if (c.dom.star && c.dow.star) return true;
  if (c.dom.star) return dowOk;
  if (c.dow.star) return domOk;
  return domOk || dowOk;
}

/** Waktu-waktu eksekusi berikutnya (epoch ms) setelah `from`. Jam yang tidak ada karena DST dilewati; jam ganda dijalankan sekali. */
export function nextRuns(c: Cron, from: number, tz: string, count = 5): number[] {
  const out: number[] = [];
  const start = toWall(from, tz);
  const y0 = +start.slice(0, 4), m0 = +start.slice(5, 7), d0 = +start.slice(8, 10);
  const secs = c.sec ? c.sec.set : [0];
  for (let i = 0; i < 366 * 9 && out.length < count; i++) {
    const day = new Date(Date.UTC(y0, m0 - 1, d0) + i * DAY);
    const y = day.getUTCFullYear(), mo = day.getUTCMonth() + 1, d = day.getUTCDate();
    if (!dayMatches(c, y, mo, d)) continue;
    for (const h of c.hour.set) for (const mi of c.minute.set) for (const s of secs) {
      const w: Wall = { y, mo, d, h, mi, s };
      const ep = zonedToEpoch(w, tz);
      if (ep <= from) continue;
      const back = toWall(ep, tz);
      const want = `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      if (back !== want) continue; // jam tidak ada (lompat DST)
      out.push(ep);
      if (out.length >= count) return out;
    }
  }
  return out;
}

const andJoin = (xs: string[], lang: Lang) => {
  if (xs.length <= 1) return xs.join('');
  const conj = lang === 'en' ? ' and ' : ' dan ';
  return `${xs.slice(0, -1).join(', ')}${conj}${xs[xs.length - 1]}`;
};

const hh = (h: number) => String(h).padStart(2, '0');

function stepOf(set: number[], min: number, max: number): number | null {
  if (set.length < 2 || set[0] !== min) return null;
  const n = set[1] - set[0];
  if (n < 2) return null;
  for (let i = 0; i < set.length; i++) if (set[i] !== min + i * n) return null;
  return min + (set.length - 1) * n + n > max ? n : null;
}

const consecutive = (set: number[]) => set.length > 1 && set.every((v, i) => i === 0 || v === set[i - 1] + 1);

export function describeCron(c: Cron, lang: Lang = 'id'): string {
  const isEn = lang === 'en';
  const M = c.minute.set, H = c.hour.set;
  const allM = M.length === 60, allH = H.length === 24;
  const parts: string[] = [];
  let time: string;
  const hourRange = consecutive(H)
    ? isEn
      ? `between ${hh(H[0])}:00 and ${hh(H[H.length - 1])}:59`
      : `antara pukul ${hh(H[0])}:00 dan ${hh(H[H.length - 1])}:59`
    : '';
  const mStep = stepOf(M, 0, 59), hStep = stepOf(H, 0, 23);

  if (allM && allH) {
    time = isEn ? 'Every minute' : 'Setiap menit';
  } else if (allH) {
    if (mStep) time = isEn ? `Every ${mStep} minutes` : `Setiap ${mStep} menit`;
    else time = isEn ? `Every hour at minute ${andJoin(M.map(String), lang)}` : `Setiap jam pada menit ke-${andJoin(M.map(String), lang)}`;
  } else if (allM) {
    time = hourRange
      ? isEn ? `Every minute ${hourRange}` : `Setiap menit ${hourRange}`
      : isEn ? `Every minute at hour ${andJoin(H.map(String), lang)}` : `Setiap menit pada jam ${andJoin(H.map(String), lang)}`;
  } else if (mStep) {
    time = hourRange
      ? isEn ? `Every ${mStep} minutes ${hourRange}` : `Setiap ${mStep} menit ${hourRange}`
      : isEn ? `Every ${mStep} minutes at hour ${andJoin(H.map(String), lang)}` : `Setiap ${mStep} menit pada jam ${andJoin(H.map(String), lang)}`;
  } else if (M.length === 1 && hStep) {
    time = isEn ? `Every ${hStep} hours at minute ${M[0]}` : `Setiap ${hStep} jam pada menit ke-${M[0]}`;
  } else if (M.length * H.length <= 6) {
    time = isEn ? `At ${andJoin(H.flatMap((h) => M.map((m) => `${hh(h)}:${hh(m)}`)), lang)}` : `Pukul ${andJoin(H.flatMap((h) => M.map((m) => `${hh(h)}:${hh(m)}`)), lang)}`;
  } else if (hourRange && M.length === 1) {
    time = isEn
      ? `Every hour ${hourRange.replace(':59', ':00')} (at minute ${M[0]})`
      : `Setiap jam ${hourRange.replace(':59', ':00')} (menit ke-${M[0]})`;
  } else {
    time = isEn
      ? `At minute ${andJoin(M.map(String), lang)} at hour ${andJoin(H.map(String), lang)}`
      : `Pada menit ke-${andJoin(M.map(String), lang)} pada jam ${andJoin(H.map(String), lang)}`;
  }

  if (c.sec && !(c.sec.set.length === 1 && c.sec.set[0] === 0)) {
    const sStep = stepOf(c.sec.set, 0, 59);
    const secDesc = c.sec.set.length === 60
      ? isEn ? 'Every second' : 'Setiap detik'
      : sStep
      ? isEn ? `Every ${sStep} seconds` : `Setiap ${sStep} detik`
      : isEn ? `At second ${andJoin(c.sec.set.map(String), lang)}` : `Pada detik ke-${andJoin(c.sec.set.map(String), lang)}`;
    time = secDesc + ', ' + time.charAt(0).toLowerCase() + time.slice(1);
  }
  parts.push(time);

  const domText = c.dom.star
    ? (/^\*\/\d+$/.test(c.dom.raw) && c.dom.set.length > 1
      ? isEn ? `every ${stepOf(c.dom.set, 1, 31) ?? 1} days` : `setiap ${stepOf(c.dom.set, 1, 31) ?? 1} hari`
      : '')
    : isEn ? `on day ${andJoin(c.dom.set.map(String), lang)} of the month` : `pada tanggal ${andJoin(c.dom.set.map(String), lang)}`;

  let dowText = '';
  if (!c.dow.star) {
    const d = c.dow.set;
    const daysArr = isEn ? DAYS_EN : DAYS_ID;
    if (d.join() === '1,2,3,4,5') {
      dowText = isEn ? 'Monday through Friday' : 'Senin sampai Jumat';
    } else if (d.join() === '0,6') {
      dowText = isEn ? 'Saturday and Sunday' : 'Sabtu dan Minggu';
    } else if (consecutive(d)) {
      dowText = isEn ? `${daysArr[d[0]]} through ${daysArr[d[d.length - 1]]}` : `${daysArr[d[0]]} sampai ${daysArr[d[d.length - 1]]}`;
    } else {
      dowText = andJoin(d.map((x) => daysArr[x]), lang);
    }
    dowText = isEn ? `on ${dowText}` : `pada hari ${dowText}`;
  }

  const monthsArr = isEn ? MONTHS_EN : MONTHS_ID;
  const monText = c.month.set.length === 12
    ? ''
    : consecutive(c.month.set)
    ? isEn
      ? `from ${monthsArr[c.month.set[0] - 1]} through ${monthsArr[c.month.set[c.month.set.length - 1] - 1]}`
      : `dari bulan ${monthsArr[c.month.set[0] - 1]} sampai ${monthsArr[c.month.set[c.month.set.length - 1] - 1]}`
    : isEn
    ? `in ${andJoin(c.month.set.map((m) => monthsArr[m - 1]), lang)}`
    : `pada bulan ${andJoin(c.month.set.map((m) => monthsArr[m - 1]), lang)}`;

  if (!c.dom.star && !c.dow.star) {
    parts.push(isEn ? `${domText} or ${dowText}` : `${domText} atau ${dowText}`);
  } else {
    if (dowText) parts.push(dowText);
    if (domText) parts.push(domText);
  }
  if (monText) parts.push(monText);
  if (parts.length === 1 && (time.startsWith('Pukul') || time.startsWith('At'))) {
    parts.push(isEn ? 'every day' : 'setiap hari');
  }
  return parts.join(', ');
}
