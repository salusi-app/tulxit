// Fungsi murni untuk tool Time. Tanpa dependensi: hanya Date dan Intl bawaan browser.

export const DAY = 86_400_000;
export const pad = (n: number, len = 2) => String(Math.abs(n)).padStart(len, '0');

export interface Wall { y: number; mo: number; d: number; h: number; mi: number; s: number }

/** Selisih (ms) antara jam dinding di zona `tz` dan UTC pada saat `epoch`. */
export function tzOffsetMs(epoch: number, tz: string): number {
  const sec = Math.floor(epoch / 1000) * 1000;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(new Date(sec));
  const p: Record<string, number> = {};
  for (const x of parts) if (x.type !== 'literal') p[x.type] = Number(x.value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - sec;
}

export function formatOffset(ms: number): string {
  const sign = ms < 0 ? '-' : '+';
  const min = Math.round(Math.abs(ms) / 60_000);
  return `${sign}${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

/**
 * Jam dinding di zona `tz` -> epoch (ms). Menangani DST dengan aturan "compatible" (sama seperti Temporal/Java):
 * jam yang tidak ada (lompat maju) digeser maju, jam yang muncul dua kali (mundur) memakai kemunculan pertama.
 */
export function zonedToEpoch(w: Wall, tz: string): number {
  const guess = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);
  const before = tzOffsetMs(guess - DAY, tz);
  const after = tzOffsetMs(guess + DAY, tz);
  const valid = [before, after].filter((o, i, a) => a.indexOf(o) === i).map((o) => guess - o).filter((e) => tzOffsetMs(e, tz) === guess - e);
  if (valid.length) return Math.min(...valid); // satu = normal, dua = jam ganda (ambil yang pertama)
  return guess - before; // jam tidak ada: geser maju mengikuti offset sebelum lompatan
}

export function parseWall(str: string): Wall | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(str.trim());
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: m[6] ? +m[6] : 0 };
}

/** Epoch -> string jam dinding 'YYYY-MM-DDTHH:mm:ss' di zona `tz`. */
export function toWall(epoch: number, tz: string): string {
  const d = new Date(epoch + tzOffsetMs(epoch, tz));
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

export function isoWithOffset(epoch: number, tz: string): string {
  const ms = pad(((epoch % 1000) + 1000) % 1000, 3);
  return `${toWall(epoch, tz)}.${ms}${formatOffset(tzOffsetMs(epoch, tz))}`;
}

export function formatLong(epoch: number, tz: string, lang = 'id'): string {
  const loc = lang === 'en' ? 'en-US' : 'id-ID';
  return new Intl.DateTimeFormat(loc, { timeZone: tz, dateStyle: 'full', timeStyle: 'long', hourCycle: lang === 'en' ? undefined : 'h23' }).format(new Date(epoch));
}

export function relativeTime(epoch: number, now = Date.now(), lang = 'id'): string {
  const diff = (epoch - now) / 1000;
  const rtf = new Intl.RelativeTimeFormat(lang === 'en' ? 'en' : 'id', { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31_557_600], ['month', 2_629_800], ['day', 86_400], ['hour', 3600], ['minute', 60]];
  for (const [u, sec] of units) if (Math.abs(diff) >= sec) return rtf.format(Math.round(diff / sec), u);
  return rtf.format(Math.round(diff), 'second');
}

/** Epoch (detik/milidetik, otomatis) atau teks tanggal -> epoch ms. */
export function detectInput(raw: string, lang = 'id'): { ms: number; kind: string } | null {
  const t = raw.trim();
  if (!t) return null;
  const isEn = lang === 'en';
  if (/^-?\d+(\.\d+)?$/.test(t)) {
    const n = Number(t);
    return Math.abs(n) < 1e11
      ? { ms: Math.round(n * 1000), kind: isEn ? 'epoch seconds' : 'epoch detik' }
      : { ms: Math.round(n), kind: isEn ? 'epoch milliseconds' : 'epoch milidetik' };
  }
  const ms = Date.parse(t);
  return Number.isNaN(ms) ? null : { ms, kind: isEn ? 'date string' : 'teks tanggal' };
}

const daysInMonth = (y: number, m0: number) => new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();

export interface DiffResult {
  years: number; months: number; days: number; hours: number; minutes: number; seconds: number;
  totalDays: number; totalSeconds: number;
}

const wallMs = (w: Wall) => Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);

/** Tambah n bulan ke jam dinding; tanggal dipotong ke akhir bulan (31 Jan + 1 bulan = 28/29 Feb). */
function addMonthsWall(w: Wall, n: number): Wall {
  const total = w.y * 12 + (w.mo - 1) + n;
  const y = Math.floor(total / 12);
  const m0 = ((total % 12) + 12) % 12;
  return { ...w, y, mo: m0 + 1, d: Math.min(w.d, daysInMonth(y, m0)) };
}

/** Selisih kalender antara dua jam dinding (a <= b): bulan penuh dulu, sisanya dalam hari dan jam. */
export function diffWall(a: Wall, b: Wall): DiffResult {
  let months = (b.y - a.y) * 12 + (b.mo - a.mo);
  if (wallMs(addMonthsWall(a, months)) > wallMs(b)) months--;
  const rem = wallMs(b) - wallMs(addMonthsWall(a, months));
  const days = Math.floor(rem / DAY);
  const left = rem - days * DAY;
  const total = wallMs(b) - wallMs(a);
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days,
    hours: Math.floor(left / 3_600_000),
    minutes: Math.floor((left % 3_600_000) / 60_000),
    seconds: Math.floor((left % 60_000) / 1000),
    totalDays: Math.floor(total / DAY),
    totalSeconds: Math.floor(total / 1000),
  };
}

export const wallCmp = (a: Wall, b: Wall) => Date.UTC(a.y, a.mo - 1, a.d, a.h, a.mi, a.s) - Date.UTC(b.y, b.mo - 1, b.d, b.h, b.mi, b.s);

/** Tambah 1 hari kalender (dipakai untuk opsi "include today"). */
export function addDaysWall(w: Wall, n: number): Wall {
  const d = new Date(Date.UTC(w.y, w.mo - 1, w.d + n, w.h, w.mi, w.s));
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: w.h, mi: w.mi, s: w.s };
}

export const dateKey = (y: number, mo: number, d: number) => `${pad(y, 4)}-${pad(mo)}-${pad(d)}`;

export function parseHolidays(text: string): Set<string> {
  return new Set(text.split(/[\s,;]+/).map((x) => x.trim()).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)));
}

/** Hitung hari kerja pada rentang tanggal [start, end) (tanpa Sabtu, Minggu, dan hari libur). */
export function workingDays(start: Wall, end: Wall, holidays: Set<string>): number {
  let count = 0;
  const from = Date.UTC(start.y, start.mo - 1, start.d);
  const to = Date.UTC(end.y, end.mo - 1, end.d);
  for (let t = from; t < to; t += DAY) {
    const dt = new Date(t);
    const dow = dt.getUTCDay();
    if (dow === 0 || dow === 6) continue;
    if (holidays.has(dateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()))) continue;
    count++;
  }
  return count;
}

export type Unit = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

/** Tambah (n>0) atau kurang (n<0) durasi. Jam/menit/detik = durasi nyata; hari ke atas = aritmatika kalender. */
export function addDuration(base: Wall, n: number, unit: Unit, tz: string): number {
  const fixed: Partial<Record<Unit, number>> = { second: 1000, minute: 60_000, hour: 3_600_000 };
  if (fixed[unit]) return zonedToEpoch(base, tz) + n * fixed[unit]!;
  let y = base.y, mo = base.mo - 1, d = base.d;
  if (unit === 'day') d += n;
  else if (unit === 'week') d += n * 7;
  else {
    const total = mo + (unit === 'year' ? n * 12 : n);
    y += Math.floor(total / 12);
    mo = ((total % 12) + 12) % 12;
    d = Math.min(d, daysInMonth(y, mo)); // 31 Jan + 1 bulan = 28/29 Feb
  }
  const dt = new Date(Date.UTC(y, mo, d, base.h, base.mi, base.s));
  return zonedToEpoch({ y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate(), h: base.h, mi: base.mi, s: base.s }, tz);
}

export const PRESET_ZONES: { tz: string; label: string; labelEn?: string }[] = [
  { tz: 'Asia/Jakarta', label: 'WIB (Jakarta)', labelEn: 'WIB (Jakarta)' },
  { tz: 'Asia/Makassar', label: 'WITA (Makassar)', labelEn: 'WITA (Makassar)' },
  { tz: 'Asia/Jayapura', label: 'WIT (Jayapura)', labelEn: 'WIT (Jayapura)' },
  { tz: 'UTC', label: 'UTC', labelEn: 'UTC' },
  { tz: 'Asia/Singapore', label: 'Singapura', labelEn: 'Singapore' },
  { tz: 'Asia/Tokyo', label: 'Tokyo', labelEn: 'Tokyo' },
  { tz: 'Asia/Dubai', label: 'Dubai', labelEn: 'Dubai' },
  { tz: 'Asia/Kolkata', label: 'India', labelEn: 'India' },
  { tz: 'Europe/London', label: 'London', labelEn: 'London' },
  { tz: 'Europe/Berlin', label: 'Berlin', labelEn: 'Berlin' },
  { tz: 'America/New_York', label: 'New York', labelEn: 'New York' },
  { tz: 'America/Los_Angeles', label: 'Los Angeles', labelEn: 'Los Angeles' },
  { tz: 'Australia/Sydney', label: 'Sydney', labelEn: 'Sydney' },
];

export function allZones(): string[] {
  try {
    return (Intl as unknown as { supportedValuesOf: (k: string) => string[] }).supportedValuesOf('timeZone');
  } catch {
    return PRESET_ZONES.map((z) => z.tz);
  }
}
