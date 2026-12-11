import type { Lang } from '@/lib/context';
import type { GroupId } from './lib/content';

export interface PhInfo { label: string; example: string }
export interface GitDict {
  searchPlaceholder: string;
  clear: string;
  all: string;
  quickTitle: string;
  quickAria: string;
  count: (n: number) => string;
  resultsFor: (n: number, q: string) => string;
  noResult: (q: string) => string;
  noResultHint: string;
  showAll: string;
  open: string;
  close: string;
  fillTitle: string;
  fillHint: string;
  notesLabel: string;
  warnLabel: string;
  copyCmdAria: string;
  copyAll: string;
  copied: string;
  copyFailed: string;
  groups: Record<GroupId, string>;
  ph: Record<string, PhInfo>;
  sourceBefore: string;
  sourceAfter: string;
  usageNote: string;
}

const ID_PH: Record<string, PhInfo> = {
  'commit-hash': { label: 'Hash commit', example: 'a1b2c3d' },
  'new-branch-name': { label: 'Nama cabang baru', example: 'fitur-login' },
  'branch-name': { label: 'Nama cabang', example: 'fitur-login' },
  'correct-branch': { label: 'Cabang yang benar', example: 'fitur-login' },
  'wrong-branch': { label: 'Cabang yang salah', example: 'main' },
  'commit-message': { label: 'Pesan commit', example: 'Tambah halaman login' },
  'new-message': { label: 'Pesan baru', example: 'Perbaiki pesan commit' },
  'recovery-branch': { label: 'Nama cabang pemulihan', example: 'pemulihan' },
  'backup-branch': { label: 'Nama cabang cadangan', example: 'cadangan' },
  'repository-dir': { label: 'Direktori hasil kloning', example: 'proyek-saya' },
  'repository-url': { label: 'URL repositori', example: 'https://github.com/pengguna/proyek.git' },
  'your-name': { label: 'Nama Anda', example: 'Budi Santoso' },
  'your-email': { label: 'Email Anda', example: 'budi@example.com' },
  'directory-name': { label: 'Nama direktori', example: 'proyek-saya' },
  'file-name': { label: 'Nama berkas', example: 'src/index.ts' },
  'old-file-name': { label: 'Nama berkas lama', example: 'lama.txt' },
  'new-file-name': { label: 'Nama berkas baru', example: 'baru.txt' },
  'stash-message': { label: 'Keterangan stash', example: 'pekerjaan setengah jadi' },
  'tag-name': { label: 'Nama tag', example: 'v1.0.0' },
  'tag-message': { label: 'Pesan tag', example: 'Rilis pertama' },
  'number-of-commits': { label: 'Jumlah commit', example: '3' },
  'search-text': { label: 'Teks yang dicari', example: 'login' },
  'work-email': { label: 'Email akun kerja', example: 'budi@perusahaan.example' },
  'personal-email': { label: 'Email akun pribadi', example: 'budi@example.com' },
  'username': { label: 'Nama pengguna akun', example: 'budisantoso' },
  'repository-name': { label: 'Nama repositori', example: 'proyek-saya' },
};
const EN_PH: Record<string, PhInfo> = {
  'commit-hash': { label: 'Commit hash', example: 'a1b2c3d' },
  'new-branch-name': { label: 'New branch name', example: 'login-feature' },
  'branch-name': { label: 'Branch name', example: 'login-feature' },
  'correct-branch': { label: 'Correct branch', example: 'login-feature' },
  'wrong-branch': { label: 'Wrong branch', example: 'main' },
  'commit-message': { label: 'Commit message', example: 'Add login page' },
  'new-message': { label: 'New message', example: 'Fix commit message' },
  'recovery-branch': { label: 'Recovery branch name', example: 'recovery' },
  'backup-branch': { label: 'Backup branch name', example: 'backup' },
  'repository-dir': { label: 'Cloned directory', example: 'my-project' },
  'repository-url': { label: 'Repository URL', example: 'https://github.com/user/project.git' },
  'your-name': { label: 'Your name', example: 'Jane Doe' },
  'your-email': { label: 'Your email', example: 'jane@example.com' },
  'directory-name': { label: 'Directory name', example: 'my-project' },
  'file-name': { label: 'File name', example: 'src/index.ts' },
  'old-file-name': { label: 'Old file name', example: 'old.txt' },
  'new-file-name': { label: 'New file name', example: 'new.txt' },
  'stash-message': { label: 'Stash description', example: 'work in progress' },
  'tag-name': { label: 'Tag name', example: 'v1.0.0' },
  'tag-message': { label: 'Tag message', example: 'First release' },
  'number-of-commits': { label: 'Number of commits', example: '3' },
  'search-text': { label: 'Text to search', example: 'login' },
  'work-email': { label: 'Work account email', example: 'jane@company.example' },
  'personal-email': { label: 'Personal account email', example: 'jane@example.com' },
  'username': { label: 'Account user name', example: 'janedoe' },
  'repository-name': { label: 'Repository name', example: 'my-project' },
};

