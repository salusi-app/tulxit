import type { Lang } from '@/lib/context';
import type { Psm, Stage } from './lib/engine';
import type { ScaleMode } from './lib/pixels';

export interface OcrDict {
  dropLabel: string;
  dropHint: string;
  runBtn: string;
  cancelBtn: string;
  clearAria: string;
  language: string;
  layout: string;
  layoutOptions: Record<Psm, string>;
  scale: string;
  scaleOptions: Record<ScaleMode, string>;
  contrast: string;
  binarize: string;
  invert: string;
  joinLines: string;
  cleanSpaces: string;
  imageLabel: string;
  textLabel: string;
  textPlaceholder: string;
  rotateLeftAria: string;
  rotateRightAria: string;
  showProcessed: string;
  copyBtn: string;
  downloadBtn: string;
  copied: string;
  copyFailed: string;
  downloaded: string;
  stats: (chars: number, words: number, lines: number) => string;
  confidence: (n: number) => string;
  lowConfidence: string;
  noText: string;
  stages: Record<Stage, string>;
  sourceLocal: string;
  sourceCdn: string;
  cancelled: string;
  notImage: string;
  tooLarge: (mb: number) => string;
  decodeFailed: string;
  engineFailed: (detail: string) => string;
  imageInfo: (name: string, w: number, h: number) => string;
  noteEngine: string;
  noteTips: string;
}

