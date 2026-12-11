import { useApp, type Lang } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';

export type TimeDict = {
  timezone: string;
  commonGroup: string;
  allZonesGroup: string;
  loading: string;
  tabNow: string;
  tabConvert: string;
  tabDiff: string;
  tabAdd: string;
  tabZones: string;
  tabCron: string;
  // Now
  epochSeconds: string;
  epochMilliseconds: string;
  fullDate: string;
  browserTz: (tz: string) => string;
  // Convert
  convertHead1: string;
  convertPlaceholder: string;
  errInvalidFormat: string;
  detectedPrefix: string;
  relative: string;
  convertHead2: string;
  timeInTz: (tz: string) => string;
  // Diff
  startLabel: string;
  endLabel: string;
  errFillStartEnd: string;
  warnSwapped: string;
  unitYears: string;
  unitMonths: string;
  unitDays: string;
  unitHours: string;
  unitMinutes: string;
  unitSeconds: string;
  zeroSeconds: string;
  includeTodayLabel: string;
  workOnlyLabel: string;
  holidaysLabel: string;
  holidaysPlaceholder: string;
  totalDays: string;
  totalWeeks: string;
  totalHours: string;
  totalMinutes: string;
  totalSeconds: string;
  workDaysResult: string;
  // Add / subtract
  initialDateLabel: string;
  addOp: string;
  subOp: string;
  units: Record<string, string>;
  errFillValidBaseAmount: string;
  addNote: string;
  // Zones
  useCurrentTime: string;
  errFillValidDate: string;
  thZone: string;
  thTime: string;
  thUtcOffset: string;
  // Cron
  cronPresetsLabel: string;
  cronSelectPreset: string;
  cronSelectPlaceholder: string;
  cronCountLabel: string;
  cronCalcFromNow: string;
  cronExprAria: string;
  cronNoRunsWarn: string;
  cronThTimeIn: (tz: string) => string;
  cronThRelative: string;
  cronHelpSummary: string;
  cronHelpRule1: string;
  cronHelpRule2: string;
  cronHelpRule3: string;
  cronHelpRule4: string;
};

