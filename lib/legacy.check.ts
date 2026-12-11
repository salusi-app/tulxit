// Uji migrasi data lokal lama. Jalankan: npm run check:legacy
import { eq, finish } from '../tools/formatter/check-util';
import { migrateLegacyStorage, LEGACY_KEYS } from './legacy';
const mem = (init: Record<string, string> = {}) => { const m = new Map(Object.entries(init)); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
{ const s = mem({ 'palugada:settings': '{"state":{"theme":"dark"}}', 'palugada:markdown:doc': '# halo', 'palugada:holidays': '[]' });
  eq('semua kunci lama dipindah', [migrateLegacyStorage(s), s.m.get('tulxit:settings'), s.m.get('tulxit:markdown:doc'), s.m.get('tulxit:holidays'), [...s.m.keys()].some((k) => k.startsWith('palugada:'))], [3, '{"state":{"theme":"dark"}}', '# halo', '[]', false]); }
{ const s = mem({ 'palugada:settings': 'LAMA', 'tulxit:settings': 'BARU' }); migrateLegacyStorage(s); eq('kunci baru menang, kunci lama dibuang', [s.m.get('tulxit:settings'), s.m.has('palugada:settings')], ['BARU', false]); }
{ const s = mem({ 'tulxit:settings': 'X' }); eq('tanpa data lama: tidak ada yang berubah', [migrateLegacyStorage(s), s.m.size], [0, 1]); }
{ const s = mem({ 'palugada:settings': 'A' }); migrateLegacyStorage(s); eq('idempoten (dijalankan dua kali)', [migrateLegacyStorage(s), s.m.get('tulxit:settings')], [0, 'A']); }
eq('tanpa localStorage (server) tidak melempar', migrateLegacyStorage(undefined), 0);
eq('penyimpanan yang melempar error tidak merusak aplikasi', migrateLegacyStorage({ getItem: () => { throw new Error('diblokir'); }, setItem: () => {}, removeItem: () => {} }), 0);
eq('daftar kunci lengkap (3)', LEGACY_KEYS.length, 3);
finish();