export const ocrDict: Record<Lang, OcrDict> = {
  id: {
    dropLabel: 'Pilih, seret, atau tempel gambar',
    dropHint: 'PNG, JPEG, WebP, BMP, GIF · Ctrl+V untuk menempel',
    runBtn: 'Ekstrak teks',
    cancelBtn: 'Batalkan',
    clearAria: 'Hapus gambar dan hasil',
    language: 'Bahasa teks',
    layout: 'Tata letak',
    layoutOptions: { auto: 'Otomatis', block: 'Satu blok teks', line: 'Satu baris', sparse: 'Teks tersebar' },
    scale: 'Skala',
    scaleOptions: { auto: 'Otomatis', '1': '1x (asli)', '2': '2x', '3': '3x' },
    contrast: 'Kontras otomatis',
    binarize: 'Hitam-putih',
    invert: 'Balik warna',
    joinLines: 'Gabungkan baris',
    cleanSpaces: 'Rapikan spasi',
    imageLabel: 'Gambar',
    textLabel: 'Teks hasil',
    textPlaceholder: 'Hasil ekstraksi teks muncul di sini.',
    rotateLeftAria: 'Putar 90° ke kiri',
    rotateRightAria: 'Putar 90° ke kanan',
    showProcessed: 'Lihat hasil olahan',
    copyBtn: 'Salin',
    downloadBtn: 'Unduh .txt',
    copied: 'Teks disalin ke papan klip.',
    copyFailed: 'Gagal menyalin; pilih teks lalu salin secara manual.',
    downloaded: 'Berkas teks diunduh.',
    stats: (c, w, l) => `${c} karakter · ${w} kata · ${l} baris`,
    confidence: (n) => `Keyakinan mesin ${n}%`,
    lowConfidence: 'Keyakinan rendah. Coba skala 2x atau 3x, aktifkan kontras otomatis, putar gambar bila miring, atau gunakan foto yang lebih tajam.',
    noText: 'Tidak ada teks yang terdeteksi. Periksa bahasa dan arah gambar, atau coba tata letak lain.',
    stages: { core: 'Memuat mesin OCR…', init: 'Menyiapkan mesin…', lang: 'Memuat data bahasa…', recognize: 'Membaca teks…', other: 'Memproses…' },
    sourceLocal: 'Mesin dan data bahasa dimuat dari situs ini.',
    sourceCdn: 'Mesin dan data bahasa diunduh dari CDN (hanya berkas model; gambar tidak dikirim).',
    cancelled: 'Proses dibatalkan.',
    notImage: 'Berkas bukan gambar yang didukung (gunakan PNG, JPEG, WebP, BMP, atau GIF).',
    tooLarge: (mb) => `Berkas melebihi batas ${mb} MB.`,
    decodeFailed: 'Gambar tidak dapat dibaca; berkas mungkin rusak.',
    engineFailed: (d) => `Mesin OCR gagal dijalankan. Periksa koneksi internet untuk pemuatan pertama. Rincian: ${d}`,
    imageInfo: (n, w, h) => `${n} · ${w}×${h}`,
    noteEngine: 'Gambar diproses di perangkat Anda dan tidak diunggah. Mesin OCR (Tesseract.js) dan data bahasa dimuat sekali lalu disimpan di peramban untuk pemakaian berikutnya. Bila folder /ocr tersedia (npm run ocr:assets), seluruhnya dimuat dari situs ini; bila tidak, berkas mesin diunduh dari CDN.',
    noteTips: 'Untuk hasil terbaik: gunakan gambar tajam dengan teks horizontal, pilih bahasa yang sesuai, dan putar gambar bila miring. Pencahayaan tidak merata dan teks berukuran sangat kecil tetap sulit dibaca. Hasil OCR dapat mengandung kesalahan, jadi periksa kembali sebelum dipakai.',
  },
  en: {
    dropLabel: 'Choose, drop, or paste an image',
    dropHint: 'PNG, JPEG, WebP, BMP, GIF · Ctrl+V to paste',
    runBtn: 'Extract text',
    cancelBtn: 'Cancel',
    clearAria: 'Remove image and result',
    language: 'Text language',
    layout: 'Layout',
    layoutOptions: { auto: 'Automatic', block: 'Single text block', line: 'Single line', sparse: 'Sparse text' },
    scale: 'Scale',
    scaleOptions: { auto: 'Automatic', '1': '1x (original)', '2': '2x', '3': '3x' },
    contrast: 'Auto contrast',
    binarize: 'Black and white',
    invert: 'Invert colors',
    joinLines: 'Join lines',
    cleanSpaces: 'Clean up spaces',
    imageLabel: 'Image',
    textLabel: 'Extracted text',
    textPlaceholder: 'The extracted text appears here.',
    rotateLeftAria: 'Rotate 90° left',
    rotateRightAria: 'Rotate 90° right',
    showProcessed: 'Show processed image',
    copyBtn: 'Copy',
    downloadBtn: 'Download .txt',
    copied: 'Text copied to the clipboard.',
    copyFailed: 'Copy failed; select the text and copy it manually.',
    downloaded: 'Text file downloaded.',
    stats: (c, w, l) => `${c} characters · ${w} words · ${l} lines`,
    confidence: (n) => `Engine confidence ${n}%`,
    lowConfidence: 'Low confidence. Try 2x or 3x scale, enable auto contrast, rotate the image if it is tilted, or use a sharper photo.',
    noText: 'No text was detected. Check the language and the image orientation, or try another layout.',
    stages: { core: 'Loading the OCR engine…', init: 'Preparing the engine…', lang: 'Loading language data…', recognize: 'Reading text…', other: 'Processing…' },
    sourceLocal: 'The engine and language data were loaded from this site.',
    sourceCdn: 'The engine and language data were downloaded from a CDN (model files only; the image is never sent).',
    cancelled: 'The operation was cancelled.',
    notImage: 'The file is not a supported image (use PNG, JPEG, WebP, BMP, or GIF).',
    tooLarge: (mb) => `The file exceeds the ${mb} MB limit.`,
    decodeFailed: 'The image could not be read; the file may be corrupted.',
    engineFailed: (d) => `The OCR engine failed to run. Check your internet connection for the first load. Details: ${d}`,
    imageInfo: (n, w, h) => `${n} · ${w}×${h}`,
    noteEngine: 'The image is processed on your device and is not uploaded. The OCR engine (Tesseract.js) and language data are loaded once and then kept in the browser for later use. When the /ocr folder is available (npm run ocr:assets), everything is loaded from this site; otherwise the engine files are downloaded from a CDN.',
    noteTips: 'For best results: use a sharp image with horizontal text, choose the matching language, and rotate the image if it is tilted. Uneven lighting and very small text remain hard to read. OCR output can contain errors, so review it before use.',
  },
};
