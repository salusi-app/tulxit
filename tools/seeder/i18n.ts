import type { Lang } from '@/lib/context';
import type { ColType } from './lib/seeder';

const id = {
  table: 'Nama tabel', rows: 'Jumlah baris', seed: 'Seed (hasil bisa diulang)', newSeed: 'Seed acak baru', format: 'Format keluaran', dialect: 'Dialek SQL',
  formats: { sql: 'SQL INSERT', json: 'JSON', csv: 'CSV', laravel: 'Seeder Laravel (PHP)' },
  presets: 'Mulai dari contoh', preset: { users: 'Pengguna', products: 'Produk', orders: 'Pesanan' },
  columns: 'Kolom', add: 'Tambah kolom', remove: 'Hapus kolom', up: 'Naikkan', down: 'Turunkan', clear: 'Kosongkan semua',
  colName: 'Nama kolom', colType: 'Tipe data', nullPct: '% NULL', nullTitle: 'Persentase baris yang diisi NULL',
  groups: { key: 'Kunci', person: 'Orang', place: 'Lokasi', text: 'Teks', number: 'Angka', time: 'Waktu', other: 'Lainnya' },
  types: {
    autoinc: 'ID berurutan (auto-increment)', uuid: 'UUID v4', fullname: 'Nama lengkap', firstname: 'Nama depan', lastname: 'Nama belakang', email: 'Email (sesuai nama)', username: 'Username (sesuai nama)', phone: 'Nomor telepon', company: 'Perusahaan', job: 'Jabatan',
    address: 'Alamat jalan', city: 'Kota', province: 'Provinsi', postal: 'Kode pos (sesuai kota)',
    sentence: 'Kalimat', paragraph: 'Paragraf', pick: 'Pilih dari daftar', pattern: 'Pola teks (kode/SKU)', constant: 'Nilai tetap',
    int: 'Bilangan bulat', decimal: 'Desimal', price: 'Harga (Rupiah)', bool: 'Boolean',
    date: 'Tanggal', datetime: 'Tanggal & jam', timestamp: 'Unix timestamp (detik)',
    url: 'URL', ip: 'Alamat IP privat', color: 'Warna hex', null: 'Selalu NULL',
  } as Record<ColType, string>,
  opt: { start: 'Mulai dari', min: 'Min', max: 'Maks', decimals: 'Desimal', truePct: '% true', from: 'Dari', to: 'Sampai', list: 'Daftar (pisahkan koma)', pattern: 'Pola', value: 'Nilai', patternHelp: '{n:5} nomor baris, {d:4} angka acak, {a:3} huruf besar, {x:6} huruf kecil/angka' },
  out: 'Hasil', preview: 'Pratinjau 5 baris pertama', summary: (rows: number, cols: number) => `${rows.toLocaleString('id-ID')} baris × ${cols} kolom`, errors: 'Perbaiki dulu:',
  empty: 'Belum ada kolom. Tambahkan kolom atau pilih contoh di atas.',
  note: 'Semua data dibuat di browser dari kamus lokal; skema tersimpan di perangkat ini. Email memakai domain example.com/.org dan IP memakai rentang privat. Sengaja tidak ada tipe NIK, NPWP, atau nomor rekening. Seed yang sama menghasilkan data yang sama.',
};
export type SeederDict = typeof id;
const en: SeederDict = {
  table: 'Table name', rows: 'Row count', seed: 'Seed (repeatable output)', newSeed: 'New random seed', format: 'Output format', dialect: 'SQL dialect',
  formats: { sql: 'SQL INSERT', json: 'JSON', csv: 'CSV', laravel: 'Laravel seeder (PHP)' },
  presets: 'Start from an example', preset: { users: 'Users', products: 'Products', orders: 'Orders' },
  columns: 'Columns', add: 'Add column', remove: 'Remove column', up: 'Move up', down: 'Move down', clear: 'Clear all',
  colName: 'Column name', colType: 'Data type', nullPct: '% NULL', nullTitle: 'Percentage of rows filled with NULL',
  groups: { key: 'Keys', person: 'People', place: 'Location', text: 'Text', number: 'Numbers', time: 'Time', other: 'Other' },
  types: {
    autoinc: 'Sequential ID (auto-increment)', uuid: 'UUID v4', fullname: 'Full name', firstname: 'First name', lastname: 'Last name', email: 'Email (matches name)', username: 'Username (matches name)', phone: 'Phone number', company: 'Company', job: 'Job title',
    address: 'Street address', city: 'City', province: 'Province', postal: 'Postal code (matches city)',
    sentence: 'Sentence', paragraph: 'Paragraph', pick: 'Pick from a list', pattern: 'Text pattern (code/SKU)', constant: 'Fixed value',
    int: 'Integer', decimal: 'Decimal', price: 'Price (Rupiah)', bool: 'Boolean',
    date: 'Date', datetime: 'Date & time', timestamp: 'Unix timestamp (seconds)',
    url: 'URL', ip: 'Private IP address', color: 'Hex color', null: 'Always NULL',
  } as Record<ColType, string>,
  opt: { start: 'Start at', min: 'Min', max: 'Max', decimals: 'Decimals', truePct: '% true', from: 'From', to: 'To', list: 'List (comma-separated)', pattern: 'Pattern', value: 'Value', patternHelp: '{n:5} row number, {d:4} random digits, {a:3} uppercase letters, {x:6} lowercase/digits' },
  out: 'Output', preview: 'Preview of the first 5 rows', summary: (rows: number, cols: number) => `${rows.toLocaleString('en-US')} rows × ${cols} columns`, errors: 'Fix these first:',
  empty: 'No columns yet. Add a column or pick an example above.',
  note: 'All data is built in your browser from a local dictionary; the schema is saved on this device. Emails use example.com/.org and IPs use private ranges. There is deliberately no NIK, tax-ID, or bank-account type. The same seed produces the same data.',
};
export const seederDict: Record<Lang, SeederDict> = { id, en };
