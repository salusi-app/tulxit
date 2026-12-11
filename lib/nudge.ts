// Pengingat "Traktir Kopi": menghitung waktu pemakaian aktif (tab terlihat), disimpan lintas muat ulang di localStorage.
// Modal tampil sekali setelah NUDGE_AFTER_MS, lalu tidak diulang. Tidak ada data yang dikirim ke server.
export const NUDGE_KEY = 'tulxit:coffee';
export const NUDGE_AFTER_MS = 15 * 60 * 1000;
export const NUDGE_TICK_MS = 5_000;

export interface NudgeState { ms: number; shown: boolean }

/** Baca keadaan tersimpan; isi yang rusak atau tak masuk akal dianggap awal (0 ms, belum tampil). */
export function parseNudge(raw: string | null): NudgeState {
  try {
    const v = JSON.parse(raw ?? 'null') as { ms?: unknown; shown?: unknown } | null;
    const ms = typeof v?.ms === 'number' && Number.isFinite(v.ms) ? Math.min(Math.max(0, v.ms), NUDGE_AFTER_MS) : 0;
    return { ms, shown: v?.shown === true };
  } catch { return { ms: 0, shown: false }; }
}

/** Tambah waktu aktif. `dt` dibatasi dua kali interval supaya tidur perangkat atau tab latar belakang tidak dihitung sekaligus. */
export function advance(s: NudgeState, dt: number): NudgeState {
  const add = Number.isFinite(dt) ? Math.min(Math.max(0, dt), NUDGE_TICK_MS * 2) : 0;
  return { ms: Math.min(NUDGE_AFTER_MS, s.ms + add), shown: s.shown };
}

export const isDue = (s: NudgeState) => !s.shown && s.ms >= NUDGE_AFTER_MS;

export function loadNudge(): NudgeState {
  try { return parseNudge(localStorage.getItem(NUDGE_KEY)); } catch { return { ms: 0, shown: false }; }
}
export function saveNudge(s: NudgeState) {
  try { localStorage.setItem(NUDGE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}
