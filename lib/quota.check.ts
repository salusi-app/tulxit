// Uji pemeriksaan kuota (lib/quota.ts) dengan estimator tiruan. Jalankan: npm run check:quota
import { eq, finish } from '../tools/formatter/check-util';
import { FULL_RATIO, WARN_RATIO, approxBytes, assertRoom, browserEstimate, formatBytes, getQuota, isPersisted, levelOf, requestPersist } from './quota';

const est = (usage: number, quota = 1000) => async () => ({ usage, quota });
const msg = (p: Promise<unknown>) => p.then(() => '', (e) => String(e.message));

(async () => {
  eq('ambang', [WARN_RATIO, FULL_RATIO], [0.8, 0.95]);
  eq('levelOf: ok/warn/full di sekitar ambang', [799, 800, 949, 950, 1000, 5000].map((u) => levelOf({ usage: u, quota: 1000 })), ['ok', 'warn', 'warn', 'full', 'full', 'full']);
  eq('getQuota', await getQuota(est(500)), { usage: 500, quota: 1000, ratio: 0.5, level: 'ok' });
  eq('getQuota: tidak didukung -> null', await getQuota(async () => null), null);

  eq('assertRoom: cukup ruang -> lolos', await msg(assertRoom(100, est(100))), '');
  eq('assertRoom: tepat di ambang (95%) masih lolos', await msg(assertRoom(50, est(900))), '');
  const e1 = await msg(assertRoom(51, est(900)));
  eq('assertRoom: melewati ambang -> pesan jelas', [/hampir penuh/.test(e1), /90% terpakai/.test(e1), /51 B/.test(e1), /Pengaturan/.test(e1)], [true, true, true, true]);
  eq('assertRoom: sudah penuh walau menulis 0 byte', /hampir penuh/.test(await msg(assertRoom(0, est(960)))), true);
  eq('assertRoom: API tidak ada -> dilewati', await msg(assertRoom(1e12, async () => null)), '');
  eq('assertRoom: persen dibatasi 100', /100% terpakai/.test(await msg(assertRoom(1, est(5000)))), true);
  eq('assertRoom: tulisan besar di disk lega ditolak', /GB|MB/.test(await msg(assertRoom(9e9, est(1e9, 1e10)))), true);

  eq('approxBytes', [approxBytes({ a: 1 }), approxBytes('abc'), approxBytes(undefined), approxBytes(null)], [7, 5, 0, 4]);
  const circ: Record<string, unknown> = {}; circ.self = circ;
  eq('approxBytes: melingkar/BigInt dianggap sangat besar', [approxBytes(circ), approxBytes(10n)], [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]);
  eq('formatBytes', [0, 1023, 1024, 1536, 1048576, 5 * 1073741824].map(formatBytes), ['0 B', '1023 B', '1.0 KB', '1.5 KB', '1.0 MB', '5.0 GB']);
  eq('browserEstimate di Node (tanpa navigator.storage) -> null', await browserEstimate(), null);
  eq('persist API di Node -> null', [await requestPersist(), await isPersisted()], [null, null]);
  finish();
})();
