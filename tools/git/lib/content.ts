// Konten tanya-jawab Git. Entri pemulihan dan pembatalan disusun dengan merujuk dangitgit.com (© Katie Sylor-Miller); entri dasar
// (basics.ts) disusun sendiri. Seluruh pertanyaan dan penjelasan ditulis dalam bahasa formal (id/en), sedangkan perintah Git
// adalah perintah standar. Setiap perintah diuji terhadap `git` asli di git.check.ts.
import { BASIC_ENTRIES } from './basics';
import { L, type Entry, type GroupId, type Section } from './types';
export type { Entry, GroupId, Loc, Section, Step } from './types';

const AMEND_WARN = L(
  'Jangan mengubah commit yang telah di-push ke cabang bersama. Perintah amend menulis ulang riwayat sehingga dapat menimbulkan konflik bagi anggota tim lain. Gunakan hanya pada commit yang masih berada di salinan lokal.',
  'Do not amend commits that have been pushed to a shared branch. The amend command rewrites history and may cause conflicts for other team members. Use it only on commits that exist solely in the local copy.',
);

const DANGIT_ENTRIES: Entry[] = [
  {
    id: 'reflog-recover', group: 'recover', keywords: ['reflog', 'reset', 'recover', 'restore', 'lost', 'pulihkan', 'hilang'],
    q: L('Bagaimana mengembalikan repositori ke kondisi sebelumnya setelah terjadi kesalahan serius?', 'How can the repository be returned to an earlier state after a serious mistake?'),
    summary: L(
      'Git mencatat setiap perpindahan HEAD dalam riwayat lokal yang disebut reflog. Dengan catatan tersebut, kondisi terakhir yang masih benar dapat ditemukan dan dipulihkan, termasuk commit yang tampak hilang akibat reset, rebase, atau merge yang keliru.',
      'Git records every movement of HEAD in a local history called the reflog. Using this record, the last known good state can be located and restored, including commits that appear to be lost after a faulty reset, rebase, or merge.',
    ),
    warn: L('Opsi --hard membuang perubahan yang belum di-commit secara permanen.', 'The --hard option permanently discards changes that have not been committed.'),
    sections: [{ steps: [
      { text: L('Tampilkan riwayat perpindahan HEAD. Setiap entri diberi indeks dengan format HEAD@{n}.', 'Display the history of HEAD movements. Each entry is assigned an index in the form HEAD@{n}.'), cmd: 'git reflog' },
      { text: L('Tentukan indeks entri yang berada tepat sebelum kesalahan terjadi, lalu pindahkan cabang saat ini ke kondisi tersebut. Perintah ini mengosongkan staging area tetapi tidak mengubah berkas pada direktori kerja.', 'Identify the index of the entry immediately before the mistake occurred, then move the current branch to that state. This command clears the staging area but does not modify files in the working directory.'), cmd: 'git reset HEAD@{n}' },
      { text: L('Apabila berkas pada direktori kerja juga harus dikembalikan, gunakan opsi --hard.', 'If the files in the working directory must also be restored, use the --hard option.'), cmd: 'git reset --hard HEAD@{n}' },
      { text: L('Alternatif yang lebih aman: buat cabang baru pada kondisi tersebut tanpa memindahkan apa pun.', 'A safer alternative: create a new branch at that state without moving anything.'), cmd: 'git branch <recovery-branch> HEAD@{n}' },
    ] }],
    notes: [
      L('Reflog hanya tersimpan pada salinan lokal, dan entri lama pada akhirnya dibersihkan (secara bawaan setelah 30 hingga 90 hari).', 'The reflog exists only in the local copy, and older entries are eventually pruned (by default after 30 to 90 days).'),
      L('Sebelum menggunakan --hard, simpan perubahan yang belum di-commit, misalnya dengan git stash.', 'Before using --hard, save any uncommitted changes, for example with git stash.'),
    ],
  },
  {
    id: 'amend-last-commit', group: 'commit', keywords: ['amend', 'commit', 'last', 'terakhir', 'tambah', 'forgot'],
    q: L('Bagaimana menambahkan perubahan kecil yang terlewat ke commit terakhir?', 'How can a small omitted change be added to the most recent commit?'),
    summary: L(
      'Commit terakhir dapat diperbarui agar memuat perubahan tambahan tanpa membuat commit baru. Cara ini lazim dipakai ketika pemeriksaan otomatis, seperti uji atau linter, menemukan kekeliruan kecil sesudah commit dibuat.',
      'The most recent commit can be updated to include an additional change without creating a new commit. This is commonly used when an automated check, such as a test or a linter, reveals a minor error after the commit has been made.',
    ),
    warn: AMEND_WARN,
    sections: [{ steps: [
      { text: L('Lakukan perubahan yang diperlukan pada berkas.', 'Make the required change to the files.') },
      { text: L('Tambahkan perubahan tersebut ke staging area. Untuk berkas tertentu saja, ganti titik dengan nama berkasnya.', 'Add the change to the staging area. To include specific files only, replace the dot with the file names.'), cmd: 'git add .' },
      { text: L('Gabungkan ke commit terakhir dengan mempertahankan pesan yang ada.', 'Merge it into the most recent commit while keeping the existing message.'), cmd: 'git commit --amend --no-edit' },
    ] }],
    notes: [L('Alternatif: buat commit baru, lalu gabungkan keduanya dengan git rebase -i (squash). Cara di atas lebih singkat.', 'Alternatively, create a new commit and combine both with git rebase -i (squash). The method above is shorter.')],
  },
  {
    id: 'amend-message', group: 'commit', keywords: ['amend', 'message', 'pesan', 'commit', 'rename', 'ubah'],
    q: L('Bagaimana mengubah pesan commit terakhir?', 'How can the message of the most recent commit be changed?'),
    summary: L('Pesan commit terakhir dapat diganti tanpa mengubah isi perubahannya.', 'The message of the most recent commit can be replaced without altering its content.'),
    warn: AMEND_WARN,
    sections: [{ steps: [
      { text: L('Buka editor pesan commit, lalu ubah teksnya.', 'Open the commit message editor and edit the text.'), cmd: 'git commit --amend' },
      { text: L('Atau tetapkan pesan baru langsung dari baris perintah.', 'Alternatively, provide the new message directly on the command line.'), cmd: 'git commit --amend -m "<new-message>"' },
    ] }],
    notes: [L('Hash commit akan berubah karena commit lama digantikan oleh commit baru.', 'The commit hash will change because the old commit is replaced by a new one.')],
  },
  {
    id: 'commit-on-main', group: 'branch', keywords: ['branch', 'cabang', 'main', 'master', 'reset', 'move', 'pindah'],
    q: L('Bagaimana memindahkan commit yang tidak sengaja dibuat pada cabang utama ke cabang baru?', 'How can a commit accidentally made on the main branch be moved to a new branch?'),
    summary: L('Commit dipertahankan pada cabang baru, lalu cabang utama dikembalikan ke kondisi sebelum commit tersebut dibuat.', 'The commit is preserved on a new branch, and the main branch is then returned to its state before the commit was made.'),
    warn: L('Perintah reset --hard membuang perubahan yang belum di-commit pada cabang saat ini. Simpan terlebih dahulu dengan git stash bila diperlukan.', 'The reset --hard command discards uncommitted changes on the current branch. Save them first with git stash if necessary.'),
    sections: [{ steps: [
      { text: L('Buat cabang baru pada posisi saat ini sehingga commit tersimpan di dalamnya.', 'Create a new branch at the current position so that the commit is preserved in it.'), cmd: 'git branch <new-branch-name>' },
      { text: L('Mundurkan cabang saat ini sebanyak satu commit.', 'Move the current branch back by one commit.'), cmd: 'git reset --hard HEAD~1' },
      { text: L('Pindah ke cabang baru. Commit tersebut kini berada di sana.', 'Switch to the new branch. The commit now resides there.'), cmd: 'git switch <new-branch-name>' },
    ] }],
    notes: [
      L('Untuk lebih dari satu commit, ganti HEAD~1 dengan HEAD~n, dengan n sebagai jumlah commit.', 'For more than one commit, replace HEAD~1 with HEAD~n, where n is the number of commits.'),
      L('Apabila ada langkah lain yang sudah dijalankan sebelumnya, periksa git reflog untuk menentukan posisi yang tepat.', 'If other steps were taken beforehand, inspect git reflog to determine the correct position.'),
      L('Cara ini tidak sesuai apabila commit sudah di-push ke cabang bersama.', 'This approach is not suitable if the commit has already been pushed to a shared branch.'),
    ],
  },
  {
    id: 'commit-wrong-branch', group: 'branch', keywords: ['branch', 'cabang', 'wrong', 'salah', 'stash', 'cherry-pick', 'move'],
    q: L('Bagaimana memindahkan commit yang tidak sengaja dibuat pada cabang yang salah?', 'How can a commit accidentally made on the wrong branch be moved?'),
    summary: L(
      'Tersedia dua metode dengan hasil akhir yang sama: menyimpan perubahan sementara (stash) atau menyalin commit dengan cherry-pick. Pilih yang paling sesuai dengan kebiasaan kerja Anda.',
      'Two methods with the same end result are available: temporarily saving the changes (stash) or copying the commit with cherry-pick. Choose whichever best suits your workflow.',
    ),
    warn: L('Perintah reset --hard membuang perubahan yang belum di-commit. Pastikan direktori kerja bersih (git status) sebelum menjalankannya.', 'The reset --hard command discards uncommitted changes. Ensure the working directory is clean (git status) before running it.'),
    sections: [
      { title: L('Metode 1: stash', 'Method 1: stash'), steps: [
        { text: L('Batalkan commit terakhir dengan tetap menyimpan perubahannya di staging area.', 'Undo the most recent commit while keeping its changes in the staging area.'), cmd: 'git reset --soft HEAD~1' },
        { text: L('Simpan perubahan tersebut ke stash.', 'Save those changes to the stash.'), cmd: 'git stash' },
        { text: L('Pindah ke cabang yang benar.', 'Switch to the correct branch.'), cmd: 'git switch <correct-branch>' },
        { text: L('Terapkan kembali perubahan dari stash.', 'Re-apply the changes from the stash.'), cmd: 'git stash pop' },
        { text: L('Tambahkan perubahan ke staging area, lalu buat commit.', 'Add the changes to the staging area, then create the commit.'), cmd: 'git add .\ngit commit -m "<commit-message>"' },
      ] },
      { title: L('Metode 2: cherry-pick', 'Method 2: cherry-pick'), steps: [
        { text: L('Pindah ke cabang yang benar.', 'Switch to the correct branch.'), cmd: 'git switch <correct-branch>' },
        { text: L('Salin commit terakhir dari cabang yang salah.', 'Copy the most recent commit from the wrong branch.'), cmd: 'git cherry-pick <wrong-branch>' },
        { text: L('Kembali ke cabang yang salah, lalu hapus commit tersebut dari sana.', 'Return to the wrong branch and remove the commit from it.'), cmd: 'git switch <wrong-branch>\ngit reset --hard HEAD~1' },
      ] },
    ],
    notes: [L('Kedua metode tidak sesuai apabila commit sudah di-push ke cabang bersama.', 'Neither method is suitable if the commit has already been pushed to a shared branch.')],
  },
  {
    id: 'diff-empty', group: 'inspect', keywords: ['diff', 'staged', 'cached', 'empty', 'kosong', 'add'],
    q: L('Mengapa git diff tidak menampilkan apa pun padahal berkas sudah diubah?', 'Why does git diff display nothing even though files have been modified?'),
    summary: L(
      'Secara bawaan, git diff hanya membandingkan direktori kerja dengan staging area. Setelah berkas ditambahkan dengan git add, perubahannya sudah berada di staging area sehingga tidak ada selisih yang ditampilkan. Gunakan opsi berikut untuk melihat perubahan tersebut.',
      'By default, git diff compares only the working directory with the staging area. Once files have been added with git add, their changes are already in the staging area, so no difference is displayed. Use the following options to view them.',
    ),
    sections: [{ steps: [
      { text: L('Tampilkan perubahan yang sudah berada di staging area, dibandingkan dengan commit terakhir.', 'Display the changes already in the staging area, compared with the most recent commit.'), cmd: 'git diff --staged' },
      { text: L('Tampilkan seluruh perubahan, baik yang sudah maupun belum berada di staging area.', 'Display all changes, whether or not they are in the staging area.'), cmd: 'git diff HEAD' },
    ] }],
    notes: [
      L('Opsi --staged dan --cached bersinonim.', 'The --staged and --cached options are synonyms.'),
      L('Berkas baru yang belum dilacak (untracked) tidak muncul pada git diff; periksa dengan git status.', 'New files that are not yet tracked (untracked) do not appear in git diff; check with git status.'),
    ],
  },
  {
    id: 'revert-commit', group: 'undo', keywords: ['revert', 'undo', 'batal', 'commit', 'history'],
    q: L('Bagaimana membatalkan commit yang dibuat beberapa commit sebelumnya?', 'How can a commit made several commits earlier be undone?'),
    summary: L(
      'Perintah revert membuat commit baru yang membalikkan perubahan dari commit tertentu. Riwayat tidak ditulis ulang, sehingga cara ini aman digunakan pada cabang yang dibagikan.',
      'The revert command creates a new commit that reverses the changes of a specific commit. History is not rewritten, so this approach is safe to use on shared branches.',
    ),
    sections: [{ steps: [
      { text: L('Cari commit yang akan dibatalkan dan catat hash-nya.', 'Locate the commit to be undone and note its hash.'), cmd: 'git log --oneline' },
      { text: L('Batalkan commit tersebut.', 'Undo that commit.'), cmd: 'git revert <commit-hash>' },
      { text: L('Git membuka editor untuk pesan commit baru. Simpan pesan tersebut untuk menyelesaikan proses.', 'Git opens an editor for the new commit message. Save the message to complete the process.') },
    ] }],
    notes: [
      L('Untuk merge commit, tambahkan -m 1 agar induk pertama dipertahankan: git revert -m 1 <commit-hash>.', 'For a merge commit, add -m 1 so that the first parent is kept: git revert -m 1 <commit-hash>.'),
      L('Apabila terjadi konflik, selesaikan konflik tersebut lalu jalankan git revert --continue.', 'If a conflict occurs, resolve it and then run git revert --continue.'),
    ],
  },
  {
    id: 'restore-file', group: 'undo', keywords: ['restore', 'checkout', 'file', 'berkas', 'undo', 'discard', 'buang'],
    q: L('Bagaimana mengembalikan sebuah berkas ke versi sebelumnya?', 'How can a file be restored to an earlier version?'),
    summary: L(
      'Versi lama sebuah berkas dapat diambil dari commit sebelumnya tanpa menyalin isinya secara manual dan tanpa memengaruhi berkas lain.',
      'An earlier version of a file can be retrieved from a previous commit without copying its content manually and without affecting other files.',
    ),
    warn: L('Perubahan yang dibuang dengan git restore tidak dapat dipulihkan.', 'Changes discarded with git restore cannot be recovered.'),
    sections: [
      { title: L('Dari commit sebelumnya', 'From an earlier commit'), steps: [
        { text: L('Cari hash commit yang memuat versi berkas yang diinginkan.', 'Find the hash of the commit that contains the desired version of the file.'), cmd: 'git log --oneline -- path/to/file' },
        { text: L('Ambil versi berkas tersebut. Hasilnya masuk ke direktori kerja dan staging area.', 'Retrieve that version of the file. The result is placed in the working directory and the staging area.'), cmd: 'git checkout <commit-hash> -- path/to/file' },
        { text: L('Buat commit untuk menyimpan pengembalian tersebut.', 'Create a commit to record the restoration.'), cmd: 'git commit -m "<commit-message>"' },
      ] },
      { title: L('Perubahan yang belum di-commit', 'Uncommitted changes'), steps: [
        { text: L('Buang perubahan pada berkas dan kembalikan ke versi pada commit terakhir.', 'Discard the changes to the file and return it to the version in the latest commit.'), cmd: 'git restore path/to/file' },
      ] },
    ],
    notes: [L('Pada Git 2.23 atau lebih baru, git restore --source=<commit-hash> --staged --worktree -- path/to/file setara dengan perintah checkout pada langkah kedua di atas.', 'On Git 2.23 or later, git restore --source=<commit-hash> --staged --worktree -- path/to/file is equivalent to the checkout command in the second step above.')],
  },
  {
    id: 'reset-to-remote', group: 'recover', keywords: ['reset', 'remote', 'origin', 'clone', 'clean', 'fetch', 'sync', 'sama'],
    q: L('Bagaimana menyamakan repositori lokal dengan remote ketika kondisi lokal tidak dapat diperbaiki?', 'How can the local repository be aligned with the remote when the local state cannot be repaired?'),
    summary: L(
      'Terdapat dua pendekatan: mengatur ulang cabang lokal agar identik dengan remote, atau mengkloning ulang repositori. Keduanya membuang pekerjaan lokal yang belum di-push.',
      'There are two approaches: resetting the local branch to be identical to the remote, or cloning the repository again. Both discard local work that has not been pushed.',
    ),
    warn: L('Kedua metode bersifat destruktif: commit lokal yang belum di-push dan berkas yang tidak dilacak akan hilang. Pastikan tidak ada pekerjaan yang perlu disimpan.', 'Both methods are destructive: local commits that have not been pushed and untracked files will be lost. Ensure that no work needs to be preserved.'),
    sections: [
      { title: L('Metode 1: reset terhadap remote', 'Method 1: reset to the remote'), steps: [
        { text: L('Ambil kondisi terbaru dari remote.', 'Fetch the latest state from the remote.'), cmd: 'git fetch origin' },
        { text: L('Pindah ke cabang yang akan disamakan.', 'Switch to the branch to be aligned.'), cmd: 'git switch main' },
        { text: L('Samakan cabang lokal dengan remote.', 'Align the local branch with the remote.'), cmd: 'git reset --hard origin/main' },
        { text: L('Hapus berkas dan direktori yang tidak dilacak.', 'Remove untracked files and directories.'), cmd: 'git clean -d --force' },
      ] },
      { title: L('Metode 2: kloning ulang', 'Method 2: clone again'), steps: [
        { text: L('Keluar dari direktori repositori.', 'Leave the repository directory.'), cmd: 'cd ..' },
        { text: L('Hapus direktori repositori lokal.', 'Delete the local repository directory.'), cmd: 'rm -r <repository-dir>' },
        { text: L('Kloning ulang repositori dari remote, lalu masuk ke direktorinya.', 'Clone the repository from the remote again, then enter its directory.'), cmd: 'git clone <repository-url>\ncd <repository-dir>' },
      ] },
    ],
    notes: [
      L('Pada Metode 1, ulangi langkah 2 sampai 4 untuk setiap cabang yang bermasalah, dan ganti main dengan nama cabang yang sesuai.', 'In Method 1, repeat steps 2 to 4 for each affected branch, and replace main with the appropriate branch name.'),
      L('Sebelum menghapus berkas yang tidak dilacak, jalankan git clean -d --dry-run untuk melihat apa yang akan dihapus.', 'Before deleting untracked files, run git clean -d --dry-run to preview what will be removed.'),
      L('Sebagai pengaman, buat cabang cadangan terlebih dahulu dengan git branch <backup-branch>.', 'As a safeguard, first create a backup branch with git branch <backup-branch>.'),
      L('Pada Windows, hapus direktori dengan rmdir /s /q <repository-dir> atau melalui File Explorer.', 'On Windows, delete the directory with rmdir /s /q <repository-dir> or through File Explorer.'),
    ],
  },
];

export const ENTRIES: Entry[] = [...BASIC_ENTRIES, ...DANGIT_ENTRIES];
export const GROUP_ORDER: GroupId[] = ['setup', 'basic', 'branch', 'remote', 'stash', 'history', 'inspect', 'commit', 'undo', 'recover'];
export const BY_ID: ReadonlyMap<string, Entry> = new Map(ENTRIES.map((e) => [e.id, e]));
/** Seluruh perintah satu bagian jawaban, digabung per baris (untuk tombol "salin semua"). */
export const sectionCommands = (s: Section): string => s.steps.flatMap((st) => (st.cmd ? [st.cmd] : [])).join('\n');
