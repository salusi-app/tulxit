import type { Lang } from '@/lib/context';

export interface DiagramDict {
  templateLabel: string;
  selectPrompt: string;
  darkPreview: string;
  saveVersion: string;
  historyLabel: string;
  emptyHistory: string;
  versionCount: (n: number) => string;
  versionRestored: string;
  alreadySaved: string;
  versionSaved: (cur: number, max: number) => string;
  tabs: {
    code: string;
    builder: string;
    templates: string;
  };
  toolbarAria: string;
  viewSplit: string;
  viewCode: string;
  viewPreview: string;
  download: string;
  copy: string;
  editorAria: string;
  suggestionsAria: string;
  suggestionsHint: string;
  errorsLine: (line: number, msg: string) => string;
  errorsMore: (n: number) => string;
  previewFallback: string;
  previewLabel: string;
  zoomOutAria: string;
  zoomInAria: string;
  zoomFit: string;
  previewImgAria: string;
  transparentCheckbox: string;
  copyPuml: string;
  copyMermaid: string;
  share: string;
  pumlCopied: string;
  mermaidCopied: string;
  copyFailed: string;
  scaleAria: string;
  downloadPngToast: (scale: number) => string;
  shareTooLong: string;
  shareCopied: string;
  manualCopyPrompt: string;
  structureError: string;
  footnote: string;
  builder: {
    hint: string;
    participants: string;
    steps: string;
    addParticipant: string;
    invalidId: (id: string) => string;
    fixErrorsPrompt: string;
    moveUpAria: (id: string) => string;
    moveDownAria: (id: string) => string;
    deleteAria: (id: string) => string;
    addStep: string;
    blockType: string;
    arrowType: string;
    stepIndex: (i: number) => string;
    colorAria: (who: string) => string;
    clearColorAria: (who: string) => string;
  };
}

