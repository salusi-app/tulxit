// Pemeriksaan kuota penyimpanan browser. Dipakai SEBELUM menulis data besar supaya pesan error jelas dan tidak setengah tertulis.
// navigator.storage.estimate() mencakup seluruh origin (bukan hanya Tulxit) dan angkanya perkiraan; bila API tidak ada, pemeriksaan dilewati.
export type Level = 'ok' | 'warn' | 'full';
export const WARN_RATIO = 0.8;
export const FULL_RATIO = 0.95;
export interface Est { usage: number; quota: number }
export type Estimator = () => Promise<Est | null>;
export interface QuotaInfo extends Est { ratio: number; level: Level }

export const browserEstimate: Estimator = async () => {
  try {
    const e = await navigator.storage?.estimate?.();
    return e && typeof e.usage === 'number' && typeof e.quota === 'number' && e.quota > 0 ? { usage: e.usage, quota: e.quota } : null;
  } catch { return null; }
};

export const levelOf = (e: Est): Level => { const r = e.usage / e.quota; return r >= FULL_RATIO ? 'full' : r >= WARN_RATIO ? 'warn' : 'ok'; };
export async function getQuota(est: Estimator = browserEstimate): Promise<QuotaInfo | null> {
  const e = await est(); return e ? { ...e, ratio: e.usage / e.quota, level: levelOf(e) } : null;
}

const fmt = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(1)} GB`);
export { fmt as formatBytes };

/** Perkiraan ukuran (karakter JSON). Nilai yang tak bisa diserialisasi dianggap sangat besar. */
export const approxBytes = (v: unknown): number => { try { return JSON.stringify(v)?.length ?? 0; } catch { return Number.MAX_SAFE_INTEGER; } };

/** Lempar error berbahasa jelas bila menulis `bytes` akan melewati ambang penuh. Tanpa API estimasi: diam (lolos). */
export async function assertRoom(bytes: number, est: Estimator = browserEstimate): Promise<void> {
  const e = await est(); if (!e) return;
  if (e.usage + bytes > e.quota * FULL_RATIO) {
    const pct = Math.min(100, Math.round((e.usage / e.quota) * 100));
    throw new Error(`Penyimpanan browser hampir penuh (${pct}% terpakai; perlu ± ${fmt(bytes)}). Ekspor data di Pengaturan, lalu hapus proyek, catatan, atau riwayat lama.`);
  }
}

/** true/false = hasil permintaan; null = browser tidak mendukung. Browser dapat menolak tanpa dialog (mis. situs jarang dikunjungi). */
export async function requestPersist(): Promise<boolean | null> { try { return (await navigator.storage?.persist?.()) ?? null; } catch { return null; } }
export async function isPersisted(): Promise<boolean | null> { try { return (await navigator.storage?.persisted?.()) ?? null; } catch { return null; } }
