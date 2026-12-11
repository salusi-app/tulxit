import { parseCron, describeCron, nextRuns } from './cronSchedule';
import { isoWithOffset, zonedToEpoch, toWall, addDuration, diffWall, parseWall } from './utils';

let fail = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fail++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `\n  got ${JSON.stringify(a)}\n  exp ${JSON.stringify(b)}`); };
const throws = (n: string, f: () => unknown, re: RegExp) => { try { f(); fail++; console.log('FAIL', n, '(tidak error)'); } catch (e) { const ok = re.test(String(e)); if (!ok) fail++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : String(e)); } };

const d = (e: string) => describeCron(parseCron(e));
eq('desc setiap menit', d('* * * * *'), 'Setiap menit');
eq('desc */5', d('*/5 * * * *'), 'Setiap 5 menit');
eq('desc tiap jam', d('0 * * * *'), 'Setiap jam pada menit ke-0');
eq('desc harian', d('30 9 * * *'), 'Pukul 09:30, setiap hari');
eq('desc hari kerja', d('0 9 * * 1-5'), 'Pukul 09:00, pada hari Senin sampai Jumat');
eq('desc tanggal 1', d('0 0 1 * *'), 'Pukul 00:00, pada tanggal 1');
eq('desc tahun baru', d('0 0 1 1 *'), 'Pukul 00:00, pada tanggal 1, pada bulan Januari');
eq('desc daftar jam', d('15 10,14 * * *'), 'Pukul 10:15 dan 14:15, setiap hari');
eq('desc jam kerja', d('*/15 9-17 * * 1-5'), 'Setiap 15 menit antara pukul 09:00 dan 17:59, pada hari Senin sampai Jumat');
eq('desc tiap 2 jam', d('0 */2 * * *'), 'Setiap 2 jam pada menit ke-0');
eq('desc minggu', d('0 0 * * 0'), 'Pukul 00:00, pada hari Minggu');
eq('desc akhir pekan', d('0 10 * * 6,0'), 'Pukul 10:00, pada hari Sabtu dan Minggu');
eq('desc alias daily', d('@daily'), 'Pukul 00:00, setiap hari');
eq('desc nama', d('0 9 * JAN-MAR MON'), 'Pukul 09:00, pada hari Senin, dari bulan Januari sampai Maret');
eq('desc OR', d('0 0 1 * 1'), 'Pukul 00:00, pada tanggal 1 atau pada hari Senin');
eq('desc menit pola langkah', d('0,30 * * * *'), 'Setiap 30 menit');
eq('desc menit daftar', d('0,20,45 * * * *'), 'Setiap jam pada menit ke-0, 20 dan 45');
eq('desc 6 field', d('*/10 * * * * *'), 'Setiap 10 detik, setiap menit');
eq('dow 7 = minggu', parseCron('0 0 * * 7').dow.set, [0]);
eq('rentang+langkah', parseCron('10-20/5 * * * *').minute.set, [10, 15, 20]);
eq('mulai/langkah', parseCron('5/20 * * * *').minute.set, [5, 25, 45]);

throws('field kurang', () => parseCron('* * * *'), /5 field/);
throws('menit 60', () => parseCron('60 * * * *'), /menit: 60 di luar rentang 0-59/);
throws('jam 24', () => parseCron('0 24 * * *'), /jam/);
throws('bulan 13', () => parseCron('0 0 1 13 *'), /bulan/);
throws('rentang terbalik', () => parseCron('0 9-5 * * *'), /terbalik/);
throws('langkah nol', () => parseCron('*/0 * * * *'), /langkah/);
throws('huruf', () => parseCron('a * * * *'), /tidak valid/);
throws('quartz L', () => parseCron('0 0 L * *'), /belum didukung/);
throws('reboot', () => parseCron('@reboot'), /@reboot/);
throws('kosong', () => parseCron('  '), /kosong/);
throws('elemen kosong', () => parseCron('1,,2 * * * *'), /kosong/);

