// Ekspor, impor, dan hapus semua data Tulxit (F0-12). Data = semua kunci localStorage berawalan `tulxit:` + semua store IndexedDB.
// Logika memakai antarmuka KV/Rows supaya bisa diuji tanpa browser; adapter nyata ada di bagian bawah.
// Tidak ada data yang dikirim ke server. Kunci/password/plaintext Crypto memang tidak pernah disimpan, jadi tidak ikut diekspor.
import { STORES, idbAll, idbClear, idbPutMany, type StoreName } from './idb';

export const BACKUP_FORMAT = 1;
export const PREFIX = 'tulxit:';
export const LEGACY_PREFIX = 'palugada:';
export const KEY_RE = /^tulxit:[A-Za-z0-9:_.-]{1,100}$/;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_VALUE_CHARS = 5_000_000;
export const MAX_KEYS = 200;
export const MAX_ROWS = 100_000;
export const SETTINGS_KEY = 'tulxit:settings';

export interface KV { keys(): string[]; get(k: string): string | null; set(k: string, v: string): void; remove(k: string): void }
export interface Rows { all(s: StoreName): Promise<unknown[]>; putMany(s: StoreName, rows: unknown[]): Promise<void>; clear(s: StoreName): Promise<void> }
export interface Backup { app: 'tulxit'; format: number; exportedAt: string; local: Record<string, string>; idb: Record<StoreName, unknown[]> }
export type Validated = { ok: true; backup: Backup; warnings: string[] } | { ok: false; error: string };
export type Mode = 'merge' | 'replace';

const emptyIdb = (): Record<StoreName, unknown[]> => ({ history: [], documents: [], projects: [], holidays: [] });
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const msg = (e: unknown) => (e instanceof DOMException && e.name === 'QuotaExceededError' ? 'penyimpanan browser penuh' : e instanceof Error ? e.message : String(e));

/** Ambil semua data Tulxit. Kunci yang tidak sesuai KEY_RE diabaikan. */
export async function collect(kv: KV, rows: Rows, now = new Date()): Promise<Backup> {
  const local: Record<string, string> = {};
  for (const k of kv.keys().sort()) { if (!KEY_RE.test(k)) continue; const v = kv.get(k); if (v !== null) local[k] = v; }
  const idb = emptyIdb();
  for (const s of STORES) idb[s] = await rows.all(s);
  return { app: 'tulxit', format: BACKUP_FORMAT, exportedAt: now.toISOString(), local, idb };
}

export const backupFileName = (d = new Date()) => `tulxit-backup-${d.toISOString().slice(0, 10)}.json`;

/** Rapikan nilai pengaturan dari berkas yang tidak tepercaya. null = buang. */
export function sanitizeSettings(raw: string): string | null {
  let o: unknown; try { o = JSON.parse(raw); } catch { return null; }
  if (!isObj(o) || !isObj(o.state)) return null;
  const st = { ...o.state } as Record<string, unknown>;
  if (st.theme !== 'system' && st.theme !== 'light' && st.theme !== 'dark') st.theme = 'system';
  if (st.lang !== 'id' && st.lang !== 'en') st.lang = 'en';
  for (const k of ['favorites', 'recent'] as const) st[k] = Array.isArray(st[k]) ? (st[k] as unknown[]).filter((x): x is string => typeof x === 'string' && x.length <= 40).slice(0, 200) : [];
  return JSON.stringify({ state: st, version: typeof o.version === 'number' ? o.version : 2 });
}

/** Periksa isi berkas cadangan. Bagian yang tidak valid dibuang dengan peringatan; struktur yang salah ditolak. */
export function validateBackup(input: unknown): Validated {
  if (!isObj(input)) return { ok: false, error: 'Berkas bukan cadangan Tulxit (bukan objek JSON).' };
  if (input.app !== 'tulxit') return { ok: false, error: 'Berkas bukan cadangan Tulxit.' };
  if (typeof input.format !== 'number' || !Number.isInteger(input.format) || input.format < 1) return { ok: false, error: 'Versi format cadangan tidak dikenal.' };
  if (input.format > BACKUP_FORMAT) return { ok: false, error: `Cadangan dibuat oleh versi Tulxit yang lebih baru (format ${input.format}). Perbarui aplikasi dulu.` };
  const warnings: string[] = [];
  const local: Record<string, string> = {};
  if (input.local !== undefined) {
    if (!isObj(input.local)) return { ok: false, error: 'Bagian "local" rusak.' };
    const entries = Object.entries(input.local);
    if (entries.length > MAX_KEYS) return { ok: false, error: `Terlalu banyak kunci (${entries.length}; maksimal ${MAX_KEYS}).` };
    for (const [k, v] of entries) {
      if (!KEY_RE.test(k)) { warnings.push(`Kunci diabaikan (tidak valid): ${k.slice(0, 40)}`); continue; }
      if (typeof v !== 'string') { warnings.push(`Nilai diabaikan (bukan teks): ${k}`); continue; }
      if (v.length > MAX_VALUE_CHARS) { warnings.push(`Nilai diabaikan (terlalu besar): ${k}`); continue; }
      if (k === SETTINGS_KEY) { const s = sanitizeSettings(v); if (s === null) { warnings.push('Pengaturan diabaikan (rusak).'); continue; } local[k] = s; continue; }
      local[k] = v;
    }
  }
  const idb = emptyIdb();
  if (input.idb !== undefined) {
    if (!isObj(input.idb)) return { ok: false, error: 'Bagian "idb" rusak.' };
    for (const [name, list] of Object.entries(input.idb)) {
      if (!(STORES as readonly string[]).includes(name)) { warnings.push(`Store tidak dikenal diabaikan: ${name.slice(0, 40)}`); continue; }
      if (!Array.isArray(list)) return { ok: false, error: `Store "${name}" rusak (bukan daftar).` };
      if (list.length > MAX_ROWS) return { ok: false, error: `Store "${name}" terlalu besar (${list.length} baris; maksimal ${MAX_ROWS}).` };
      let bad = 0;
      for (const r of list) { if (isObj(r) && (typeof r.id === 'string' || typeof r.id === 'number')) idb[name as StoreName].push(r); else bad++; }
      if (bad) warnings.push(`${bad} baris di "${name}" diabaikan (tanpa id yang valid).`);
    }
  }
  return { ok: true, backup: { app: 'tulxit', format: input.format, exportedAt: typeof input.exportedAt === 'string' ? input.exportedAt.slice(0, 40) : '', local, idb }, warnings };
}