export const dict: Record<Lang, TimeDict> = {
  id: {
    timezone: 'Zona waktu',
    commonGroup: 'Umum',
    allZonesGroup: 'Semua zona',
    loading: 'Memuat…',
    tabNow: 'Sekarang',
    tabConvert: 'Konversi',
    tabDiff: 'Selisih tanggal',
    tabAdd: 'Tambah / kurang',
    tabZones: 'Zona waktu',
    tabCron: 'Cron',
    epochSeconds: 'Epoch (detik)',
    epochMilliseconds: 'Epoch (milidetik)',
    fullDate: 'Tanggal lengkap',
    browserTz: (tz: string) => `Zona waktu browser: ${tz}`,
    convertHead1: 'Epoch atau teks tanggal → tanggal',
    convertPlaceholder: '1700000000, 1700000000000, atau 2026-11-19T10:00:00Z',
    errInvalidFormat: 'Format tidak dikenali. Gunakan angka epoch atau tanggal ISO 8601.',
    detectedPrefix: 'Terdeteksi: ',
    relative: 'Relatif',
    convertHead2: 'Tanggal → epoch',
    timeInTz: (tz: string) => `Waktu di ${tz}`,
    startLabel: 'Mulai',
    endLabel: 'Akhir',
    errFillStartEnd: 'Isi tanggal mulai dan tanggal akhir.',
    warnSwapped: 'Tanggal mulai lebih besar dari tanggal akhir, urutan dibalik otomatis.',
    unitYears: 'tahun',
    unitMonths: 'bulan',
    unitDays: 'hari',
    unitHours: 'jam',
    unitMinutes: 'menit',
    unitSeconds: 'detik',
    zeroSeconds: '0 detik',
    includeTodayLabel: 'Include today (hitung tanggal akhir, +1 hari)',
    workOnlyLabel: 'Hitung hari kerja',
    holidaysLabel: 'Hari libur (satu tanggal per baris, format YYYY-MM-DD, tersimpan di browser)',
    holidaysPlaceholder: '2026-12-25\n2027-01-01',
    totalDays: 'Total hari',
    totalWeeks: 'Total minggu',
    totalHours: 'Total jam',
    totalMinutes: 'Total menit',
    totalSeconds: 'Total detik',
    workDaysResult: 'Hari kerja (tanpa Sabtu, Minggu, libur)',
    initialDateLabel: 'Tanggal awal',
    addOp: 'Tambah',
    subOp: 'Kurang',
    units: {
      second: 'detik',
      minute: 'menit',
      hour: 'jam',
      day: 'hari',
      week: 'minggu',
      month: 'bulan',
      year: 'tahun',
    },
    errFillValidBaseAmount: 'Isi tanggal awal dan jumlah yang valid.',
    addNote: 'Satuan hari ke atas memakai aritmatika kalender (31 Jan + 1 bulan = 28/29 Feb). Jam, menit, dan detik memakai durasi nyata.',
    useCurrentTime: 'Pakai waktu sekarang',
    errFillValidDate: 'Isi tanggal yang valid.',
    thZone: 'Zona',
    thTime: 'Waktu',
    thUtcOffset: 'Selisih UTC',
    cronPresetsLabel: 'Contoh',
    cronSelectPreset: 'Pilih contoh cron',
    cronSelectPlaceholder: 'Pilih…',
    cronCountLabel: 'Jumlah',
    cronCalcFromNow: 'Hitung dari sekarang',
    cronExprAria: 'Ekspresi cron',
    cronNoRunsWarn: 'Tidak ada jadwal dalam 9 tahun ke depan (mis. 31 Februari).',
    cronThTimeIn: (tz: string) => `Waktu di ${tz}`,
    cronThRelative: 'Relatif',
    cronHelpSummary: 'Format yang didukung',
    cronHelpRule1: 'menit jam tanggal bulan hari-minggu (5 field), atau 6 field dengan detik di depan.',
    cronHelpRule2: '* semua, a,b daftar, a-b rentang, */n dan a-b/n langkah, nama bulan JAN-DEC, nama hari SUN-SAT (0 dan 7 = Minggu), alias @daily, @hourly, @weekly, @monthly, @yearly.',
    cronHelpRule3: 'Bila tanggal dan hari-minggu sama-sama diisi, jadwal berjalan jika salah satunya cocok (perilaku cron klasik).',
    cronHelpRule4: 'Jam yang tidak ada karena DST dilewati; jam yang muncul dua kali dijalankan sekali. Gaya Quartz (L, W, #, ? bebas) belum didukung.',
  },
  en: {
    timezone: 'Timezone',
    commonGroup: 'Common',
    allZonesGroup: 'All zones',
    loading: 'Loading…',
    tabNow: 'Now',
    tabConvert: 'Conversion',
    tabDiff: 'Date difference',
    tabAdd: 'Add / subtract',
    tabZones: 'Timezones',
    tabCron: 'Cron',
    epochSeconds: 'Epoch (seconds)',
    epochMilliseconds: 'Epoch (milliseconds)',
    fullDate: 'Full date',
    browserTz: (tz: string) => `Browser timezone: ${tz}`,
    convertHead1: 'Epoch or date string → date',
    convertPlaceholder: '1700000000, 1700000000000, or 2026-11-19T10:00:00Z',
    errInvalidFormat: 'Unrecognized format. Use epoch numbers or ISO 8601 date string.',
    detectedPrefix: 'Detected: ',
    relative: 'Relative',
    convertHead2: 'Date → epoch',
    timeInTz: (tz: string) => `Time in ${tz}`,
    startLabel: 'Start',
    endLabel: 'End',
    errFillStartEnd: 'Please enter both start and end dates.',
    warnSwapped: 'Start date is after end date; order was automatically swapped.',
    unitYears: 'years',
    unitMonths: 'months',
    unitDays: 'days',
    unitHours: 'hours',
    unitMinutes: 'minutes',
    unitSeconds: 'seconds',
    zeroSeconds: '0 seconds',
    includeTodayLabel: 'Include today (count end date, +1 day)',
    workOnlyLabel: 'Count business days',
    holidaysLabel: 'Holidays (one date per line, format YYYY-MM-DD, saved in browser)',
    holidaysPlaceholder: '2026-12-25\n2027-01-01',
    totalDays: 'Total days',
    totalWeeks: 'Total weeks',
    totalHours: 'Total hours',
    totalMinutes: 'Total minutes',
    totalSeconds: 'Total seconds',
    workDaysResult: 'Business days (excluding Sat, Sun, holidays)',
    initialDateLabel: 'Start date',
    addOp: 'Add',
    subOp: 'Subtract',
    units: {
      second: 'seconds',
      minute: 'minutes',
      hour: 'hours',
      day: 'days',
      week: 'weeks',
      month: 'months',
      year: 'years',
    },
    errFillValidBaseAmount: 'Please enter a valid start date and amount.',
    addNote: 'Units from days upwards use calendar arithmetic (Jan 31 + 1 month = Feb 28/29). Hours, minutes, and seconds use exact duration.',
    useCurrentTime: 'Use current time',
    errFillValidDate: 'Please enter a valid date.',
    thZone: 'Zone',
    thTime: 'Time',
    thUtcOffset: 'UTC offset',
    cronPresetsLabel: 'Preset',
    cronSelectPreset: 'Select cron preset',
    cronSelectPlaceholder: 'Select…',
    cronCountLabel: 'Count',
    cronCalcFromNow: 'Calculate from now',
    cronExprAria: 'Cron expression',
    cronNoRunsWarn: 'No schedule found in the next 9 years (e.g. February 31).',
    cronThTimeIn: (tz: string) => `Time in ${tz}`,
    cronThRelative: 'Relative',
    cronHelpSummary: 'Supported formats',
    cronHelpRule1: 'minute hour day month day-of-week (5 fields), or 6 fields with leading seconds.',
    cronHelpRule2: '* any, a,b lists, a-b ranges, */n and a-b/n steps, month names JAN-DEC, weekday names SUN-SAT (0 and 7 = Sunday), aliases @daily, @hourly, @weekly, @monthly, @yearly.',
    cronHelpRule3: 'If both day-of-month and day-of-week are set, the schedule triggers when either matches (classic cron behavior).',
    cronHelpRule4: 'Skipped hours due to DST are omitted; repeated hours run once. Quartz style (L, W, #, ? wildcards) is not yet supported.',
  },
};

export function useTimeLang(): { lang: Lang; t: TimeDict } {
  const { lang } = useApp();
  const hydrated = useHydrated();
  const l: Lang = hydrated ? lang : 'en';
  return { lang: l, t: dict[l] };
}

export const useTimeI18n = useTimeLang;
