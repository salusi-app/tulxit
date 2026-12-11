import type { Lang } from '@/lib/context';
import type { Scheme } from './lib/color';

export interface ColorDict {
  tabs: {
    convert: string;
    contrast: string;
    palette: string;
  };
  common: {
    copy: string;
    copied: string;
    copyLabel: (text: string) => string;
    colorInputPlaceholder: string;
    colorPickerAria: (label: string) => string;
  };
  convert: {
    label: string;
    random: string;
    pickScreen: string;
    cancelled: string;
    invalidError: string;
    colFormat: string;
    colValue: string;
    nearestCss: string;
    approx: string;
    footnote: string;
  };
  contrast: {
    fgLabel: string;
    bgLabel: string;
    swap: string;
    previewLarge: string;
    previewNormal: string;
    colCriteria: string;
    colRequirement: string;
    colResult: string;
    pass: string;
    fail: string;
    critAaNormal: string;
    critAaLarge: string;
    critAaaNormal: string;
    critAaaLarge: string;
    critUi: string;
    suggestionsTitle: string;
    apply: string;
    unreachable: (t: number) => string;
    invalidError: string;
    alphaFootnote: string;
    footnote: string;
  };
  palette: {
    baseLabel: string;
    schemeLabel: string;
    schemes: Record<Scheme, string>;
    invalidError: string;
    scaleTitle: string;
    nameLabel: string;
    cssVarsLabel: string;
    tailwindLabel: string;
    footnote: string;
  };
}