export const countOf = (b: Backup) => ({ keys: Object.keys(b.local).length, rows: STORES.reduce((n, s) => n + b.idb[s].length, 0) });

// Snapshot untuk rollback: SEMUA kunci berawalan `tulxit:` (juga yang tak sesuai KEY_RE) agar pemulihan persis.
async function rawSnapshot(kv: KV, rows: Rows) {
  const local: Record<string, string> = {};
  for (const k of kv.keys()) if (k.startsWith(PREFIX)) { const v = kv.get(k); if (v !== null) local[k] = v; }
  const idb = emptyIdb();
  for (const s of STORES) idb[s] = await rows.all(s);
  return { local, idb };
}
async function restoreSnapshot(snap: { local: Record<string, string>; idb: Record<StoreName, unknown[]> }, kv: KV, rows: Rows) {
  for (const k of kv.keys()) if (k.startsWith(PREFIX)) kv.remove(k);
  for (const [k, v] of Object.entries(snap.local)) kv.set(k, v);
  for (const s of STORES) { await rows.clear(s); await rows.putMany(s, snap.idb[s]); }
}

/** Terapkan cadangan. Gagal di tengah jalan -> keadaan sebelumnya dipulihkan (upaya terbaik). */
export async function applyBackup(b: Backup, mode: Mode, kv: KV, rows: Rows): Promise<{ keys: number; rows: number }> {
  const snap = await rawSnapshot(kv, rows);
  try {
    if (mode === 'replace') { for (const k of kv.keys()) if (k.startsWith(PREFIX)) kv.remove(k); for (const s of STORES) await rows.clear(s); }
    for (const [k, v] of Object.entries(b.local)) kv.set(k, v);
    for (const s of STORES) await rows.putMany(s, b.idb[s]);
  } catch (e) {
    let restored = true;
    try { await restoreSnapshot(snap, kv, rows); } catch { restored = false; }
    throw new Error(`Impor gagal: ${msg(e)}. ${restored ? 'Data sebelumnya dipulihkan.' : 'Pemulihan data sebelumnya juga gagal; data mungkin tidak lengkap. Impor ulang dari cadangan Anda.'}`);
  }
  return countOf(b);
}

/** Hapus semua data Tulxit (termasuk sisa kunci `palugada:` dari versi lama). Kunci lain di domain yang sama tidak disentuh. */
export async function wipeAll(kv: KV, rows: Rows): Promise<{ keys: number; rows: number }> {
  let keys = 0, n = 0;
  for (const k of kv.keys()) if (k.startsWith(PREFIX) || k.startsWith(LEGACY_PREFIX)) { kv.remove(k); keys++; }
  for (const s of STORES) { n += (await rows.all(s)).length; await rows.clear(s); }
  return { keys, rows: n };
}

export async function summarize(kv: KV, rows: Rows) {
  const local = kv.keys().filter((k) => k.startsWith(PREFIX) || k.startsWith(LEGACY_PREFIX)).sort().map((k) => ({ key: k, chars: (kv.get(k) ?? '').length }));
  const counts = {} as Record<StoreName, number>;
  for (const s of STORES) counts[s] = (await rows.all(s)).length;
  return { local, counts };
}

// ---- Adapter nyata (browser)
export const localKV: KV = {
  keys: () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).filter((k) => k !== null && (k.startsWith(PREFIX) || k.startsWith(LEGACY_PREFIX))),
  get: (k) => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v), remove: (k) => localStorage.removeItem(k),
};
export const idbRows: Rows = { all: (s) => idbAll<unknown>(s), putMany: idbPutMany, clear: idbClear };