// ---- jadwal berikutnya ----
const JKT = 'Asia/Jakarta';
const from = zonedToEpoch({ y: 2026, mo: 11, d: 20, h: 10, mi: 0, s: 0 }, JKT); // Jumat
const runs = (e: string, n: number, tz = JKT, f = from) => nextRuns(parseCron(e), f, tz, n).map((x) => isoWithOffset(x, tz).replace('.000', ''));
eq('tiap 15 menit', runs('*/15 * * * *', 3), ['2026-11-20T10:15:00+07:00', '2026-11-20T10:30:00+07:00', '2026-11-20T10:45:00+07:00']);
eq('strictly setelah', runs('0 10 * * *', 1), ['2026-11-21T10:00:00+07:00']);
eq('hari kerja lewat akhir pekan', runs('0 9 * * 1-5', 2), ['2026-11-23T09:00:00+07:00', '2026-11-24T09:00:00+07:00']);
eq('29 Februari', runs('0 0 29 2 *', 2), ['2028-02-29T00:00:00+07:00', '2032-02-29T00:00:00+07:00']);
eq('OR tanggal/hari', runs('0 0 1 * 1', 3), ['2026-11-23T00:00:00+07:00', '2026-11-30T00:00:00+07:00', '2026-12-01T00:00:00+07:00']);
eq('daftar jam+menit', runs('15 8,17 * * *', 3), ['2026-11-20T17:15:00+07:00', '2026-11-21T08:15:00+07:00', '2026-11-21T17:15:00+07:00']);
eq('6 field detik', runs('*/20 0 11 * * *', 3, JKT, zonedToEpoch({ y: 2026, mo: 11, d: 20, h: 10, mi: 59, s: 50 }, JKT)).slice(0, 1), ['2026-11-20T11:00:00+07:00']);
eq('mustahil', runs('0 0 31 2 *', 3), []);
eq('zona beda', runs('0 9 * * *', 1, 'America/New_York'), ['2026-11-20T09:00:00-05:00']);
eq('nama bulan/hari', runs('0 12 * DEC FRI', 2), ['2026-12-04T12:00:00+07:00', '2026-12-11T12:00:00+07:00']);

// ---- DST (F1-13) ----
const NY = 'America/New_York';
const fromNY = (y: number, mo: number, d: number, h: number) => zonedToEpoch({ y, mo, d, h, mi: 0, s: 0 }, NY);
eq('DST maju: 02:30 dilewati', runs('30 2 * * *', 3, NY, fromNY(2027, 3, 12, 0)), ['2027-03-12T02:30:00-05:00', '2027-03-13T02:30:00-05:00', '2027-03-15T02:30:00-04:00']);
eq('DST mundur: 01:30 sekali', runs('30 1 * * *', 3, NY, fromNY(2026, 10, 31, 12)), ['2026-11-01T01:30:00-04:00', '2026-11-02T01:30:00-05:00', '2026-11-03T01:30:00-05:00']);
eq('offset hari DST', [isoWithOffset(fromNY(2027, 3, 13, 12), NY), isoWithOffset(fromNY(2027, 3, 14, 12), NY)], ['2027-03-13T12:00:00.000-05:00', '2027-03-14T12:00:00.000-04:00']);
eq('hari kalender melintasi DST tetap jam sama', toWall(addDuration({ y: 2027, mo: 3, d: 13, h: 12, mi: 0, s: 0 }, 1, 'day', NY), NY), '2027-03-14T12:00:00');
eq('jam nyata melintasi DST (+24 jam)', toWall(addDuration({ y: 2027, mo: 3, d: 13, h: 12, mi: 0, s: 0 }, 24, 'hour', NY), NY), '2027-03-14T13:00:00');
eq('jam nyata melintasi DST mundur (+24 jam)', toWall(addDuration({ y: 2026, mo: 10, d: 31, h: 12, mi: 0, s: 0 }, 24, 'hour', NY), NY), '2026-11-01T11:00:00');
eq('selisih kalender tak terpengaruh DST', (() => { const x = diffWall(parseWall('2027-03-13T12:00')!, parseWall('2027-03-14T12:00')!); return [x.days, x.hours, x.totalDays]; })(), [1, 0, 1]);
eq('jam tidak ada digeser', toWall(zonedToEpoch({ y: 2027, mo: 3, d: 14, h: 2, mi: 30, s: 0 }, NY), NY), '2027-03-14T03:30:00');
eq('Sydney DST (selatan)', isoWithOffset(zonedToEpoch({ y: 2026, mo: 12, d: 1, h: 12, mi: 0, s: 0 }, 'Australia/Sydney'), 'Australia/Sydney'), '2026-12-01T12:00:00.000+11:00');
eq('London musim panas', isoWithOffset(zonedToEpoch({ y: 2026, mo: 7, d: 1, h: 12, mi: 0, s: 0 }, 'Europe/London'), 'Europe/London'), '2026-07-01T12:00:00.000+01:00');
eq('Jakarta tanpa DST', [isoWithOffset(zonedToEpoch({ y: 2026, mo: 1, d: 1, h: 0, mi: 0, s: 0 }, JKT), JKT), isoWithOffset(zonedToEpoch({ y: 2026, mo: 7, d: 1, h: 0, mi: 0, s: 0 }, JKT), JKT)].map((s) => s.slice(-6)), ['+07:00', '+07:00']);
eq('Kathmandu +05:45', isoWithOffset(zonedToEpoch({ y: 2026, mo: 1, d: 1, h: 0, mi: 0, s: 0 }, 'Asia/Kathmandu'), 'Asia/Kathmandu').slice(-6), '+05:45');

console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus');
if (fail) process.exit(1);
