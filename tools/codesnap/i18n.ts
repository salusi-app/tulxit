import type { Lang } from '@/lib/context';

export interface CodesnapDict {
  codeLabel: string;
  previewLabel: string;
  previewImgAria: string;
  codeInfo: (lines: number, lang: string, detected: boolean) => string;
  previewFallback: string;
  appearanceHeading: string;
  language: string;
  autoDetect: string;
  theme: string;
  windowChrome: string;
  chromeOptions: {
    mac: string;
    windows: string;
    none: string;
  };
  filename: string;
  filenamePlaceholder: string;
  background: string;
  bgKinds: {
    gradient: string;
    solid: string;
    transparent: string;
  };
  bgColor: string;
  gradientAria: (name: string) => string;
  padding: string;
  radius: string;
  fontSize: string;
  tabSize: string;
  highlightLines: string;
  highlightPlaceholder: string;
  startLine: string;
  lineNumbers: string;
  shadow: string;
  scaleAria: string;
  copyImage: string;
  share: string;
  presetsHeading: string;
  presetNamePlaceholder: string;
  savePreset: string;
  presetSaved: (name: string) => string;
  presetApplied: (name: string) => string;
  deletePresetAria: (name: string) => string;
  nameRequired: string;
  downloadPngToast: (scale: number) => string;
  copyNotSupported: string;
  copiedToast: string;
  linkTooLong: string;
  linkCopied: string;
  manualCopyPrompt: string;
  footnote: (langs: number, themes: number) => string;
}

export const codesnapDict: Record<Lang, CodesnapDict> = {
  id: {
    codeLabel: 'Kode',
    previewLabel: 'Pratinjau',
    previewImgAria: 'Pratinjau gambar',
    codeInfo: (lines, lang, detected) => `${lines} baris · ${lang}${detected ? ' (terdeteksi)' : ''}`,
    previewFallback: ' Pratinjau menampilkan versi terakhir yang berhasil.',
    appearanceHeading: 'Tampilan',
    language: 'Bahasa',
    autoDetect: 'Deteksi otomatis',
    theme: 'Tema',
    windowChrome: 'Jendela',
    chromeOptions: {
      mac: 'macOS',
      windows: 'Windows',
      none: 'Tanpa',
    },
    filename: 'Nama berkas',
    filenamePlaceholder: 'contoh.ts',
    background: 'Latar',
    bgKinds: {
      gradient: 'Gradien',
      solid: 'Warna',
      transparent: 'Transparan',
    },
    bgColor: 'Warna latar',
    gradientAria: (name) => `Gradien ${name}`,
    padding: 'Padding',
    radius: 'Radius sudut',
    fontSize: 'Ukuran font',
    tabSize: 'Lebar tab',
    highlightLines: 'Sorot baris',
    highlightPlaceholder: '1,3-5',
    startLine: 'Nomor baris mulai',
    lineNumbers: 'Nomor baris',
    shadow: 'Bayangan',
    scaleAria: 'Skala PNG',
    copyImage: 'Salin gambar',
    share: 'Bagikan',
    presetsHeading: 'Preset',
    presetNamePlaceholder: 'Nama preset',
    savePreset: 'Simpan tampilan',
    presetSaved: (name) => `Preset "${name}" disimpan.`,
    presetApplied: (name) => `Preset "${name}" dipakai.`,
    deletePresetAria: (name) => `Hapus preset ${name}`,
    nameRequired: 'Beri nama preset.',
    downloadPngToast: (scale) => `PNG ${scale}x diunduh.`,
    copyNotSupported: 'Browser ini tidak mendukung salin gambar; unduh PNG sebagai gantinya.',
    copiedToast: 'Gambar disalin ke clipboard.',
    linkTooLong: 'Kode terlalu panjang untuk tautan (maks 8.000 karakter). Unduh PNG/SVG sebagai gantinya.',
    linkCopied: 'Tautan disalin.',
    manualCopyPrompt: 'Tidak bisa menyalin otomatis; salin dari address bar.',
    footnote: (langs, themes) => `Highlighter sendiri (≈${langs} bahasa, ${themes} tema terinspirasi tema populer), bukan Shiki. Hasil memakai font monospace sistem; semua diproses di browser.`,
  },
  en: {
    codeLabel: 'Code',
    previewLabel: 'Preview',
    previewImgAria: 'Image preview',
    codeInfo: (lines, lang, detected) => `${lines} lines · ${lang}${detected ? ' (detected)' : ''}`,
    previewFallback: ' Preview displays the last successful render.',
    appearanceHeading: 'Appearance',
    language: 'Language',
    autoDetect: 'Auto-detect',
    theme: 'Theme',
    windowChrome: 'Window frame',
    chromeOptions: {
      mac: 'macOS',
      windows: 'Windows',
      none: 'None',
    },
    filename: 'File name',
    filenamePlaceholder: 'example.ts',
    background: 'Background',
    bgKinds: {
      gradient: 'Gradient',
      solid: 'Solid color',
      transparent: 'Transparent',
    },
    bgColor: 'Background color',
    gradientAria: (name) => `Gradient ${name}`,
    padding: 'Padding',
    radius: 'Corner radius',
    fontSize: 'Font size',
    tabSize: 'Tab size',
    highlightLines: 'Highlight lines',
    highlightPlaceholder: '1,3-5',
    startLine: 'Starting line number',
    lineNumbers: 'Line numbers',
    shadow: 'Shadow',
    scaleAria: 'PNG scale',
    copyImage: 'Copy image',
    share: 'Share',
    presetsHeading: 'Presets',
    presetNamePlaceholder: 'Preset name',
    savePreset: 'Save style',
    presetSaved: (name) => `Preset "${name}" saved.`,
    presetApplied: (name) => `Preset "${name}" applied.`,
    deletePresetAria: (name) => `Delete preset ${name}`,
    nameRequired: 'Please provide a preset name.',
    downloadPngToast: (scale) => `PNG ${scale}x downloaded.`,
    copyNotSupported: 'This browser does not support image copying; download PNG instead.',
    copiedToast: 'Image copied to clipboard.',
    linkTooLong: 'Code is too long for shareable link (max 8,000 characters). Download PNG/SVG instead.',
    linkCopied: 'Link copied.',
    manualCopyPrompt: 'Could not copy automatically; please copy from the address bar.',
    footnote: (langs, themes) => `Custom syntax highlighter (≈${langs} languages, ${themes} themes), not Shiki. Uses system monospace font; everything processed in browser.`,
  },
};
