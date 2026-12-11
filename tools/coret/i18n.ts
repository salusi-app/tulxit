import type { Lang } from '@/lib/context';

export interface CoretDict {
  toolbarAria: string;
  pencilLabel: string;
  pencilTip: string;
  textLabel: string;
  textTip: string;
  eraserLabel: string;
  eraserTip: string;
  colorLabel: string;
  colorTip: string;
  chooseColor: string;
  colorSwatchAria: (c: string) => string;
  moreColors: string;
  customColorAria: string;
  sizeLabel: string;
  sizeAria: string;
  savedTitle: string;
  savedSr: string;
  savingSr: string;
  undoAria: string;
  undoTitle: string;
  clearAria: string;
  clearTitle: string;
  downloadAria: string;
  downloadTitle: string;
  canvasAria: string;
  textInputAria: string;
  tooManyOps: (max: number) => string;
  clearedMsg: string;
  noOpsToDownload: string;
  tooLargeToDownload: string;
  exportFailed: string;
  pngDownloaded: string;
}

export const coretDict: Record<Lang, CoretDict> = {
  id: {
    toolbarAria: 'Alat coret-coret',
    pencilLabel: 'Pensil',
    pencilTip: 'Pensil: seret di kanvas',
    textLabel: 'Huruf',
    textTip: 'Huruf: klik di kanvas lalu ketik (Enter = selesai, Shift+Enter = baris baru, Esc = batal)',
    eraserLabel: 'Hapus',
    eraserTip: 'Hapus: seret untuk menghapus',
    colorLabel: 'Warna',
    colorTip: 'Pilih warna',
    chooseColor: 'Pilih warna',
    colorSwatchAria: (c) => `Warna ${c}`,
    moreColors: 'Lainnya',
    customColorAria: 'Warna kustom',
    sizeLabel: 'Ukuran',
    sizeAria: 'Ukuran',
    savedTitle: 'Gambar tersimpan otomatis di browser ini',
    savedSr: 'Tersimpan otomatis di browser ini.',
    savingSr: 'Gambar disimpan otomatis di browser ini.',
    undoAria: 'Urungkan',
    undoTitle: 'Urungkan (Ctrl+Z)',
    clearAria: 'Bersihkan',
    clearTitle: 'Bersihkan semua',
    downloadAria: 'Unduh PNG',
    downloadTitle: 'Unduh PNG',
    canvasAria: 'Kanvas coret-coret',
    textInputAria: 'Ketik teks lalu tekan Enter',
    tooManyOps: (max) => `Terlalu banyak coretan (maksimal ${max}). Hapus sebagian atau unduh gambarnya.`,
    clearedMsg: 'Gambar dibersihkan. Tekan Urungkan untuk mengembalikannya.',
    noOpsToDownload: 'Belum ada coretan untuk diunduh.',
    tooLargeToDownload: 'Gambar terlalu besar untuk diunduh.',
    exportFailed: 'Gagal membuat PNG.',
    pngDownloaded: 'PNG diunduh.',
  },
  en: {
    toolbarAria: 'Drawing tools',
    pencilLabel: 'Pencil',
    pencilTip: 'Pencil: drag on canvas',
    textLabel: 'Text',
    textTip: 'Text: click on canvas to type (Enter = done, Shift+Enter = newline, Esc = cancel)',
    eraserLabel: 'Eraser',
    eraserTip: 'Eraser: drag to erase',
    colorLabel: 'Color',
    colorTip: 'Select color',
    chooseColor: 'Select color',
    colorSwatchAria: (c) => `Color ${c}`,
    moreColors: 'Custom',
    customColorAria: 'Custom color',
    sizeLabel: 'Size',
    sizeAria: 'Stroke size',
    savedTitle: 'Drawing saved automatically in this browser',
    savedSr: 'Saved automatically in this browser.',
    savingSr: 'Drawing is saved automatically in this browser.',
    undoAria: 'Undo',
    undoTitle: 'Undo (Ctrl+Z)',
    clearAria: 'Clear',
    clearTitle: 'Clear canvas',
    downloadAria: 'Download PNG',
    downloadTitle: 'Download PNG',
    canvasAria: 'Drawing canvas',
    textInputAria: 'Type text then press Enter',
    tooManyOps: (max) => `Too many strokes (maximum ${max}). Erase some or export the image.`,
    clearedMsg: 'Canvas cleared. Press Undo to restore.',
    noOpsToDownload: 'No drawing to download yet.',
    tooLargeToDownload: 'Drawing is too large to export.',
    exportFailed: 'Failed to generate PNG.',
    pngDownloaded: 'PNG downloaded.',
  },
};
