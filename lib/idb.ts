// Wrapper IndexedDB (F0-13). Database `tulxit` dengan store sesuai PRD dan migrasi bertingkat (MIGRATIONS).
// Semua fungsi mengembalikan Promise dan menerjemahkan error kuota menjadi pesan yang jelas.

export const DB_NAME = 'tulxit';
export const DB_VERSION = 2;
export const STORES = ['history', 'documents', 'projects', 'holidays'] as const;
export type StoreName = (typeof STORES)[number];

let dbp: Promise<IDBDatabase> | null = null;

/** Migrasi bertingkat. Tiap langkah dijalankan di dalam transaksi versionchange bila versi lama < `to`, dan harus idempoten.
 *  Instalasi baru (versi 0) menjalankan semua langkah. Menaikkan DB_VERSION = tambah satu entri di sini. */
export const MIGRATIONS: { to: number; run: (tx: IDBTransaction) => void }[] = [
  { to: 2, run: (tx) => { // indeks untuk riwayat per tool dan dokumen per tool
    const h = tx.objectStore('history'); for (const k of ['tool', 'ts']) if (!h.indexNames.contains(k)) h.createIndex(k, k);
    const d = tx.objectStore('documents'); if (!d.indexNames.contains('tool')) d.createIndex('tool', 'tool');
  } },
];

// Database lama (sebelum rebranding ke Tulxit). Datanya disalin sekali ke database baru, lalu yang lama dihapus.
export const LEGACY_DB_NAME = 'palugada';
type Dump = Partial<Record<StoreName, unknown[]>>;

async function readLegacy(): Promise<Dump | null> {
  if (typeof indexedDB === 'undefined' || typeof indexedDB.databases !== 'function') return null; // browser tanpa databases(): lewati
  let list: IDBDatabaseInfo[];
  try { list = await indexedDB.databases(); } catch { return null; }
  if (!list.some((d) => d.name === LEGACY_DB_NAME) || list.some((d) => d.name === DB_NAME)) return null;
  return new Promise<Dump | null>((resolve) => {
    const r = indexedDB.open(LEGACY_DB_NAME);
    r.onerror = r.onblocked = () => resolve(null);
    r.onsuccess = () => {
      const old = r.result, names = STORES.filter((n) => old.objectStoreNames.contains(n)), out: Dump = {};
      if (!names.length) { old.close(); return resolve(out); }
      const t = old.transaction(names, 'readonly');
      for (const n of names) { const q = t.objectStore(n).getAll(); q.onsuccess = () => { out[n] = q.result; }; }
      t.oncomplete = () => { old.close(); resolve(out); };
      t.onerror = t.onabort = () => { old.close(); resolve(null); };
    };
  });
}

function openNew(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (ev) => {
      const db = req.result, tx = req.transaction!;
      for (const s of STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      for (const m of MIGRATIONS) if (ev.oldVersion < m.to) m.run(tx);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error?.name === 'VersionError'
      ? new Error('Data lokal dibuat oleh versi Tulxit yang lebih baru daripada aplikasi ini. Muat ulang halaman untuk memperbarui, atau ekspor datanya lebih dulu.')
      : new Error(`Gagal membuka penyimpanan lokal: ${req.error?.message ?? 'tidak diketahui'}`));
    req.onblocked = () => reject(new Error('Penyimpanan lokal terkunci oleh tab lain. Tutup tab Tulxit lainnya lalu coba lagi.'));
  });
}

async function copyInto(db: IDBDatabase, dump: Dump): Promise<void> {
  const names = (Object.keys(dump) as StoreName[]).filter((n) => dump[n]?.length);
  if (!names.length) return;
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(names, 'readwrite');
    for (const n of names) for (const row of dump[n]!) t.objectStore(n).put(row);
    t.oncomplete = () => resolve();
    t.onerror = t.onabort = () => reject(t.error ?? new Error('Penyalinan data lama gagal.'));
  });
}

export function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB tidak tersedia di browser ini (mode privat?).'));
  dbp ??= (async () => {
    const legacy = await readLegacy();
    const db = await openNew();
    if (legacy) {
      try { await copyInto(db, legacy); indexedDB.deleteDatabase(LEGACY_DB_NAME); }
      catch {
        // Gagal menyalin (mis. kuota penuh): batalkan database baru agar percobaan berikutnya mengulang; data lama tetap utuh.
        db.close(); indexedDB.deleteDatabase(DB_NAME);
        throw new Error('Data lama gagal dipindahkan ke penyimpanan baru. Data lama tetap aman; muat ulang halaman untuk mencoba lagi.');
      }
    }
    return db;
  })().catch((e) => { dbp = null; throw e; });
  return dbp;
}

export const friendly = (e: unknown) => (e instanceof DOMException && e.name === 'QuotaExceededError' ? new Error('Penyimpanan browser penuh. Ekspor data di Pengaturan, lalu hapus proyek, catatan, atau riwayat lama.') : e instanceof Error ? e : new Error(String(e)));

async function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => resolve(r.result);
    t.onerror = () => reject(friendly(t.error));
    t.onabort = () => reject(friendly(t.error));
  });
}

export const idbPut = <T extends { id: string | number }>(store: StoreName, v: T) => tx(store, 'readwrite', (s) => s.put(v)).then(() => v);
export const idbGet = <T>(store: StoreName, id: string | number) => tx<T | undefined>(store, 'readonly', (s) => s.get(id));
export const idbAll = <T>(store: StoreName) => tx<T[]>(store, 'readonly', (s) => s.getAll());
export const idbDelete = (store: StoreName, id: string | number) => tx(store, 'readwrite', (s) => s.delete(id)).then(() => undefined);
export const idbClear = (store: StoreName) => tx(store, 'readwrite', (s) => s.clear()).then(() => undefined);
/** Tulis banyak baris dalam SATU transaksi (semua berhasil atau tidak sama sekali). */
export async function idbPutMany(store: StoreName, rows: unknown[]): Promise<void> {
  if (!rows.length) return;
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const t = db.transaction(store, 'readwrite'); const s = t.objectStore(store);
    for (const r of rows) s.put(r);
    t.oncomplete = () => resolve();
    t.onerror = t.onabort = () => reject(friendly(t.error));
  });
}
