// Uji logika pengingat traktir kopi (lib/nudge.ts). Jalankan: npm run check:nudge
import { eq, finish } from '../tools/formatter/check-util';
import { NUDGE_AFTER_MS, NUDGE_TICK_MS, advance, isDue, parseNudge } from './nudge';

eq('ambang 15 menit', NUDGE_AFTER_MS, 900_000);
eq('parse: kosong/rusak -> awal', [parseNudge(null), parseNudge('bukan json'), parseNudge('"x"'), parseNudge('{"ms":"a"}')], Array(4).fill({ ms: 0, shown: false }));
eq('parse: nilai tersimpan', parseNudge('{"ms":1234,"shown":true}'), { ms: 1234, shown: true });
eq('parse: negatif/NaN/berlebih dibatasi', [parseNudge('{"ms":-5}').ms, parseNudge('{"ms":99999999999}').ms], [0, NUDGE_AFTER_MS]);
eq('parse: shown harus tepat true', parseNudge('{"ms":1,"shown":"true"}').shown, false);

eq('advance menambah waktu', advance({ ms: 0, shown: false }, 5000), { ms: 5000, shown: false });
eq('advance membatasi lonjakan (tidur/tab latar)', advance({ ms: 0, shown: false }, 60 * 60 * 1000).ms, NUDGE_TICK_MS * 2);
eq('advance mengabaikan dt negatif/NaN', [advance({ ms: 10, shown: false }, -100).ms, advance({ ms: 10, shown: false }, NaN).ms], [10, 10]);
eq('advance tidak melewati ambang', advance({ ms: NUDGE_AFTER_MS - 1, shown: false }, 5000).ms, NUDGE_AFTER_MS);

let s = parseNudge(null), ticks = 0;
while (!isDue(s) && ticks < 10_000) { s = advance(s, NUDGE_TICK_MS); ticks++; }
eq('15 menit = 180 tick 5 detik', [ticks, isDue(s)], [180, true]);
eq('sudah tampil -> tidak jatuh tempo lagi', isDue({ ms: NUDGE_AFTER_MS, shown: true }), false);
eq('belum cukup waktu -> belum jatuh tempo', isDue({ ms: NUDGE_AFTER_MS - 1, shown: false }), false);
finish();
