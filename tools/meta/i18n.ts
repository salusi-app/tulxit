import type { Lang } from '@/lib/context';
import type { MetaWarning } from './lib/meta';

const id = {
  tabs: { meta: 'Meta & Open Graph', robots: 'robots.txt', sitemap: 'sitemap.xml' },
  meta: {
    basic: 'Dasar', social: 'Open Graph & Twitter', title: 'Judul halaman', description: 'Deskripsi', canonical: 'URL kanonik', keywords: 'Kata kunci (opsional)', author: 'Penulis', themeColor: 'Warna tema (theme-color)', lang: 'Bahasa (lang)',
    index: 'Boleh diindeks (index)', follow: 'Ikuti tautan (follow)', viewport: 'Sertakan viewport', favicons: 'Sertakan tautan favicon & manifest',
    ogType: 'Tipe', siteName: 'Nama situs', ogTitle: 'Judul sosial (kosong = judul halaman)', ogDescription: 'Deskripsi sosial (kosong = deskripsi)', ogUrl: 'URL (kosong = kanonik)', ogImage: 'URL gambar (1200×630 disarankan)', ogImageAlt: 'Teks alternatif gambar', ogLocale: 'Locale',
    twitterCard: 'Kartu Twitter / X', cardNone: 'Tidak dipakai', cardSummary: 'summary', cardLarge: 'summary_large_image', twitterSite: 'Akun situs (@nama)', twitterCreator: 'Akun penulis (@nama)',
    code: 'Kode <head>', previews: 'Pratinjau', google: 'Hasil pencarian', share: 'Kartu bagikan (Facebook, WhatsApp, LinkedIn)', twitter: 'Kartu Twitter / X', titlePlaceholder: 'Judul halaman Anda', descPlaceholder: 'Ringkasan halaman yang tampil di hasil pencarian.',
    checks: 'Pemeriksaan', allGood: 'Tidak ada masalah yang terdeteksi.', chars: (n: number, max: number) => `${n}/${max}`, noImagePrev: 'Gambar belum diisi',
    warn: (w: MetaWarning) => ({
      titleEmpty: 'Judul masih kosong.', titleLong: `Judul ${w.detail} karakter; di atas ±60 sering terpotong di hasil pencarian.`, titleShort: `Judul hanya ${w.detail} karakter; 30–60 biasanya lebih informatif.`,
      descEmpty: 'Deskripsi masih kosong.', descLong: `Deskripsi ${w.detail} karakter; di atas ±160 akan terpotong.`, descShort: `Deskripsi hanya ${w.detail} karakter; 70–160 biasanya paling baik.`,
      noCanonical: 'URL kanonik belum diisi; tanpa itu halaman duplikat bisa bersaing di mesin pencari.', imageRelative: 'URL gambar harus absolut (diawali https://) agar bisa dibaca platform sosial.', noImage: 'Belum ada gambar Open Graph; tautan akan dibagikan tanpa gambar.',
      urlRelative: 'URL kanonik harus absolut (diawali https://).', noindex: 'Halaman ditandai noindex: tidak akan muncul di mesin pencari.', twitterHandle: `Akun "${w.detail}" tidak sah; format @nama (maks 15 karakter).`,
    })[w.code],
  },
  robots: {
    presets: 'Preset', preset: { allow: 'Izinkan semua', block: 'Blokir semua', standard: 'Standar (blok /admin, /api)', noai: 'Blokir crawler AI' }, rules: 'Aturan', agent: 'User-agent', allow: 'Allow (satu per baris)', disallow: 'Disallow (satu per baris)', crawlDelay: 'Crawl-delay (detik)',
    addRule: 'Tambah aturan', removeRule: 'Hapus aturan', sitemaps: 'URL sitemap (satu per baris)', host: 'Host (opsional)', output: 'robots.txt', note: 'robots.txt hanya permintaan sopan untuk crawler yang patuh, bukan pengamanan; jangan menyembunyikan halaman rahasia di sini.',
  },
  sitemap: {
    base: 'URL dasar situs', urls: 'Daftar URL atau path (satu per baris)', urlsPlaceholder: '/\n/blog\n/blog/artikel-pertama\nhttps://contoh.id/kontak', lastmod: 'Terakhir diubah (lastmod)', changefreq: 'Frekuensi (changefreq)', priority: 'Prioritas (0.0–1.0)', none: '(tidak ditulis)',
    output: 'sitemap.xml', summary: (n: number, dup: number, skipped: number) => `${n} URL${dup ? `, ${dup} duplikat dilewati` : ''}${skipped ? `, ${skipped} baris dilewati (isi URL dasar untuk path relatif atau perbaiki format)` : ''}`, note: 'Maksimal 50.000 URL atau 50 MB per berkas. Daftarkan di robots.txt dan Google Search Console.',
  },
  note: 'Pratinjau hanya perkiraan; tiap platform punya aturan pemotongan sendiri.',
};
export type MetaDict = typeof id;
const en: MetaDict = {
  tabs: { meta: 'Meta & Open Graph', robots: 'robots.txt', sitemap: 'sitemap.xml' },
  meta: {
    basic: 'Basics', social: 'Open Graph & Twitter', title: 'Page title', description: 'Description', canonical: 'Canonical URL', keywords: 'Keywords (optional)', author: 'Author', themeColor: 'Theme color (theme-color)', lang: 'Language (lang)',
    index: 'Allow indexing (index)', follow: 'Follow links (follow)', viewport: 'Include viewport', favicons: 'Include favicon & manifest links',
    ogType: 'Type', siteName: 'Site name', ogTitle: 'Social title (empty = page title)', ogDescription: 'Social description (empty = description)', ogUrl: 'URL (empty = canonical)', ogImage: 'Image URL (1200×630 recommended)', ogImageAlt: 'Image alt text', ogLocale: 'Locale',
    twitterCard: 'Twitter / X card', cardNone: 'Not used', cardSummary: 'summary', cardLarge: 'summary_large_image', twitterSite: 'Site handle (@name)', twitterCreator: 'Author handle (@name)',
    code: '<head> code', previews: 'Previews', google: 'Search result', share: 'Share card (Facebook, WhatsApp, LinkedIn)', twitter: 'Twitter / X card', titlePlaceholder: 'Your page title', descPlaceholder: 'A summary of the page shown in search results.',
    checks: 'Checks', allGood: 'No issues detected.', chars: (n: number, max: number) => `${n}/${max}`, noImagePrev: 'No image yet',
    warn: (w: MetaWarning) => ({
      titleEmpty: 'The title is empty.', titleLong: `Title is ${w.detail} characters; above ~60 it is often truncated in search results.`, titleShort: `Title is only ${w.detail} characters; 30–60 is usually more informative.`,
      descEmpty: 'The description is empty.', descLong: `Description is ${w.detail} characters; above ~160 it gets truncated.`, descShort: `Description is only ${w.detail} characters; 70–160 usually works best.`,
      noCanonical: 'No canonical URL; without it duplicate pages can compete in search engines.', imageRelative: 'The image URL must be absolute (start with https://) for social platforms to read it.', noImage: 'No Open Graph image; links will be shared without a picture.',
      urlRelative: 'The canonical URL must be absolute (start with https://).', noindex: 'The page is marked noindex: it will not appear in search engines.', twitterHandle: `Handle "${w.detail}" is invalid; use @name (max 15 characters).`,
    })[w.code],
  },
  robots: {
    presets: 'Presets', preset: { allow: 'Allow all', block: 'Block all', standard: 'Standard (block /admin, /api)', noai: 'Block AI crawlers' }, rules: 'Rules', agent: 'User-agent', allow: 'Allow (one per line)', disallow: 'Disallow (one per line)', crawlDelay: 'Crawl-delay (seconds)',
    addRule: 'Add rule', removeRule: 'Remove rule', sitemaps: 'Sitemap URLs (one per line)', host: 'Host (optional)', output: 'robots.txt', note: 'robots.txt is only a polite request to well-behaved crawlers, not security; never hide secret pages here.',
  },
  sitemap: {
    base: 'Site base URL', urls: 'URL or path list (one per line)', urlsPlaceholder: '/\n/blog\n/blog/first-post\nhttps://example.com/contact', lastmod: 'Last modified (lastmod)', changefreq: 'Frequency (changefreq)', priority: 'Priority (0.0–1.0)', none: '(omitted)',
    output: 'sitemap.xml', summary: (n: number, dup: number, skipped: number) => `${n} URL${n === 1 ? '' : 's'}${dup ? `, ${dup} duplicate(s) skipped` : ''}${skipped ? `, ${skipped} line(s) skipped (set a base URL for relative paths or fix the format)` : ''}`, note: 'Max 50,000 URLs or 50 MB per file. Reference it in robots.txt and Google Search Console.',
  },
  note: 'Previews are approximations; each platform truncates differently.',
};
export const metaDict: Record<Lang, MetaDict> = { id, en };
