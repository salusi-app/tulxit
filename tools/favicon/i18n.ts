import type { Lang } from '@/lib/context';

const id = {
  source: 'Sumber ikon', image: 'Gambar', text: 'Huruf / emoji', choose: 'Pilih atau seret gambar', chooseHint: 'PNG, JPG, WebP, atau SVG. Disarankan persegi, minimal 512×512.', replace: 'Ganti gambar', loadError: 'Gambar tidak dapat dibaca.',
  textLabel: 'Teks (1–2 karakter atau emoji)', textColor: 'Warna teks',
  style: 'Gaya', shape: 'Bentuk', shapes: { square: 'Persegi', rounded: 'Membulat', circle: 'Lingkaran' }, padding: 'Ruang tepi', bg: 'Warna latar', transparent: 'Latar transparan', bgNote: 'Ikon Apple dan maskable selalu diberi latar penuh (OS yang memotong bentuknya); bila transparan dipakai putih.',
  manifest: 'Manifest PWA', name: 'Nama aplikasi', shortName: 'Nama pendek', description: 'Deskripsi (opsional)', themeColor: 'Warna tema', bgColor: 'Warna latar splash', display: 'Mode tampilan', startUrl: 'start_url', basePath: 'Awalan path (mis. /app)',
  preview: 'Pratinjau', tab: 'Tab browser', files: 'Berkas dalam ZIP', download: 'Unduh ZIP', downloadIco: 'Unduh favicon.ico', working: 'Membuat…', done: (n: number) => `${n} berkas siap`, snippet: 'Tempel di <head>', manifestCode: 'site.webmanifest',
  kinds: { any: 'umum', apple: 'iOS (latar penuh)', maskable: 'maskable (zona aman)' } as Record<string, string>, inIco: 'ada di favicon.ico',
  emptyPrompt: 'Pilih gambar atau ketik huruf untuk mulai.',
  note: 'Semua dibuat di browser; gambar tidak diunggah ke mana pun. ICO berisi PNG 16, 32, dan 48 px.',
};
export type FaviconDict = typeof id;
const en: FaviconDict = {
  source: 'Icon source', image: 'Image', text: 'Letter / emoji', choose: 'Choose or drop an image', chooseHint: 'PNG, JPG, WebP, or SVG. Square and at least 512×512 is best.', replace: 'Replace image', loadError: 'The image could not be read.',
  textLabel: 'Text (1–2 characters or an emoji)', textColor: 'Text color',
  style: 'Style', shape: 'Shape', shapes: { square: 'Square', rounded: 'Rounded', circle: 'Circle' }, padding: 'Padding', bg: 'Background color', transparent: 'Transparent background', bgNote: 'Apple and maskable icons always get a full background (the OS clips the shape); white is used when transparent.',
  manifest: 'PWA manifest', name: 'App name', shortName: 'Short name', description: 'Description (optional)', themeColor: 'Theme color', bgColor: 'Splash background color', display: 'Display mode', startUrl: 'start_url', basePath: 'Path prefix (e.g. /app)',
  preview: 'Preview', tab: 'Browser tab', files: 'Files in the ZIP', download: 'Download ZIP', downloadIco: 'Download favicon.ico', working: 'Building…', done: (n: number) => `${n} files ready`, snippet: 'Paste in <head>', manifestCode: 'site.webmanifest',
  kinds: { any: 'general', apple: 'iOS (full bleed)', maskable: 'maskable (safe zone)' } as Record<string, string>, inIco: 'in favicon.ico',
  emptyPrompt: 'Choose an image or type a letter to begin.',
  note: 'Everything is built in your browser; the image is never uploaded. The ICO contains 16, 32 and 48 px PNGs.',
};
export const faviconDict: Record<Lang, FaviconDict> = { id, en };
