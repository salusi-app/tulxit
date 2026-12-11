import type { Lang } from '@/lib/context';

export interface LivecodeDict {
  splitAriaX: string;
  splitAriaY: string;
  run: string;
  autoRun: string;
  clearTerminal: string;
  projectNameAria: string;
  newProject: string;
  save: string;
  open: string;
  share: string;
  zip: string;
  toggleTerminal: (visible: boolean) => string;
  togglePreview: (visible: boolean) => string;
  fromLinkWarning: string;
  savedTableTitle: string;
  savedModifiedCol: string;
  noSavedProjects: string;
  untitled: string;
  filesCount: (n: number) => string;
  explorerAria: string;
  renameFileAria: (p: string) => string;
  fileNameTip: string;
  confirmDeleteAria: (p: string) => string;
  surePrompt: string;
  newFileBtn: string;
  newFileNameAria: string;
  newFileNamePlaceholder: string;
  noFilesMsg: string;
  termAria: string;
  emptyLogMsg: string;
  replAria: string;
  replPlaceholder: string;
  clearBtn: string;
  frameTitle: string;
  missingFilesMsg: (files: string[]) => string;
  invalidShareLink: string;
  unsavedConfirm: string;
  savedSuccess: (name: string) => string;
  projectNotFound: string;
  openedSuccess: (name: string) => string;
  zipDownloaded: string;
  shareTooLong: (chars: string) => string;
  shareCopied: string;
  shareCopyFailed: string;
  maxFilesLimit: string;
  previewNotRunning: string;
  footnote: string;
  otherModesSummary: string;
  otherModesText: string;
}

