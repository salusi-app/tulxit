// Data palsu berlokal Indonesia dengan seed (hasil bisa diulang). Tanpa dependensi.
// Sengaja TIDAK membuat NIK/NPWP/nomor rekening. Email memakai domain cadangan RFC 2606 (example.com/.org).
import { WORDS } from './wordlist';

export function mulberry32(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const seedFrom = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0)!; h = Math.imul(h, 16777619); } return h >>> 0; };

export const FIRST_M = ['Budi', 'Agus', 'Andi', 'Bambang', 'Dedi', 'Eko', 'Fajar', 'Hendra', 'Irfan', 'Joko', 'Kurniawan', 'Lukman', 'Mulyadi', 'Nur', 'Putra', 'Rudi', 'Surya', 'Teguh', 'Wahyu', 'Yusuf', 'Rizky', 'Dimas', 'Bayu', 'Galih'];
export const FIRST_F = ['Siti', 'Ani', 'Dewi', 'Endang', 'Fitri', 'Gita', 'Hesti', 'Indah', 'Lestari', 'Maya', 'Novi', 'Putri', 'Ratna', 'Sari', 'Tri', 'Wulan', 'Yuni', 'Rina', 'Ayu', 'Nadia', 'Citra', 'Dian', 'Intan', 'Rahma'];
export const LAST = ['Santoso', 'Wijaya', 'Pratama', 'Saputra', 'Hidayat', 'Nugroho', 'Setiawan', 'Kusuma', 'Lestari', 'Wibowo', 'Purnomo', 'Susanto', 'Rahman', 'Siregar', 'Nasution', 'Hasibuan', 'Simanjuntak', 'Lubis', 'Harahap', 'Gunawan', 'Utomo', 'Firmansyah', 'Maulana', 'Permana', 'Kurniawan', 'Ramadhan', 'Handoko', 'Wardana'];
export const CITIES: [string, string, string][] = [['Jakarta Selatan', 'DKI Jakarta', '12'], ['Bandung', 'Jawa Barat', '40'], ['Surabaya', 'Jawa Timur', '60'], ['Semarang', 'Jawa Tengah', '50'], ['Yogyakarta', 'DI Yogyakarta', '55'], ['Medan', 'Sumatera Utara', '20'], ['Makassar', 'Sulawesi Selatan', '90'], ['Denpasar', 'Bali', '80'], ['Palembang', 'Sumatera Selatan', '30'], ['Balikpapan', 'Kalimantan Timur', '76'], ['Malang', 'Jawa Timur', '65'], ['Bogor', 'Jawa Barat', '16'], ['Depok', 'Jawa Barat', '16'], ['Tangerang', 'Banten', '15'], ['Pontianak', 'Kalimantan Barat', '78'], ['Manado', 'Sulawesi Utara', '95']];
export const STREETS = ['Merdeka', 'Sudirman', 'Thamrin', 'Diponegoro', 'Gatot Subroto', 'Ahmad Yani', 'Pahlawan', 'Kartini', 'Melati', 'Mawar', 'Cendana', 'Kenanga', 'Veteran', 'Pemuda', 'Imam Bonjol', 'Hayam Wuruk'];
export const COMPANY_A = ['Maju', 'Sinar', 'Karya', 'Mitra', 'Cipta', 'Bumi', 'Nusa', 'Graha', 'Tirta', 'Surya', 'Global', 'Sejahtera'];
export const COMPANY_B = ['Teknologi', 'Abadi', 'Mandiri', 'Perkasa', 'Utama', 'Solusi', 'Digital', 'Logistik', 'Konsultan', 'Lestari', 'Pangan', 'Konstruksi'];
export const JOBS = ['Software Engineer', 'Akuntan', 'Guru', 'Dokter', 'Desainer Grafis', 'Analis Data', 'Manajer Proyek', 'Apoteker', 'Arsitek', 'Teknisi Jaringan', 'Perawat', 'Staf Administrasi', 'Marketing Executive', 'Petani', 'Pengacara'];
export const PHONE_PREFIX = ['0812', '0813', '0821', '0822', '0851', '0852', '0857', '0858', '0877', '0878', '0895', '0896', '0897', '0898'];