export const diagramDict: Record<Lang, DiagramDict> = {
  id: {
    templateLabel: 'Template',
    selectPrompt: 'Pilih…',
    darkPreview: 'Pratinjau gelap',
    saveVersion: 'Simpan versi',
    historyLabel: 'Riwayat',
    emptyHistory: 'kosong',
    versionCount: (n) => `${n} versi`,
    versionRestored: 'Versi dipulihkan.',
    alreadySaved: 'Versi ini sudah tersimpan.',
    versionSaved: (cur, max) => `Versi disimpan (${cur}/${max}).`,
    tabs: {
      code: 'Kode PlantUML',
      builder: 'Builder',
      templates: 'Template',
    },
    toolbarAria: 'Aksi diagram',
    viewSplit: 'Kode dan pratinjau',
    viewCode: 'Hanya kode',
    viewPreview: 'Hanya pratinjau',
    download: 'Unduh',
    copy: 'Salin',
    editorAria: 'Kode PlantUML',
    suggestionsAria: 'Saran',
    suggestionsHint: 'Ketik 2 huruf untuk saran; Tab menerima, Esc menutup.',
    errorsLine: (line, msg) => `Baris ${line}: ${msg}`,
    errorsMore: (n) => `…dan ${n} error lain.`,
    previewFallback: 'Pratinjau menampilkan versi valid terakhir.',
    previewLabel: 'Pratinjau',
    zoomOutAria: 'Perkecil',
    zoomInAria: 'Perbesar',
    zoomFit: 'Pas',
    previewImgAria: 'Pratinjau sequence diagram',
    transparentCheckbox: 'Transparan',
    copyPuml: 'Salin PUML',
    copyMermaid: 'Salin Mermaid',
    share: 'Bagikan',
    pumlCopied: 'PlantUML disalin.',
    mermaidCopied: 'Mermaid disalin.',
    copyFailed: 'Gagal menyalin.',
    scaleAria: 'Skala PNG',
    downloadPngToast: (scale) => `PNG ${scale}x diunduh.`,
    shareTooLong: 'Kode terlalu panjang untuk tautan (maks 8.000 karakter). Unduh .puml sebagai gantinya.',
    shareCopied: 'Tautan disalin.',
    manualCopyPrompt: 'Tidak bisa menyalin otomatis; salin dari address bar.',
    structureError: 'Perubahan ditolak: struktur blok (alt/loop/end) akan rusak.',
    footnote: 'Renderer sendiri untuk subset sequence diagram PlantUML (bukan mesin PlantUML resmi); sintaks di luar subset dilaporkan sebagai error. Semua diproses di browser.',
    builder: {
      hint: 'Builder menulis ulang kode dari model (komentar dan skinparam tidak dipertahankan). Urutan diubah dengan tombol panah. Kotak warna mewarnai participant, panah, catatan, dan blok.',
      participants: 'Participant',
      steps: 'Langkah',
      addParticipant: 'Participant',
      invalidId: (id) => `ID "${id}" tidak valid atau sudah dipakai.`,
      fixErrorsPrompt: 'Perbaiki error di tab Kode dulu; builder hanya bisa dipakai pada kode yang valid.',
      moveUpAria: (id) => `Naikkan ${id}`,
      moveDownAria: (id) => `Turunkan ${id}`,
      deleteAria: (id) => `Hapus ${id}`,
      addStep: 'Langkah',
      blockType: 'Blok',
      arrowType: 'Panah',
      stepIndex: (i) => `langkah ${i}`,
      colorAria: (who) => `Warna ${who}`,
      clearColorAria: (who) => `Hapus warna ${who}`,
    },
  },
  en: {
    templateLabel: 'Template',
    selectPrompt: 'Select…',
    darkPreview: 'Dark preview',
    saveVersion: 'Save version',
    historyLabel: 'History',
    emptyHistory: 'empty',
    versionCount: (n) => `${n} version${n === 1 ? '' : 's'}`,
    versionRestored: 'Version restored.',
    alreadySaved: 'This version is already saved.',
    versionSaved: (cur, max) => `Version saved (${cur}/${max}).`,
    tabs: {
      code: 'PlantUML Code',
      builder: 'Builder',
      templates: 'Templates',
    },
    toolbarAria: 'Diagram actions',
    viewSplit: 'Code and preview',
    viewCode: 'Code only',
    viewPreview: 'Preview only',
    download: 'Download',
    copy: 'Copy',
    editorAria: 'PlantUML code',
    suggestionsAria: 'Suggestions',
    suggestionsHint: 'Type 2 characters for autocomplete; Tab accepts, Esc dismisses.',
    errorsLine: (line, msg) => `Line ${line}: ${msg}`,
    errorsMore: (n) => `…and ${n} other errors.`,
    previewFallback: 'Preview displays the last valid version.',
    previewLabel: 'Preview',
    zoomOutAria: 'Zoom out',
    zoomInAria: 'Zoom in',
    zoomFit: 'Fit',
    previewImgAria: 'Sequence diagram preview',
    transparentCheckbox: 'Transparent',
    copyPuml: 'Copy PUML',
    copyMermaid: 'Copy Mermaid',
    share: 'Share',
    pumlCopied: 'PlantUML copied.',
    mermaidCopied: 'Mermaid copied.',
    copyFailed: 'Failed to copy.',
    scaleAria: 'PNG scale',
    downloadPngToast: (scale) => `PNG ${scale}x downloaded.`,
    shareTooLong: 'Code too long for shareable link (max 8,000 characters). Download .puml file instead.',
    shareCopied: 'Share link copied.',
    manualCopyPrompt: 'Could not copy automatically; please copy from the address bar.',
    structureError: 'Modification rejected: block structure (alt/loop/end) would be invalid.',
    footnote: 'Custom renderer for a PlantUML sequence diagram subset (not the official Java PlantUML engine); unsupported syntax reports errors. All processed in browser.',
    builder: {
      hint: 'Builder re-serializes code from model (comments and skinparam are omitted). Use arrow buttons to reorder. The color swatches color participants, arrows, notes and blocks.',
      participants: 'Participants',
      steps: 'Steps',
      addParticipant: 'Participant',
      invalidId: (id) => `ID "${id}" is invalid or already in use.`,
      fixErrorsPrompt: 'Please resolve errors in the Code tab first; builder requires valid syntax.',
      moveUpAria: (id) => `Move up ${id}`,
      moveDownAria: (id) => `Move down ${id}`,
      deleteAria: (id) => `Delete ${id}`,
      addStep: 'Step',
      blockType: 'Block',
      arrowType: 'Arrow',
      stepIndex: (i) => `step ${i}`,
      colorAria: (who) => `Color ${who}`,
      clearColorAria: (who) => `Clear color ${who}`,
    },
  },
};
