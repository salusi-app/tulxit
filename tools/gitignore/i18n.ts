import type { Lang } from '@/lib/context';
import type { Group } from './lib/templates';

export interface GitignoreDict {
  pickerLabel: string;
  placeholder: string;
  noMatch: (q: string) => string;
  selectedAria: string;
  removeAria: (name: string) => string;
  clearAria: string;
  groups: Record<Group, string>;
  presetsLabel: string;
  outputLabel: string;
  outputPlaceholder: string;
  copyBtn: string;
  downloadBtn: string;
  copied: string;
  copyFailed: string;
  downloaded: string;
  stats: (n: number, lines: number) => string;
  note: string;
  orderNote: string;
}

export const gitignoreDict: Record<Lang, GitignoreDict> = {
  id: {
    pickerLabel: 'Template',
    placeholder: 'Ketik bahasa, framework, IDE, atau OS…',
    noMatch: (q) => `Tidak ada template yang cocok dengan “${q}”`,
    selectedAria: 'Template terpilih',
    removeAria: (n) => `Hapus ${n}`,
    clearAria: 'Kosongkan pilihan',
    groups: { language: 'Bahasa', framework: 'Framework / alat', editor: 'Editor / IDE', os: 'OS' },
    presetsLabel: 'Preset',
    outputLabel: '.gitignore',
    outputPlaceholder: 'Pilih minimal satu template; isi .gitignore muncul di sini.',
    copyBtn: 'Salin',
    downloadBtn: 'Unduh .gitignore',
    copied: 'Disalin ke papan klip.',
    copyFailed: 'Gagal menyalin; pilih teks lalu salin manual.',
    downloaded: 'File .gitignore diunduh.',
    stats: (n, lines) => `${n} template · ${lines} baris`,
    note: 'Template diadaptasi dan diringkas dari koleksi publik github/gitignore (CC0), jadi bisa berbeda dari versi aslinya. Periksa hasilnya sebelum commit.',
    orderNote: 'Bagian diurutkan: bahasa → framework/alat → editor → OS, supaya aturan negasi (!) seperti !gradle-wrapper.jar tetap berlaku setelah *.jar. File .gitignore tidak berpengaruh pada file yang sudah pernah di-commit; lepaskan dengan git rm --cached.',
  },
  en: {
    pickerLabel: 'Templates',
    placeholder: 'Type a language, framework, IDE, or OS…',
    noMatch: (q) => `No template matches “${q}”`,
    selectedAria: 'Selected templates',
    removeAria: (n) => `Remove ${n}`,
    clearAria: 'Clear selection',
    groups: { language: 'Language', framework: 'Framework / tool', editor: 'Editor / IDE', os: 'OS' },
    presetsLabel: 'Presets',
    outputLabel: '.gitignore',
    outputPlaceholder: 'Pick at least one template; the .gitignore content appears here.',
    copyBtn: 'Copy',
    downloadBtn: 'Download .gitignore',
    copied: 'Copied to clipboard.',
    copyFailed: 'Copy failed; select the text and copy it manually.',
    downloaded: '.gitignore downloaded.',
    stats: (n, lines) => `${n} template${n === 1 ? '' : 's'} · ${lines} lines`,
    note: 'Templates are adapted and trimmed from the public github/gitignore collection (CC0), so they can differ from the originals. Review the result before committing.',
    orderNote: 'Sections are ordered language → framework/tool → editor → OS, so negation rules (!) such as !gradle-wrapper.jar still take effect after *.jar. A .gitignore does not affect files that were already committed; untrack them with git rm --cached.',
  },
};