export const FAKE_FIELDS = ['id', 'nama', 'email', 'username', 'telepon', 'alamat', 'kota', 'provinsi', 'kode_pos', 'tanggal_lahir', 'perusahaan', 'jabatan', 'saldo', 'aktif', 'kalimat'] as const;
export type FakeField = (typeof FAKE_FIELDS)[number];
export type Row = Record<string, string | number | boolean>;

export function fakeRows(count: number, fields: readonly FakeField[], seed: string | number): Row[] {
  if (count < 1 || count > 1000) throw new Error('Jumlah baris harus 1–1.000.');
  if (!fields.length) throw new Error('Pilih minimal satu kolom.');
  const r = mulberry32(typeof seed === 'number' ? seed : seedFrom(seed));
  const ri = (n: number) => Math.floor(r() * n), pk = <T,>(a: readonly T[]): T => a[ri(a.length)];
  const rows: Row[] = [];
  for (let i = 0; i < count; i++) {
    const female = r() < 0.5, first = pk(female ? FIRST_F : FIRST_M), last = pk(LAST), city = pk(CITIES);
    const nama = `${first} ${last}`, slug = `${first}.${last}`.toLowerCase();
    const bytes = Array.from({ length: 16 }, () => ri(256)); bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const h = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
    const all: Record<FakeField, string | number | boolean> = {
      id: `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`,
      nama, email: `${slug}${ri(100)}@${pk(['example.com', 'example.org'])}`, username: `${slug.replace('.', '_')}${ri(1000)}`,
      telepon: `${pk(PHONE_PREFIX)}${String(ri(100000000)).padStart(8, '0')}`,
      alamat: `Jl. ${pk(STREETS)} No. ${1 + ri(200)}, RT ${String(1 + ri(12)).padStart(2, '0')}/RW ${String(1 + ri(10)).padStart(2, '0')}`,
      kota: city[0], provinsi: city[1], kode_pos: `${city[2]}${String(ri(1000)).padStart(3, '0')}`,
      tanggal_lahir: `${1960 + ri(46)}-${String(1 + ri(12)).padStart(2, '0')}-${String(1 + ri(28)).padStart(2, '0')}`,
      perusahaan: `PT ${pk(COMPANY_A)} ${pk(COMPANY_B)}`, jabatan: pk(JOBS), saldo: ri(100_000_000), aktif: r() < 0.8,
      kalimat: ((s) => s[0].toUpperCase() + s.slice(1) + '.')(Array.from({ length: 5 + ri(6) }, () => pk(WORDS)).join(' ')),
    };
    const row: Row = {}; for (const f of fields) row[f] = all[f]; rows.push(row);
  }
  return rows;
}

// ---------- Format keluaran ----------
const csvCell = (v: unknown) => { const s = String(v); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (rows: Row[]) => [Object.keys(rows[0]).join(','), ...rows.map((r) => Object.values(r).map(csvCell).join(','))].join('\r\n') + '\r\n';
export const toJson = (rows: Row[]) => JSON.stringify(rows, null, 2);
export const toNdjson = (rows: Row[]) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';
export function toSql(rows: Row[], table: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]{0,62}$/.test(table)) throw new Error('Nama tabel hanya boleh huruf, angka, underscore (diawali huruf/underscore).');
  const cols = Object.keys(rows[0]);
  const lit = (v: unknown) => (typeof v === 'number' ? String(v) : typeof v === 'boolean' ? (v ? '1' : '0') : `'${String(v).replace(/'/g, "''")}'`);
  return rows.map((r) => `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${Object.values(r).map(lit).join(', ')});`).join('\n') + '\n';
}