export const gitDict: Record<Lang, GitDict> = {
  id: {
    searchPlaceholder: 'Cari topik atau perintah, misalnya push, stash, merge, hapus cabang…',
    clear: 'Hapus pencarian',
    all: 'Semua',
    quickTitle: 'Perintah cepat',
    quickAria: 'Klik untuk menyalin perintah',
    count: (n) => `${n} topik`,
    resultsFor: (n, q) => `${n} hasil untuk “${q}”`,
    noResult: (q) => `Tidak ada hasil untuk “${q}”.`,
    noResultHint: 'Coba kata yang lebih umum, misalnya push, branch, undo, atau nama perintah Git.',
    showAll: 'Tampilkan semua topik',
    open: 'Buka',
    close: 'Tutup',
    fillTitle: 'Isi nilai (opsional)',
    fillHint: 'Nilai yang diisi langsung dipakai pada perintah di bawah dan ikut tersalin, lengkap dengan kutipan yang aman untuk shell.',
    notesLabel: 'Catatan',
    warnLabel: 'Perhatian:',
    copyCmdAria: 'Salin perintah',
    copyAll: 'Salin semua perintah',
    copied: 'Perintah disalin ke papan klip.',
    copyFailed: 'Gagal menyalin; pilih teks lalu salin secara manual.',
    groups: { setup: 'Memulai', basic: 'Dasar', branch: 'Cabang', remote: 'Remote', stash: 'Stash (simpan sementara)', history: 'Riwayat, tag, dan rebase', inspect: 'Pemeriksaan', commit: 'Commit terakhir', undo: 'Pembatalan', recover: 'Pemulihan' },
    ph: ID_PH,
    sourceBefore: 'Entri pemulihan dan pembatalan dirujuk dari',
    sourceAfter: '(karya Katie Sylor-Miller); entri dasar disusun sendiri. Penjelasan ditulis dalam bahasa formal; panduan ini ringkas dan bukan referensi yang lengkap.',
    usageNote: 'Ketik di kolom pencarian atau pilih kelompok, lalu klik sebuah topik untuk membuka langkahnya. Tekan / untuk langsung mencari. Nilai di dalam <…> dapat diisi pada kolom “Isi nilai”; ganti main dengan nama cabang utama repositori Anda (misalnya master). Perintah git switch memerlukan Git 2.23 atau lebih baru; gunakan git checkout pada versi yang lebih lama. Sebelum menjalankan perintah yang bersifat merusak (--hard, clean, rm), periksa kondisi repositori dengan git status dan git log.',
  },
  en: {
    searchPlaceholder: 'Search a topic or command, for example push, stash, merge, delete branch…',
    clear: 'Clear search',
    all: 'All',
    quickTitle: 'Quick commands',
    quickAria: 'Click to copy the command',
    count: (n) => `${n} ${n === 1 ? 'topic' : 'topics'}`,
    resultsFor: (n, q) => `${n} ${n === 1 ? 'result' : 'results'} for “${q}”`,
    noResult: (q) => `No results for “${q}”.`,
    noResultHint: 'Try a more general word such as push, branch, undo, or a Git command name.',
    showAll: 'Show all topics',
    open: 'Open',
    close: 'Close',
    fillTitle: 'Fill in values (optional)',
    fillHint: 'Values you enter are used in the commands below and are copied with them, quoted safely for the shell.',
    notesLabel: 'Notes',
    warnLabel: 'Caution:',
    copyCmdAria: 'Copy command',
    copyAll: 'Copy all commands',
    copied: 'Command copied to the clipboard.',
    copyFailed: 'Copy failed; select the text and copy it manually.',
    groups: { setup: 'Getting started', basic: 'Basics', branch: 'Branches', remote: 'Remotes', stash: 'Stash (save temporarily)', history: 'History, tags, and rebase', inspect: 'Inspection', commit: 'Latest commit', undo: 'Undoing changes', recover: 'Recovery' },
    ph: EN_PH,
    sourceBefore: 'The recovery and undo entries are referenced from',
    sourceAfter: '(by Katie Sylor-Miller); the basic entries are original. The explanations are written in formal language; this guide is concise and not an exhaustive reference.',
    usageNote: 'Type in the search box or pick a group, then click a topic to open its steps. Press / to jump to the search. Values inside <…> can be entered in the “Fill in values” box; replace main with your repository’s main branch name (for example master). The git switch command requires Git 2.23 or later; use git checkout on older versions. Before running destructive commands (--hard, clean, rm), inspect the repository state with git status and git log.',
  },
};