export const livecodeDict: Record<Lang, LivecodeDict> = {
  id: {
    splitAriaX: 'Ubah lebar panel kode dan pratinjau (panah kiri/kanan)',
    splitAriaY: 'Ubah tinggi editor dan terminal (panah atas/bawah)',
    run: 'Jalankan',
    autoRun: 'Jalankan otomatis',
    clearTerminal: 'Bersihkan terminal',
    projectNameAria: 'Nama proyek',
    newProject: 'Baru',
    save: 'Simpan',
    open: 'Buka',
    share: 'Bagikan',
    zip: 'ZIP',
    toggleTerminal: (v) => (v ? 'Sembunyikan terminal' : 'Tampilkan terminal'),
    togglePreview: (v) => (v ? 'Sembunyikan pratinjau' : 'Tampilkan pratinjau'),
    fromLinkWarning: 'Proyek ini dimuat dari tautan bagikan dan belum dijalankan. Periksa kodenya dulu, lalu klik Jalankan. Kode berjalan di sandbox terpisah dari Tulxit.',
    savedTableTitle: 'Proyek tersimpan',
    savedModifiedCol: 'Diubah',
    noSavedProjects: 'Belum ada proyek tersimpan.',
    untitled: '(tanpa nama)',
    filesCount: (n) => `${n} file`,
    explorerAria: 'Explorer',
    renameFileAria: (p) => `Nama baru untuk ${p}`,
    fileNameTip: 'Klik untuk buka, klik dua kali untuk ubah nama',
    confirmDeleteAria: (p) => `Hapus ${p}`,
    surePrompt: 'Yakin?',
    newFileBtn: '+ File baru',
    newFileNameAria: 'Nama file baru',
    newFileNamePlaceholder: 'nama.js',
    noFilesMsg: 'Tidak ada file. Tambahkan file baru.',
    termAria: 'Terminal',
    emptyLogMsg: 'Output console muncul di sini. Ketik JavaScript di bawah untuk dijalankan di pratinjau.',
    replAria: 'REPL JavaScript',
    replPlaceholder: 'ekspresi JavaScript, mis. document.title',
    clearBtn: 'Bersihkan',
    frameTitle: 'Hasil render',
    missingFilesMsg: (files) => `File tidak ditemukan: ${files.join(', ')}`,
    invalidShareLink: 'Tautan bagikan tidak valid atau rusak. Memuat proyek contoh.',
    unsavedConfirm: 'Ada perubahan yang belum disimpan. Buat proyek baru?',
    savedSuccess: (name) => `Proyek "${name}" disimpan di browser ini (IndexedDB).`,
    projectNotFound: 'Proyek tidak ditemukan.',
    openedSuccess: (name) => `Proyek "${name}" dibuka.`,
    zipDownloaded: 'ZIP diunduh.',
    shareTooLong: (chars) => `Proyek terlalu besar untuk dibagikan lewat tautan (${chars} karakter, batas 8.000). Pakai Ekspor ZIP.`,
    shareCopied: 'Tautan disalin. Isinya hanya proyek ini; penerima harus menekan Jalankan sendiri.',
    shareCopyFailed: 'Gagal menyalin tautan otomatis.',
    maxFilesLimit: 'Maksimal 50 file per proyek.',
    previewNotRunning: 'Pratinjau belum berjalan. Klik Jalankan dulu.',
    footnote: 'Pratinjau memakai iframe sandbox tanpa allow-same-origin: kode Anda tidak bisa membaca data Tulxit. CSS/JS lokal di index.html dibaca dari file proyek; pustaka dari CDN (<script src="https://…">) bisa dipakai bila Anda online. Tekan Ctrl/Cmd+Enter untuk menjalankan, Esc lalu Tab untuk keluar dari editor.',
    otherModesSummary: 'Mode lain (React/TS, Node.js, Python, SQL)',
    otherModesText: 'Belum tersedia. Masing-masing butuh paket yang belum terpasang: Sandpack (React/TypeScript), WebContainers (Node + npm; lisensi komersial perlu dicek), Pyodide (Python), dan sql.js/PGlite (SQL). Terminal di sini hanyalah console + REPL JavaScript untuk pratinjau, bukan shell. Editor memakai textarea sampai Monaco (F0-14) siap.',
  },
  en: {
    splitAriaX: 'Resize code and preview panels (left/right arrows)',
    splitAriaY: 'Resize editor and terminal panels (up/down arrows)',
    run: 'Run',
    autoRun: 'Auto-run',
    clearTerminal: 'Clear terminal',
    projectNameAria: 'Project name',
    newProject: 'New',
    save: 'Save',
    open: 'Open',
    share: 'Share',
    zip: 'ZIP',
    toggleTerminal: (v) => (v ? 'Hide terminal' : 'Show terminal'),
    togglePreview: (v) => (v ? 'Hide preview' : 'Show preview'),
    fromLinkWarning: 'This project was loaded from a share link and has not been executed yet. Review code first, then click Run. Code runs inside an isolated sandbox.',
    savedTableTitle: 'Saved projects',
    savedModifiedCol: 'Modified',
    noSavedProjects: 'No saved projects yet.',
    untitled: '(untitled)',
    filesCount: (n) => `${n} file${n === 1 ? '' : 's'}`,
    explorerAria: 'Explorer',
    renameFileAria: (p) => `New name for ${p}`,
    fileNameTip: 'Click to open, double-click to rename',
    confirmDeleteAria: (p) => `Delete ${p}`,
    surePrompt: 'Sure?',
    newFileBtn: '+ New file',
    newFileNameAria: 'New file name',
    newFileNamePlaceholder: 'name.js',
    noFilesMsg: 'No files. Create a new file.',
    termAria: 'Terminal',
    emptyLogMsg: 'Console output will appear here. Type JavaScript expressions below to evaluate in the preview.',
    replAria: 'JavaScript REPL',
    replPlaceholder: 'JavaScript expression, e.g. document.title',
    clearBtn: 'Clear',
    frameTitle: 'Render result',
    missingFilesMsg: (files) => `Files not found: ${files.join(', ')}`,
    invalidShareLink: 'Invalid or corrupt share link. Loading starter project.',
    unsavedConfirm: 'You have unsaved changes. Create a new project anyway?',
    savedSuccess: (name) => `Project "${name}" saved to browser (IndexedDB).`,
    projectNotFound: 'Project not found.',
    openedSuccess: (name) => `Project "${name}" opened.`,
    zipDownloaded: 'ZIP downloaded.',
    shareTooLong: (chars) => `Project too large for URL sharing (${chars} characters, limit is 8,000). Use ZIP export instead.`,
    shareCopied: 'Share link copied. Contains only this project; recipient must click Run.',
    shareCopyFailed: 'Failed to copy share link automatically.',
    maxFilesLimit: 'Maximum 50 files per project.',
    previewNotRunning: 'Preview is not running yet. Please click Run first.',
    footnote: 'Preview uses a sandboxed iframe without allow-same-origin: your code cannot access Tulxit storage. Local CSS/JS referenced in index.html is bundled automatically; CDN libraries (<script src="https://…">) work when online. Press Ctrl/Cmd+Enter to run, Esc then Tab to exit the editor.',
    otherModesSummary: 'Other runtimes (React/TS, Node.js, Python, SQL)',
    otherModesText: 'Not available yet. Each requires additional runtime packages: Sandpack (React/TS), WebContainers (Node + npm), Pyodide (Python), and sql.js/PGlite (SQL). The terminal here is a lightweight console + JS REPL for the preview sandbox.',
  },
};
