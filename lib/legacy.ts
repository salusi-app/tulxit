// Migrasi data lokal dari nama produk lama ("Palugada") ke Tulxit, supaya pengaturan, draf, dan data libur tidak hilang.
// Aman dijalankan berulang: bila kunci baru sudah ada, nilainya menang dan kunci lama dibuang.
export const LEGACY_KEYS: [string, string][] = [
  ['palugada:settings', 'tulxit:settings'],
  ['palugada:markdown:doc', 'tulxit:markdown:doc'],
  ['palugada:holidays', 'tulxit:holidays'],
];

export function migrateLegacyStorage(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | undefined = typeof localStorage === 'undefined' ? undefined : localStorage): number {
  if (!storage) return 0;
  let moved = 0;
  try {
    for (const [oldKey, newKey] of LEGACY_KEYS) {
      const v = storage.getItem(oldKey);
      if (v === null) continue;
      if (storage.getItem(newKey) === null) { storage.setItem(newKey, v); moved++; }
      storage.removeItem(oldKey);
    }
  } catch { /* penyimpanan penuh/diblokir: lewati; aplikasi tetap jalan dengan nilai bawaan */ }
  return moved;
}