export const colorDict: Record<Lang, ColorDict> = {
  id: {
    tabs: {
      convert: 'Konversi',
      contrast: 'Kontras WCAG',
      palette: 'Palet',
    },
    common: {
      copy: 'Salin',
      copied: 'Disalin',
      copyLabel: (t) => `Salin ${t}`,
      colorInputPlaceholder: '#3069e0, rgb(), hsl(), oklch(), nama',
      colorPickerAria: (label) => `Pemilih warna ${label}`,
    },
    convert: {
      label: 'Warna',
      random: 'Acak',
      pickScreen: 'Ambil dari layar',
      cancelled: 'Pemilihan dibatalkan.',
      invalidError: 'Format warna tidak dikenali. Contoh: #3069e0, rgb(48 105 224), hsl(220 75% 52%), oklch(0.55 0.2 260), tomato.',
      colFormat: 'Format',
      colValue: 'Nilai',
      nearestCss: 'Nama CSS terdekat',
      approx: ' (perkiraan)',
      footnote: 'HSL dan HWB dibulatkan ke bilangan bulat (konvensi CSS), sehingga konversi balik bisa meleset hingga ±4 pada satu kanal. HEX, RGB, dan OKLCH akurat.',
    },
    contrast: {
      fgLabel: 'Teks (foreground)',
      bgLabel: 'Latar (background)',
      swap: 'Tukar',
      previewLarge: 'Teks besar 28px tebal',
      previewNormal: 'Teks normal 16px: cepat rubah kuda coklat melompati anjing malas.',
      colCriteria: 'Kriteria WCAG 2.x',
      colRequirement: 'Syarat',
      colResult: 'Hasil',
      pass: 'Lulus',
      fail: 'Gagal',
      critAaNormal: 'AA teks normal',
      critAaLarge: 'AA teks besar (≥ 24px / 19px tebal)',
      critAaaNormal: 'AAA teks normal',
      critAaaLarge: 'AAA teks besar',
      critUi: 'Komponen UI & grafik (AA)',
      suggestionsTitle: 'Saran perbaikan (mengubah kecerahan teks, rona tetap)',
      apply: 'Pakai',
      unreachable: (t) => `Target ${t}:1 tidak tercapai dengan mengubah teks saja; ubah latar.`,
      invalidError: 'Salah satu warna tidak valid.',
      alphaFootnote: 'Warna semi-transparan dikomposit di atas latar (latar transparan dianggap di atas putih).',
      footnote: 'Rumus kontras WCAG 2.x. Ini bukan pengganti uji aksesibilitas penuh (ukuran, ketebalan, dan konteks tetap berpengaruh); standar WCAG 3 (APCA) memakai metode berbeda.',
    },
    palette: {
      baseLabel: 'Warna dasar',
      schemeLabel: 'Skema',
      schemes: {
        complementary: 'Komplementer',
        triadic: 'Triadik',
        tetradic: 'Tetradik',
        analogous: 'Analog',
        split: 'Split komplementer',
        monochrome: 'Monokromatik',
      },
      invalidError: 'Warna tidak valid.',
      scaleTitle: 'Skala 50–950',
      nameLabel: 'Nama',
      cssVarsLabel: 'variabel CSS',
      tailwindLabel: 'konfigurasi Tailwind',
      footnote: 'Skala dibuat di ruang OKLCH dengan kecerahan merata (11 langkah); kroma diturunkan bila keluar dari gamut sRGB. Periksa kontras tiap pasangan sebelum dipakai.',
    },
  },
  en: {
    tabs: {
      convert: 'Convert',
      contrast: 'WCAG Contrast',
      palette: 'Palette',
    },
    common: {
      copy: 'Copy',
      copied: 'Copied',
      copyLabel: (t) => `Copy ${t}`,
      colorInputPlaceholder: '#3069e0, rgb(), hsl(), oklch(), name',
      colorPickerAria: (label) => `Color picker for ${label}`,
    },
    convert: {
      label: 'Color',
      random: 'Random',
      pickScreen: 'Pick from screen',
      cancelled: 'Color selection cancelled.',
      invalidError: 'Unrecognized color format. Examples: #3069e0, rgb(48 105 224), hsl(220 75% 52%), oklch(0.55 0.2 260), tomato.',
      colFormat: 'Format',
      colValue: 'Value',
      nearestCss: 'Nearest CSS color name',
      approx: ' (approximate)',
      footnote: 'HSL and HWB values are rounded to whole numbers (CSS convention), meaning reverse conversion may drift up to ±4 on a channel. HEX, RGB, and OKLCH are exact.',
    },
    contrast: {
      fgLabel: 'Text (foreground)',
      bgLabel: 'Background',
      swap: 'Swap',
      previewLarge: 'Large text 28px bold',
      previewNormal: 'Normal text 16px: the quick brown fox jumps over the lazy dog.',
      colCriteria: 'WCAG 2.x Criteria',
      colRequirement: 'Requirement',
      colResult: 'Result',
      pass: 'Pass',
      fail: 'Fail',
      critAaNormal: 'AA normal text',
      critAaLarge: 'AA large text (≥ 24px / 19px bold)',
      critAaaNormal: 'AAA normal text',
      critAaaLarge: 'AAA large text',
      critUi: 'UI components & graphics (AA)',
      suggestionsTitle: 'Improvement suggestions (adjusts text lightness, preserves hue)',
      apply: 'Apply',
      unreachable: (t) => `Target ${t}:1 is unreachable by adjusting text alone; adjust the background.`,
      invalidError: 'One of the colors is invalid.',
      alphaFootnote: 'Semi-transparent colors are alpha-composited over background (transparent background composited over white).',
      footnote: 'Calculated using WCAG 2.x relative luminance contrast formula. Context, weight, and font size also affect readability.',
    },
    palette: {
      baseLabel: 'Base color',
      schemeLabel: 'Scheme',
      schemes: {
        complementary: 'Complementary',
        triadic: 'Triadic',
        tetradic: 'Tetradic',
        analogous: 'Analogous',
        split: 'Split complementary',
        monochrome: 'Monochromatic',
      },
      invalidError: 'Color is invalid.',
      scaleTitle: 'Scale 50–950',
      nameLabel: 'Name',
      cssVarsLabel: 'CSS variables',
      tailwindLabel: 'Tailwind config',
      footnote: 'Color scale generated in OKLCH perceptual space with uniform lightness increments (11 steps); chroma clamped to sRGB gamut.',
    },
  },
};
