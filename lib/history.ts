// Riwayat input per tool di IndexedDB (store `history`). Dibatasi MAX_HISTORY_PER_TOOL entri per tool; yang terlama dibuang otomatis
// DALAM TRANSAKSI YANG SAMA dengan penulisan, jadi tidak pernah ada keadaan setengah jadi. Belum dipanggil oleh tool mana pun:
// tool yang memakainya wajib mematuhi aturan PRD (mis. Crypto tidak boleh menyimpan kunci/password/plaintext tanpa opt-in eksplisit).
import { friendly, idbClear, idbDelete, openDb } from './idb';
import { assertRoom } from './quota';

export const MAX_HISTORY_PER_TOOL = 50;
export const MAX_ENTRY_BYTES = 200_000;
export const TOOL_RE = /^[a-z][a-z0-9-]{0,30}$/;
export interface HistoryEntry<T = unknown> { id: string; tool: string; ts: number; data: T }

const newId = () => globalThis.crypto?.randomUUID?.() ?? `h${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

/** Id entri yang harus dibuang: semua di luar `max` terbaru (ts menurun; seri dipecah dengan id agar deterministik). */
export function overflowIds(entries: { id: string; ts: number }[], max = MAX_HISTORY_PER_TOOL): string[] {
  return [...entries].sort((a, b) => b.ts - a.ts || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0)).slice(max).map((e) => e.id);
}

export async function addHistory<T>(tool: string, data: T, now = Date.now()): Promise<HistoryEntry<T>> {
  if (!TOOL_RE.test(tool)) throw new Error(`Nama tool tidak valid untuk riwayat: ${tool.slice(0, 40)}`);
  let size: number;
  try { size = JSON.stringify(data)?.length ?? 0; } catch { throw new Error('Isi riwayat tidak bisa diserialisasi (mis. objek melingkar).'); }
  if (data === undefined || size === 0) throw new Error('Isi riwayat kosong.');
  if (size > MAX_ENTRY_BYTES) throw new Error(`Isi terlalu besar untuk riwayat (maksimal ${MAX_ENTRY_BYTES / 1000} KB).`);
  const entry: HistoryEntry<T> = { id: newId(), tool, ts: now, data };
  const db = await openDb();
  await assertRoom(size); // di luar transaksi: menunggu promise non-IDB akan menutup transaksi lebih dulu
  return new Promise<HistoryEntry<T>>((resolve, reject) => {
    const t = db.transaction('history', 'readwrite'), s = t.objectStore('history');
    s.put(entry);
    const q = s.index('tool').getAll(IDBKeyRange.only(tool));
    q.onsuccess = () => { for (const id of overflowIds(q.result as HistoryEntry[])) s.delete(id); };
    t.oncomplete = () => resolve(entry);
    t.onerror = t.onabort = () => reject(friendly(t.error));
  });
}

/** Terbaru lebih dulu. */
export async function listHistory<T = unknown>(tool: string): Promise<HistoryEntry<T>[]> {
  const db = await openDb();
  const rows = await new Promise<HistoryEntry<T>[]>((resolve, reject) => {
    const t = db.transaction('history', 'readonly'); const q = t.objectStore('history').index('tool').getAll(IDBKeyRange.only(tool));
    t.oncomplete = () => resolve(q.result as HistoryEntry<T>[]); t.onerror = t.onabort = () => reject(friendly(t.error));
  });
  return rows.sort((a, b) => b.ts - a.ts);
}

export const removeHistory = (id: string) => idbDelete('history', id);

/** Hapus riwayat satu tool, atau semuanya bila `tool` tidak diberikan. Mengembalikan jumlah yang dihapus. */
export async function clearHistory(tool?: string): Promise<number> {
  if (!tool) { const n = (await openDb().then((db) => new Promise<number>((res, rej) => { const q = db.transaction('history').objectStore('history').count(); q.onsuccess = () => res(q.result); q.onerror = () => rej(friendly(q.error)); }))); await idbClear('history'); return n; }
  const db = await openDb();
  return new Promise<number>((resolve, reject) => {
    const t = db.transaction('history', 'readwrite'), s = t.objectStore('history'); let n = 0;
    const q = s.index('tool').openKeyCursor(IDBKeyRange.only(tool));
    q.onsuccess = () => { const c = q.result; if (c) { s.delete(c.primaryKey); n++; c.continue(); } };
    t.oncomplete = () => resolve(n); t.onerror = t.onabort = () => reject(friendly(t.error));
  });
}
