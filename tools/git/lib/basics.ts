// Entri dasar Git: konfigurasi, membuat dan menyalin repositori, status/add/commit/log, cabang, remote, stash, tag, rebase.
// Teks formal (tanpa kontraksi bahasa Inggris, tanpa kata tak baku); setiap perintah diuji dengan git asli di git.check.ts.
import { L, s, sc, type Entry } from './types';

const SHARED_WARN = L(
  'Jangan menulis ulang riwayat yang sudah di-push ke cabang bersama. Anggota tim lain dapat mengalami konflik dan kehilangan pekerjaan.',
  'Do not rewrite history that has already been pushed to a shared branch. Other team members may face conflicts and lose work.',
);

export const BASIC_ENTRIES: Entry[] = [
  // ---------------- Memulai ----------------
  {
    id: 'config-identity', group: 'setup', keywords: ['config', 'user', 'name', 'email', 'identity', 'nama', 'pengaturan', 'setup', 'awal'],
    q: L('Bagaimana mengatur nama dan email yang tercatat pada setiap commit?', 'How can the name and email recorded in every commit be configured?'),
    summary: L('Git mencantumkan nama dan alamat email penulis pada setiap commit. Keduanya perlu diatur satu kali pada setiap komputer sebelum commit pertama dibuat.', 'Git attaches the author name and email address to every commit. Both need to be set once on each computer before the first commit is made.'),
    sections: [{ steps: [
      s('Atur nama pengguna.', 'Set the user name.', 'git config --global user.name "<your-name>"'),
      s('Atur alamat email.', 'Set the email address.', 'git config --global user.email "<your-email>"'),
      s('Opsional: tetapkan nama cabang awal untuk repositori baru.', 'Optional: set the initial branch name for new repositories.', 'git config --global init.defaultBranch main'),
      s('Periksa nilai yang tersimpan.', 'Check the stored values.', 'git config --global --list'),
    ] }],
    notes: [
      L('Hilangkan opsi --global agar pengaturan hanya berlaku pada repositori saat ini, misalnya bila akun kerja dan akun pribadi berbeda.', 'Omit the --global option so the setting applies only to the current repository, for example when work and personal accounts differ.'),
      L('Gunakan email yang sama dengan akun GitHub atau GitLab agar commit terhubung ke profil Anda.', 'Use the same email as the GitHub or GitLab account so commits are linked to the profile.'),
    ],
  },
  {
    id: 'ssh-key-setup', group: 'setup', keywords: ['ssh', 'key', 'kunci', 'github', 'gitlab', 'ed25519', 'keygen', 'agent', 'authentication', 'autentikasi', 'password', 'kata sandi', 'git@'],
    q: L('Bagaimana menyiapkan SSH key untuk GitHub atau GitLab?', 'How can an SSH key be set up for GitHub or GitLab?'),
    summary: L('SSH key memungkinkan push dan pull tanpa mengetik kata sandi akun. Pasangan kunci terdiri dari kunci privat yang tetap berada di komputer dan kunci publik (berekstensi .pub) yang didaftarkan pada GitHub atau GitLab.', 'An SSH key allows push and pull without typing the account password. A key pair consists of a private key that stays on the computer and a public key (with the .pub extension) that is registered on GitHub or GitLab.'),
    warn: L('Jangan pernah membagikan kunci privat (berkas tanpa ekstensi .pub). Hanya isi berkas .pub yang boleh disalin ke GitHub atau GitLab.', 'Never share the private key (the file without the .pub extension). Only the content of the .pub file may be copied to GitHub or GitLab.'),
    sections: [
      { title: L('Membuat kunci', 'Creating the key'), steps: [
        s('Buat pasangan kunci ed25519. Tekan Enter untuk menerima lokasi bawaan, dan sebaiknya isi passphrase.', 'Create an ed25519 key pair. Press Enter to accept the default location, and setting a passphrase is recommended.', 'ssh-keygen -t ed25519 -C "<your-email>"'),
        s('Jalankan ssh-agent dan daftarkan kunci agar passphrase tidak diminta berulang kali.', 'Start ssh-agent and add the key so the passphrase is not requested repeatedly.', 'eval "$(ssh-agent -s)"\nssh-add ~/.ssh/id_ed25519'),
        s('Tampilkan kunci publik, lalu salin seluruh isinya (satu baris yang diawali ssh-ed25519).', 'Display the public key, then copy its entire content (a single line starting with ssh-ed25519).', 'cat ~/.ssh/id_ed25519.pub'),
      ] },
      { title: L('Menguji koneksi', 'Testing the connection'), steps: [
        s('Uji ke GitHub. Pada koneksi pertama, periksa sidik jari host lalu ketik yes.', 'Test against GitHub. On the first connection, verify the host fingerprint and then type yes.', 'ssh -T git@github.com'),
        s('Uji ke GitLab.', 'Test against GitLab.', 'ssh -T git@gitlab.com'),
      ] },
      { title: L('Memakai alamat SSH', 'Using the SSH address'), steps: [
        s('Kloning dengan alamat SSH, yang berbentuk git@host:pengguna/repositori.git.', 'Clone with the SSH address, which has the form git@host:user/repository.git.', 'git clone git@github.com:<username>/<repository-name>.git'),
        s('Untuk repositori yang sebelumnya dikloning lewat HTTPS, ganti alamat remote-nya.', 'For a repository that was cloned over HTTPS before, change its remote address.', 'git remote set-url origin git@github.com:<username>/<repository-name>.git\ngit remote -v'),
      ] },
    ],
    notes: [
      L('Mendaftarkan kunci publik pada GitHub: Settings, SSH and GPG keys, New SSH key, lalu tempel isi berkas .pub. Pada GitLab: Preferences, SSH Keys, Add new key.', 'Registering the public key on GitHub: Settings, SSH and GPG keys, New SSH key, then paste the content of the .pub file. On GitLab: Preferences, SSH Keys, Add new key.'),
      L('Pada koneksi pertama, bandingkan sidik jari yang ditampilkan dengan yang tercantum di dokumentasi resmi GitHub atau GitLab sebelum mengetik yes.', 'On the first connection, compare the displayed fingerprint with the one listed in the official GitHub or GitLab documentation before typing yes.'),
      L('Untuk menyalin kunci publik: pada macOS gunakan pbcopy < ~/.ssh/id_ed25519.pub, pada Linux gunakan xclip -selection clipboard < ~/.ssh/id_ed25519.pub, dan pada Windows PowerShell gunakan Get-Content ~/.ssh/id_ed25519.pub | Set-Clipboard.', 'To copy the public key: on macOS use pbcopy < ~/.ssh/id_ed25519.pub, on Linux use xclip -selection clipboard < ~/.ssh/id_ed25519.pub, and on Windows PowerShell use Get-Content ~/.ssh/id_ed25519.pub | Set-Clipboard.'),
      L('Pada sistem lama yang belum mendukung ed25519, gunakan ssh-keygen -t rsa -b 4096 -C "email".', 'On older systems that do not support ed25519, use ssh-keygen -t rsa -b 4096 -C "email".'),
    ],
  },
  {
    id: 'ssh-multi-account', group: 'setup', keywords: ['ssh', 'multiple', 'multi', 'account', 'akun', 'banyak', 'beberapa', 'work', 'kerja', 'personal', 'pribadi', 'config', 'host', 'alias', 'identityfile', 'includeif', 'github', 'gitlab'],
    q: L('Bagaimana memakai beberapa akun GitHub atau GitLab pada satu komputer dengan SSH?', 'How can several GitHub or GitLab accounts be used on one computer with SSH?'),
    summary: L('Satu kunci SSH hanya dapat didaftarkan pada satu akun di layanan yang sama. Untuk beberapa akun, buat satu kunci per akun, lalu pasangkan melalui alias host pada ~/.ssh/config. Alamat remote memakai alias tersebut sebagai pengganti nama host asli.', 'One SSH key can be registered on only one account of the same service. For several accounts, create one key per account and bind them through host aliases in ~/.ssh/config. The remote address uses that alias instead of the real host name.'),
    sections: [
      { title: L('1. Membuat satu kunci untuk setiap akun', '1. Creating one key per account'), steps: [
        s('Akun pribadi di GitHub.', 'Personal account on GitHub.', 'ssh-keygen -t ed25519 -C "<personal-email>" -f ~/.ssh/id_ed25519_github_personal'),
        s('Akun kerja di GitHub.', 'Work account on GitHub.', 'ssh-keygen -t ed25519 -C "<work-email>" -f ~/.ssh/id_ed25519_github_work'),
        s('Akun kerja di GitLab.', 'Work account on GitLab.', 'ssh-keygen -t ed25519 -C "<work-email>" -f ~/.ssh/id_ed25519_gitlab_work'),
        s('Tampilkan setiap kunci publik, lalu daftarkan pada akun yang sesuai.', 'Display each public key, then register it on the matching account.', 'cat ~/.ssh/id_ed25519_github_personal.pub\ncat ~/.ssh/id_ed25519_github_work.pub\ncat ~/.ssh/id_ed25519_gitlab_work.pub'),
      ] },
      { title: L('2. Menyusun ~/.ssh/config', '2. Writing ~/.ssh/config'), steps: [
        sc('Buka atau buat berkas ~/.ssh/config, lalu isi dengan alias berikut. Nama alias bebas. IdentitiesOnly mencegah SSH menawarkan kunci lain yang dapat memilih akun yang salah.', 'Open or create the ~/.ssh/config file and fill it with the aliases below. The alias names are arbitrary. IdentitiesOnly prevents SSH from offering other keys that could select the wrong account.',
          'Host github-personal\n  HostName github.com\n  User git\n  IdentityFile ~/.ssh/id_ed25519_github_personal\n  IdentitiesOnly yes\n\nHost github-work\n  HostName github.com\n  User git\n  IdentityFile ~/.ssh/id_ed25519_github_work\n  IdentitiesOnly yes\n\nHost gitlab-work\n  HostName gitlab.com\n  User git\n  IdentityFile ~/.ssh/id_ed25519_gitlab_work\n  IdentitiesOnly yes'),
        s('Batasi izin berkas konfigurasi agar hanya dapat dibaca pemilik.', 'Restrict the configuration file so only the owner can read it.', 'chmod 600 ~/.ssh/config'),
      ] },
      { title: L('3. Menguji setiap alias', '3. Testing each alias'), steps: [
        s('Setiap uji harus menyebut nama akun yang benar. GitHub membalas dengan sapaan yang memuat nama pengguna, sedangkan GitLab membalas dengan Welcome to GitLab diikuti @nama.', 'Each test must name the correct account. GitHub replies with a greeting that contains the user name, whereas GitLab replies with Welcome to GitLab followed by @name.', 'ssh -T git@github-personal\nssh -T git@github-work\nssh -T git@gitlab-work'),
        s('Lihat konfigurasi akhir yang dipakai sebuah alias tanpa menyambung ke server.', 'View the final configuration used for an alias without connecting to the server.', 'ssh -G github-work'),
      ] },
      { title: L('4. Memakai alias pada remote', '4. Using the alias in remotes'), steps: [
        s('Kloning dengan alias sebagai pengganti github.com. Nama pengguna dan repositori tetap yang asli.', 'Clone with the alias instead of github.com. The user and repository names stay the real ones.', 'git clone git@github-work:<username>/<repository-name>.git'),
        s('Atau ubah remote pada repositori yang sudah ada.', 'Or change the remote of an existing repository.', 'git remote set-url origin git@github-work:<username>/<repository-name>.git\ngit remote -v'),
      ] },
      { title: L('5. Menyesuaikan identitas commit dengan akun', '5. Matching the commit identity to the account'), steps: [
        s('Atur nama dan email hanya untuk repositori ini (tanpa opsi --global) agar commit memakai email akun yang benar.', 'Set the name and email for this repository only (without the --global option) so commits use the correct account email.', 'git config user.name "<your-name>"\ngit config user.email "<work-email>"'),
        s('Periksa nilai yang berlaku.', 'Check the effective values.', 'git config --get user.email'),
      ] },
      { title: L('6. Opsional: identitas otomatis per direktori', '6. Optional: automatic identity per directory'), steps: [
        sc('Simpan repositori kerja di ~/work/. Tambahkan pada ~/.gitconfig identitas pribadi sebagai bawaan, dan aturan yang memuat berkas lain untuk direktori kerja.', 'Keep work repositories in ~/work/. In ~/.gitconfig, add the personal identity as the default plus a rule that loads another file for the work directory.',
          '[user]\n  name = <your-name>\n  email = <personal-email>\n\n[includeIf "gitdir:~/work/"]\n  path = ~/.gitconfig-work'),
        sc('Buat berkas ~/.gitconfig-work yang menimpa email untuk direktori kerja.', 'Create the ~/.gitconfig-work file that overrides the email for the work directory.', '[user]\n  email = <work-email>'),
        s('Dari dalam repositori di ~/work/, periksa email yang berlaku beserta sumbernya.', 'From inside a repository under ~/work/, check the effective email and its source.', 'git config --show-origin --get user.email'),
      ] },
    ],
    notes: [
      L('GitHub menolak kunci yang sama didaftarkan pada dua akun (pesan: Key is already in use). Karena itu setiap akun memerlukan kunci sendiri.', 'GitHub rejects the same key being registered on two accounts (message: Key is already in use). Therefore each account needs its own key.'),
      L('Untuk GitLab yang dihosting sendiri, ganti HostName dengan nama domain server tersebut.', 'For a self-hosted GitLab, replace HostName with the domain name of that server.'),
      L('Bila kunci memakai passphrase, ssh-add ~/.ssh/id_ed25519_github_work memuatnya ke agent sehingga passphrase tidak diminta berulang kali.', 'If a key has a passphrase, ssh-add ~/.ssh/id_ed25519_github_work loads it into the agent so the passphrase is not requested repeatedly.'),
      L('Remote yang masih memakai git@github.com akan selalu memakai kunci bawaan. Pastikan remote memakai alias (git@github-work:...).', 'A remote that still uses git@github.com always uses the default key. Make sure the remote uses the alias (git@github-work:...).'),
    ],
  },
  {
    id: 'ssh-troubleshoot', group: 'setup', keywords: ['ssh', 'permission denied', 'publickey', 'denied', 'ditolak', 'gagal', 'error', 'verbose', 'port 443', 'known_hosts', 'host key', 'chmod', 'agent', 'ssh-add', 'timeout'],
    q: L('Bagaimana mengatasi Permission denied (publickey) atau koneksi SSH yang gagal?', 'How can Permission denied (publickey) or a failing SSH connection be fixed?'),
    summary: L('Pesan ini berarti server tidak menerima kunci yang ditawarkan. Penyebab yang umum adalah kunci belum didaftarkan, kunci yang salah ikut ditawarkan, izin berkas terlalu longgar, atau remote masih memakai alamat HTTPS.', 'This message means the server did not accept the offered key. Common causes are a key that was not registered, a wrong key being offered, file permissions that are too open, or a remote that still uses an HTTPS address.'),
    warn: L('Perintah ssh-keygen -R hanya boleh dijalankan setelah sidik jari host yang baru diverifikasi dari dokumentasi resmi layanan. Peringatan perubahan host dapat menandakan serangan.', 'Run ssh-keygen -R only after the new host fingerprint has been verified against the official documentation of the service. A host change warning can indicate an attack.'),
    sections: [
      { title: L('Diagnosis', 'Diagnosis'), steps: [
        s('Jalankan dengan mode verbose. Cari baris Offering public key (kunci yang ditawarkan) dan Authenticated to (berhasil).', 'Run in verbose mode. Look for the lines Offering public key (keys offered) and Authenticated to (success).', 'ssh -vT git@github.com'),
        s('Lihat kunci yang sedang dimuat pada ssh-agent.', 'List the keys currently loaded in ssh-agent.', 'ssh-add -l'),
        s('Periksa bentuk alamat remote. Alamat SSH berbentuk git@host:pengguna/repositori.git, sedangkan https:// tidak memakai kunci SSH.', 'Check the form of the remote address. An SSH address looks like git@host:user/repository.git, whereas https:// does not use SSH keys.', 'git remote -v'),
        s('Lihat konfigurasi akhir yang dipakai SSH untuk sebuah host tanpa menyambung.', 'View the final configuration SSH uses for a host without connecting.', 'ssh -G github.com'),
      ] },
      { title: L('Perbaikan umum', 'Common fixes'), steps: [
        s('Perbaiki izin berkas. SSH menolak kunci privat yang dapat dibaca pengguna lain.', 'Fix the file permissions. SSH rejects a private key that other users can read.', 'chmod 700 ~/.ssh\nchmod 600 ~/.ssh/id_ed25519'),
        s('Muat ulang kunci ke agent.', 'Reload the key into the agent.', 'ssh-add ~/.ssh/id_ed25519'),
        s('Bila muncul REMOTE HOST IDENTIFICATION HAS CHANGED dan perubahan tersebut sudah dipastikan sah, hapus entri host lama dari known_hosts.', 'If REMOTE HOST IDENTIFICATION HAS CHANGED appears and the change has been confirmed as legitimate, remove the old host entry from known_hosts.', 'ssh-keygen -R github.com'),
      ] },
      { title: L('Port 22 diblokir oleh jaringan', 'Port 22 blocked by the network'), steps: [
        sc('Gunakan SSH melalui port 443. Tambahkan pada ~/.ssh/config.', 'Use SSH over port 443. Add the following to ~/.ssh/config.', 'Host github.com\n  HostName ssh.github.com\n  Port 443\n  User git\n\nHost gitlab.com\n  HostName altssh.gitlab.com\n  Port 443\n  User git'),
        s('Uji kembali koneksinya.', 'Test the connection again.', 'ssh -T git@github.com'),
      ] },
    ],
    notes: [
      L('Pada akun ganda, pastikan remote memakai alias dari ~/.ssh/config dan IdentitiesOnly yes terpasang; kegagalan yang tampak seperti akun salah biasanya berarti kunci lain ikut ditawarkan.', 'With multiple accounts, make sure the remote uses the alias from ~/.ssh/config and that IdentitiesOnly yes is set; a failure that looks like the wrong account usually means another key was offered.'),
    ],
  },
  {
    id: 'init-repo', group: 'setup', keywords: ['init', 'new', 'repository', 'repo', 'baru', 'buat', 'mulai', 'first commit'],
    q: L('Bagaimana membuat repositori Git baru pada proyek yang sudah ada?', 'How can a new Git repository be created for an existing project?'),
    summary: L('Perintah init membuat direktori tersembunyi .git yang menyimpan seluruh riwayat. Setelah itu berkas dapat ditambahkan dan di-commit.', 'The init command creates a hidden .git directory that stores the entire history. After that, files can be added and committed.'),
    sections: [{ steps: [
      s('Masuk ke direktori proyek.', 'Enter the project directory.', 'cd <directory-name>'),
      s('Inisialisasi repositori.', 'Initialize the repository.', 'git init'),
      s('Tambahkan seluruh berkas ke staging area.', 'Add all files to the staging area.', 'git add .'),
      s('Buat commit pertama.', 'Create the first commit.', 'git commit -m "<commit-message>"'),
    ] }],
    notes: [L('Gunakan git init -b main untuk menentukan nama cabang awal secara langsung (Git 2.28 ke atas).', 'Use git init -b main to choose the initial branch name directly (Git 2.28 and later).')],
  },
  {
    id: 'clone-repo', group: 'setup', keywords: ['clone', 'kloning', 'download', 'unduh', 'copy', 'depth', 'shallow'],
    q: L('Bagaimana mengunduh repositori yang sudah ada (kloning)?', 'How can an existing repository be downloaded (cloned)?'),
    summary: L('Kloning menyalin seluruh repositori beserta riwayatnya dari remote ke komputer lokal dan menyiapkan remote bernama origin.', 'Cloning copies an entire repository with its history from a remote to the local computer and sets up a remote named origin.'),
    sections: [
      { steps: [
        s('Kloning repositori.', 'Clone the repository.', 'git clone <repository-url>'),
        s('Masuk ke direktori hasil kloning.', 'Enter the cloned directory.', 'cd <repository-dir>'),
      ] },
      { title: L('Variasi', 'Variations'), steps: [
        s('Hanya mengambil commit terbaru agar unduhan lebih kecil.', 'Fetch only the latest commit to keep the download small.', 'git clone --depth 1 <repository-url>'),
        s('Langsung memakai cabang tertentu.', 'Check out a specific branch directly.', 'git clone -b <branch-name> <repository-url>'),
      ] },
    ],
  },

  // ---------------- Dasar ----------------
  {
    id: 'check-status', group: 'basic', keywords: ['status', 'changed', 'modified', 'untracked', 'berubah', 'cek', 'lihat'],
    q: L('Bagaimana melihat berkas apa saja yang berubah?', 'How can the changed files be listed?'),
    summary: L('Perintah status menampilkan cabang aktif, berkas yang sudah masuk staging area, berkas yang diubah tetapi belum di-add, dan berkas yang belum dilacak.', 'The status command shows the active branch, files already in the staging area, files modified but not yet added, and untracked files.'),
    sections: [{ steps: [
      s('Tampilan lengkap dengan petunjuk langkah berikutnya.', 'Full view with hints for the next step.', 'git status'),
      s('Tampilan ringkas satu baris per berkas.', 'Short view with one line per file.', 'git status -sb'),
    ] }],
    notes: [L('Pada tampilan ringkas, M berarti diubah, A ditambahkan, D dihapus, dan ?? tidak dilacak. Kolom pertama menunjukkan staging area, kolom kedua direktori kerja.', 'In the short view, M means modified, A added, D deleted, and ?? untracked. The first column shows the staging area and the second shows the working directory.')],
  },
  {
    id: 'stage-changes', group: 'basic', keywords: ['add', 'stage', 'staging', 'unstage', 'index', 'tambah', 'pilih'],
    q: L('Bagaimana memilih perubahan yang akan masuk ke commit berikutnya?', 'How can the changes for the next commit be selected?'),
    summary: L('Perubahan harus ditambahkan ke staging area terlebih dahulu. Dengan cara ini, satu commit hanya memuat perubahan yang memang berkaitan.', 'Changes must be added to the staging area first. This way a commit contains only the changes that belong together.'),
    sections: [
      { steps: [
        s('Tambahkan satu berkas.', 'Add a single file.', 'git add <file-name>'),
        s('Tambahkan semua perubahan pada direktori saat ini beserta subdirektorinya.', 'Add all changes in the current directory and its subdirectories.', 'git add .'),
        s('Pilih potongan perubahan satu per satu secara interaktif.', 'Choose individual hunks of change interactively.', 'git add -p'),
      ] },
      { title: L('Mengeluarkan berkas dari staging area', 'Removing a file from the staging area'), steps: [
        s('Berkas kembali menjadi perubahan yang belum di-add; isinya tidak berubah.', 'The file returns to being an unstaged change; its content is unchanged.', 'git restore --staged <file-name>'),
      ] },
    ],
  },
  {
    id: 'make-commit', group: 'basic', keywords: ['commit', 'message', 'pesan', 'simpan', 'save', 'am'],
    q: L('Bagaimana membuat commit?', 'How can a commit be created?'),
    summary: L('Commit merekam isi staging area sebagai satu titik riwayat beserta pesannya. Pesan yang baik singkat dan menjelaskan tujuan perubahan.', 'A commit records the contents of the staging area as one point in history together with its message. A good message is short and explains the purpose of the change.'),
    sections: [{ steps: [
      s('Commit dengan pesan satu baris.', 'Commit with a one-line message.', 'git commit -m "<commit-message>"'),
      s('Tambahkan semua berkas yang sudah dilacak lalu commit sekaligus. Berkas baru tetap harus di-add terlebih dahulu.', 'Stage all tracked files and commit in one step. New files must still be added first.', 'git commit -am "<commit-message>"'),
      s('Tanpa opsi -m, Git membuka editor untuk menulis pesan yang lebih panjang.', 'Without the -m option, Git opens an editor for a longer message.', 'git commit'),
    ] }],
  },
  {
    id: 'view-log', group: 'basic', keywords: ['log', 'history', 'riwayat', 'oneline', 'graph', 'author', 'list commit'],
    q: L('Bagaimana melihat riwayat commit?', 'How can the commit history be viewed?'),
    summary: L('Perintah log menampilkan commit dari yang terbaru. Beberapa opsi membuat keluarannya lebih ringkas atau memperlihatkan percabangan.', 'The log command lists commits starting from the newest. Several options make the output shorter or reveal branching.'),
    sections: [{ steps: [
      s('Satu baris per commit.', 'One line per commit.', 'git log --oneline'),
      s('Grafik percabangan untuk seluruh cabang.', 'Branch graph for all branches.', 'git log --oneline --graph --decorate --all'),
      s('Batasi jumlah commit yang ditampilkan.', 'Limit the number of commits shown.', 'git log -n 5'),
      s('Filter berdasarkan penulis.', 'Filter by author.', 'git log --author="<your-name>"'),
      s('Riwayat beserta perubahan pada satu berkas.', 'History with the changes of a single file.', 'git log -p -- <file-name>'),
    ] }],
    notes: [L('Tekan q untuk keluar dari tampilan halaman.', 'Press q to leave the pager.')],
  },
  {
    id: 'view-changes', group: 'basic', keywords: ['diff', 'changes', 'compare', 'bandingkan', 'perubahan', 'stat'],
    q: L('Bagaimana melihat isi perubahan sebelum commit?', 'How can the content of changes be reviewed before committing?'),
    summary: L('Perintah diff menampilkan baris yang ditambah dan dihapus. Tanpa opsi, yang dibandingkan adalah direktori kerja dengan staging area.', 'The diff command shows added and removed lines. Without options, it compares the working directory with the staging area.'),
    sections: [{ steps: [
      s('Perubahan yang belum di-add.', 'Changes that have not been added.', 'git diff'),
      s('Perubahan yang sudah di-add dan akan masuk ke commit berikutnya.', 'Changes that have been added and will go into the next commit.', 'git diff --staged'),
      s('Ringkasan jumlah baris per berkas.', 'Summary of line counts per file.', 'git diff --stat'),
      s('Bandingkan cabang utama dengan cabang lain.', 'Compare the main branch with another branch.', 'git diff main..<branch-name>'),
    ] }],
    notes: [L('Jika git diff kosong padahal berkas berubah, kemungkinan perubahan sudah berada di staging area; gunakan git diff --staged.', 'If git diff is empty although files changed, the changes are probably already in the staging area; use git diff --staged.')],
  },
  {
    id: 'show-commit', group: 'basic', keywords: ['show', 'commit', 'detail', 'hash', 'isi', 'content'],
    q: L('Bagaimana melihat isi satu commit?', 'How can the content of a single commit be viewed?'),
    summary: L('Perintah show menampilkan pesan, penulis, dan perubahan dari commit tertentu. Hash commit dapat dilihat dengan git log --oneline.', 'The show command displays the message, author, and changes of a specific commit. Commit hashes can be found with git log --oneline.'),
    sections: [{ steps: [
      s('Tampilkan commit beserta perubahannya.', 'Display the commit with its changes.', 'git show <commit-hash>'),
      s('Hanya daftar berkas yang berubah.', 'Only the list of changed files.', 'git show --stat <commit-hash>'),
      s('Tampilkan isi satu berkas pada commit tersebut.', 'Display the content of one file as of that commit.', 'git show <commit-hash>:<file-name>'),
    ] }],
  },
  {
    id: 'remove-file', group: 'basic', keywords: ['rm', 'mv', 'delete', 'hapus', 'rename', 'ganti nama', 'move', 'pindah'],
    q: L('Bagaimana menghapus atau mengganti nama berkas yang sudah dilacak Git?', 'How can a tracked file be deleted or renamed?'),
    summary: L('Dengan git rm dan git mv, penghapusan atau perubahan nama langsung dicatat di staging area sehingga siap di-commit.', 'With git rm and git mv, the deletion or rename is recorded in the staging area right away and is ready to be committed.'),
    warn: L('git rm juga menghapus berkas dari direktori kerja. Bila hanya ingin berhenti melacak berkas, gunakan git rm --cached.', 'git rm also deletes the file from the working directory. To stop tracking a file only, use git rm --cached.'),
    sections: [
      { title: L('Menghapus berkas', 'Deleting a file'), steps: [
        s('Hapus berkas dan catat penghapusannya.', 'Delete the file and record the deletion.', 'git rm <file-name>'),
        s('Commit penghapusan tersebut.', 'Commit the deletion.', 'git commit -m "<commit-message>"'),
      ] },
      { title: L('Mengganti nama atau memindahkan berkas', 'Renaming or moving a file'), steps: [
        s('Ganti nama berkas dan catat perubahannya.', 'Rename the file and record the change.', 'git mv <old-file-name> <new-file-name>'),
        s('Commit perubahan nama tersebut.', 'Commit the rename.', 'git commit -m "<commit-message>"'),
      ] },
    ],
  },
  {
    id: 'ignore-tracked', group: 'basic', keywords: ['gitignore', 'ignore', 'untrack', 'cached', 'tracked', 'abaikan', 'berhenti melacak'],
    q: L('Bagaimana berhenti melacak berkas yang sudah terlanjur di-commit padahal sudah ada di .gitignore?', 'How can a file that was already committed be untracked although it is listed in .gitignore?'),
    summary: L('Aturan .gitignore hanya berlaku untuk berkas yang belum dilacak. Berkas yang sudah di-commit harus dikeluarkan dari pelacakan, sedangkan salinannya pada disk tetap ada.', 'The .gitignore rules apply only to files that are not yet tracked. A file that was already committed must be removed from tracking, while its copy on disk remains.'),
    warn: L('Berkas tetap ada di riwayat lama. Jika berisi rahasia seperti kata sandi atau token, ganti rahasia tersebut karena sudah terlanjur tersimpan.', 'The file remains in the older history. If it contains secrets such as passwords or tokens, rotate them because they were already stored.'),
    sections: [{ steps: [
      s('Pastikan aturan pada .gitignore sudah ditulis, lalu keluarkan berkas dari pelacakan.', 'Make sure the rule is already written in .gitignore, then remove the file from tracking.', 'git rm --cached <file-name>'),
      s('Untuk satu direktori beserta isinya, tambahkan opsi -r.', 'For a whole directory and its contents, add the -r option.', 'git rm -r --cached <directory-name>'),
      s('Commit perubahan tersebut.', 'Commit the change.', 'git commit -m "<commit-message>"'),
      s('Periksa aturan mana yang mengabaikan sebuah berkas.', 'Check which rule ignores a file.', 'git check-ignore -v <file-name>'),
    ] }],
    notes: [L('Gunakan tool Generator .gitignore untuk menyusun isi .gitignore sesuai bahasa dan framework.', 'Use the Generator .gitignore tool to compose the .gitignore content for a language and framework.')],
  },

  // ---------------- Cabang ----------------
  {
    id: 'switch-branch', group: 'branch', keywords: ['branch', 'switch', 'checkout', 'cabang', 'pindah', 'create', 'buat'],
    q: L('Bagaimana membuat cabang baru dan berpindah antar cabang?', 'How can a new branch be created and how can one move between branches?'),
    summary: L('Cabang memungkinkan pekerjaan berjalan terpisah dari cabang utama. Membuat cabang sangat murah karena hanya berupa penunjuk ke sebuah commit.', 'Branches let work proceed separately from the main branch. Creating a branch is very cheap because it is only a pointer to a commit.'),
    sections: [{ steps: [
      s('Tampilkan daftar cabang lokal; cabang aktif ditandai bintang.', 'List the local branches; the active branch is marked with an asterisk.', 'git branch'),
      s('Buat cabang baru dan langsung berpindah ke sana.', 'Create a new branch and switch to it immediately.', 'git switch -c <new-branch-name>'),
      s('Pindah ke cabang yang sudah ada.', 'Switch to an existing branch.', 'git switch <branch-name>'),
      s('Kembali ke cabang yang dipakai sebelumnya.', 'Return to the previously used branch.', 'git switch -'),
    ] }],
    notes: [L('Perintah git switch tersedia sejak Git 2.23. Pada versi lebih lama gunakan git checkout -b <nama> dan git checkout <nama>.', 'The git switch command is available since Git 2.23. On older versions use git checkout -b <name> and git checkout <name>.')],
  },
  {
    id: 'delete-branch', group: 'branch', keywords: ['branch', 'delete', 'rename', 'hapus', 'ganti nama', 'list', 'daftar', 'merged'],
    q: L('Bagaimana melihat, mengganti nama, dan menghapus cabang?', 'How can branches be listed, renamed, and deleted?'),
    summary: L('Cabang yang sudah selesai sebaiknya dihapus agar daftar tetap rapi. Git menolak menghapus cabang yang belum digabung, kecuali dipaksa.', 'Finished branches should be deleted to keep the list tidy. Git refuses to delete a branch that has not been merged unless forced.'),
    warn: L('Opsi -D menghapus cabang beserta commit yang belum digabung. Commit tersebut hanya dapat dipulihkan melalui reflog.', 'The -D option deletes a branch together with commits that have not been merged. Those commits can then only be recovered through the reflog.'),
    sections: [{ steps: [
      s('Tampilkan semua cabang, termasuk cabang remote.', 'List all branches, including remote branches.', 'git branch -a'),
      s('Ganti nama cabang yang sedang aktif.', 'Rename the active branch.', 'git branch -m <new-branch-name>'),
      s('Hapus cabang yang sudah digabung.', 'Delete a branch that has been merged.', 'git branch -d <branch-name>'),
      s('Hapus cabang secara paksa walaupun belum digabung.', 'Force delete a branch even if it has not been merged.', 'git branch -D <branch-name>'),
    ] }],
  },
  {
    id: 'merge-branch', group: 'branch', keywords: ['merge', 'gabung', 'conflict', 'konflik', 'abort', 'resolve'],
    q: L('Bagaimana menggabungkan cabang dan menangani konflik?', 'How can a branch be merged and how are conflicts handled?'),
    summary: L('Merge membawa commit dari satu cabang ke cabang aktif. Konflik terjadi bila kedua cabang mengubah baris yang sama; konflik harus diselesaikan secara manual.', 'A merge brings commits from one branch into the active branch. A conflict occurs when both branches changed the same lines; conflicts must be resolved manually.'),
    sections: [
      { title: L('Menggabungkan', 'Merging'), steps: [
        s('Pindah ke cabang tujuan, misalnya cabang utama.', 'Switch to the target branch, for example the main branch.', 'git switch main'),
        s('Gabungkan cabang sumber ke cabang aktif.', 'Merge the source branch into the active branch.', 'git merge <branch-name>'),
      ] },
      { title: L('Jika terjadi konflik', 'If a conflict occurs'), steps: [
        s('Lihat berkas yang berkonflik (ditandai both modified).', 'See the conflicting files (marked both modified).', 'git status'),
        s('Buka setiap berkas tersebut, pilih isi yang benar, dan hapus penanda <<<<<<<, =======, serta >>>>>>>.', 'Open each of those files, choose the correct content, and remove the <<<<<<<, =======, and >>>>>>> markers.'),
        s('Tandai berkas sebagai selesai.', 'Mark the file as resolved.', 'git add <file-name>'),
        s('Selesaikan merge dengan membuat commit.', 'Finish the merge by creating the commit.', 'git commit'),
        s('Atau batalkan merge dan kembali ke kondisi sebelumnya.', 'Or cancel the merge and return to the previous state.', 'git merge --abort'),
      ] },
    ],
  },

  // ---------------- Remote ----------------
  {
    id: 'add-remote', group: 'remote', keywords: ['remote', 'origin', 'github', 'gitlab', 'add', 'url', 'set-url', 'hubungkan'],
    q: L('Bagaimana menghubungkan repositori lokal ke remote seperti GitHub atau GitLab?', 'How can a local repository be connected to a remote such as GitHub or GitLab?'),
    summary: L('Remote adalah alamat repositori di server. Nama origin lazim dipakai untuk remote utama. Repositori kosong perlu dibuat terlebih dahulu pada layanan tersebut.', 'A remote is the address of a repository on a server. The name origin is conventionally used for the main remote. An empty repository must first be created on that service.'),
    sections: [
      { steps: [
        s('Daftarkan remote bernama origin.', 'Register a remote named origin.', 'git remote add origin <repository-url>'),
        s('Periksa daftar remote.', 'Check the list of remotes.', 'git remote -v'),
        s('Kirim cabang utama dan simpan hubungannya (upstream).', 'Push the main branch and store the tracking relationship (upstream).', 'git push -u origin main'),
      ] },
      { title: L('Mengganti alamat remote', 'Changing the remote address'), steps: [
        s('Ubah alamat origin, misalnya dari HTTPS ke SSH.', 'Change the address of origin, for example from HTTPS to SSH.', 'git remote set-url origin <repository-url>'),
      ] },
    ],
  },
  {
    id: 'push-changes', group: 'remote', keywords: ['push', 'upload', 'kirim', 'upstream', 'rejected', 'ditolak'],
    q: L('Bagaimana mengirim commit ke remote?', 'How can commits be sent to the remote?'),
    summary: L('Push mengunggah commit lokal ke remote. Pengiriman pertama sebuah cabang baru perlu menetapkan upstream agar perintah berikutnya cukup git push.', 'Push uploads local commits to the remote. The first push of a new branch needs to set the upstream so later pushes only require git push.'),
    sections: [{ steps: [
      s('Kirim cabang aktif ke upstream-nya.', 'Push the active branch to its upstream.', 'git push'),
      s('Pengiriman pertama untuk cabang baru: kirim dan tetapkan upstream.', 'First push of a new branch: push and set the upstream.', 'git push -u origin <branch-name>'),
    ] }],
    notes: [
      L('Jika push ditolak (rejected) karena remote memiliki commit baru, jalankan git pull terlebih dahulu, selesaikan konflik bila ada, lalu push kembali.', 'If the push is rejected because the remote has new commits, run git pull first, resolve any conflicts, and push again.'),
      L('Setelah riwayat ditulis ulang (rebase atau amend) pada cabang pribadi, gunakan git push --force-with-lease, bukan --force, agar pekerjaan orang lain tidak tertimpa.', 'After history has been rewritten (rebase or amend) on a personal branch, use git push --force-with-lease rather than --force so that work by others is not overwritten.'),
    ],
  },
  {
    id: 'pull-fetch', group: 'remote', keywords: ['pull', 'fetch', 'rebase', 'update', 'sinkron', 'unduh', 'terbaru'],
    q: L('Bagaimana mengambil perubahan terbaru dari remote?', 'How can the latest changes be retrieved from the remote?'),
    summary: L('Fetch hanya mengunduh data baru tanpa mengubah berkas kerja, sehingga aman dijalankan kapan saja. Pull sama dengan fetch diikuti penggabungan ke cabang aktif.', 'Fetch only downloads new data without changing working files, so it is safe to run at any time. Pull equals fetch followed by merging into the active branch.'),
    sections: [{ steps: [
      s('Unduh perubahan remote tanpa menggabungkannya.', 'Download remote changes without merging them.', 'git fetch'),
      s('Lihat commit yang ada di remote tetapi belum ada di cabang lokal.', 'See commits that exist on the remote but not on the local branch.', 'git log --oneline HEAD..origin/main'),
      s('Unduh lalu gabungkan ke cabang aktif.', 'Download and merge into the active branch.', 'git pull'),
      s('Alternatif: unduh lalu susun ulang commit lokal di atas commit remote agar riwayat tetap lurus.', 'Alternative: download and replay local commits on top of the remote commits to keep the history linear.', 'git pull --rebase'),
    ] }],
  },
  {
    id: 'delete-remote-branch', group: 'remote', keywords: ['delete', 'remote', 'branch', 'prune', 'hapus', 'origin'],
    q: L('Bagaimana menghapus cabang di remote?', 'How can a branch be deleted on the remote?'),
    summary: L('Menghapus cabang lokal tidak menghapus cabang di remote. Cabang remote dihapus dengan perintah push khusus, lalu referensi lokal yang usang dibersihkan.', 'Deleting a local branch does not delete the branch on the remote. The remote branch is deleted with a dedicated push command, after which stale local references are cleaned up.'),
    warn: L('Cabang di remote akan hilang bagi seluruh anggota tim. Pastikan cabang tersebut sudah digabung atau tidak lagi diperlukan.', 'The branch will disappear on the remote for the whole team. Make sure it has been merged or is no longer needed.'),
    sections: [{ steps: [
      s('Hapus cabang di remote.', 'Delete the branch on the remote.', 'git push origin --delete <branch-name>'),
      s('Bersihkan referensi remote yang sudah tidak ada.', 'Clean up remote references that no longer exist.', 'git fetch --prune'),
      s('Hapus cabang lokal dengan nama yang sama.', 'Delete the local branch with the same name.', 'git branch -d <branch-name>'),
    ] }],
  },

  // ---------------- Stash ----------------
  {
    id: 'stash-changes', group: 'stash', keywords: ['stash', 'simpan sementara', 'pop', 'apply', 'wip', 'temporary', 'shelve'],
    q: L('Bagaimana menyimpan sementara perubahan yang belum selesai?', 'How can unfinished changes be saved temporarily?'),
    summary: L('Stash menyimpan perubahan yang belum di-commit ke tumpukan dan mengembalikan direktori kerja ke kondisi bersih, misalnya sebelum berpindah cabang secara mendadak.', 'A stash stores uncommitted changes on a stack and restores the working directory to a clean state, for example before switching branches unexpectedly.'),
    sections: [{ steps: [
      s('Simpan perubahan pada berkas yang sudah dilacak, lengkap dengan keterangan.', 'Stash changes to tracked files together with a description.', 'git stash push -m "<stash-message>"'),
      s('Sertakan juga berkas baru yang belum dilacak.', 'Also include new untracked files.', 'git stash push -u -m "<stash-message>"'),
      s('Lihat isi tumpukan stash.', 'View the contents of the stash stack.', 'git stash list'),
      s('Kembalikan stash terbaru dan hapus dari tumpukan.', 'Restore the newest stash and remove it from the stack.', 'git stash pop'),
      s('Kembalikan tanpa menghapusnya dari tumpukan.', 'Restore it without removing it from the stack.', 'git stash apply stash@{0}'),
      s('Hapus sebuah stash yang tidak diperlukan.', 'Remove a stash that is no longer needed.', 'git stash drop stash@{0}'),
    ] }],
    notes: [L('Bila git stash pop menimbulkan konflik, stash tidak dihapus sehingga masih aman.', 'If git stash pop causes a conflict, the stash is not removed, so it remains safe.')],
  },

  // ---------------- Riwayat dan tag ----------------
  {
    id: 'create-tag', group: 'history', keywords: ['tag', 'release', 'version', 'versi', 'rilis', 'annotated'],
    q: L('Bagaimana memberi tanda versi (tag) pada sebuah commit?', 'How can a commit be marked with a version tag?'),
    summary: L('Tag memberi nama tetap pada sebuah commit, lazimnya untuk rilis seperti v1.0.0. Tag beranotasi menyimpan pesan, penulis, dan tanggal.', 'A tag gives a permanent name to a commit, typically for releases such as v1.0.0. An annotated tag stores a message, author, and date.'),
    sections: [{ steps: [
      s('Buat tag beranotasi pada commit saat ini.', 'Create an annotated tag at the current commit.', 'git tag -a <tag-name> -m "<tag-message>"'),
      s('Buat tag ringan tanpa pesan.', 'Create a lightweight tag without a message.', 'git tag <tag-name>'),
      s('Tampilkan semua tag.', 'List all tags.', 'git tag -l'),
      s('Kirim tag ke remote; push biasa tidak ikut mengirim tag.', 'Push the tag to the remote; a regular push does not send tags.', 'git push origin <tag-name>'),
      s('Hapus tag lokal.', 'Delete a local tag.', 'git tag -d <tag-name>'),
    ] }],
  },
  {
    id: 'cherry-pick', group: 'history', keywords: ['cherry-pick', 'cherry', 'pick', 'ambil commit', 'copy commit'],
    q: L('Bagaimana mengambil satu commit dari cabang lain?', 'How can a single commit be taken from another branch?'),
    summary: L('Cherry-pick menyalin perubahan dari satu commit menjadi commit baru pada cabang aktif, tanpa menggabungkan seluruh cabang sumbernya.', 'Cherry-pick copies the changes of one commit as a new commit on the active branch, without merging the entire source branch.'),
    sections: [{ steps: [
      s('Pindah ke cabang tujuan.', 'Switch to the target branch.', 'git switch <branch-name>'),
      s('Salin commit yang dimaksud. Hash dapat dilihat dengan git log --oneline.', 'Copy the intended commit. The hash can be found with git log --oneline.', 'git cherry-pick <commit-hash>'),
      s('Bila terjadi konflik, selesaikan lalu lanjutkan.', 'If a conflict occurs, resolve it and then continue.', 'git cherry-pick --continue'),
      s('Atau batalkan proses cherry-pick.', 'Or cancel the cherry-pick.', 'git cherry-pick --abort'),
    ] }],
  },
  {
    id: 'rebase-branch', group: 'history', keywords: ['rebase', 'linear', 'update branch', 'continue', 'abort', 'susun ulang'],
    q: L('Bagaimana memperbarui cabang fitur dengan perubahan terbaru dari cabang utama (rebase)?', 'How can a feature branch be updated with the latest changes from the main branch (rebase)?'),
    summary: L('Rebase memindahkan commit cabang fitur agar berdiri di atas commit terbaru cabang utama, sehingga riwayat tetap lurus tanpa commit merge tambahan.', 'Rebase moves the commits of a feature branch so they sit on top of the newest commits of the main branch, keeping the history linear without extra merge commits.'),
    warn: SHARED_WARN,
    sections: [{ steps: [
      s('Pindah ke cabang fitur.', 'Switch to the feature branch.', 'git switch <branch-name>'),
      s('Susun ulang commit cabang ini di atas cabang utama.', 'Replay the commits of this branch on top of the main branch.', 'git rebase main'),
      s('Bila terjadi konflik, selesaikan berkas, tandai selesai, lalu lanjutkan.', 'If a conflict occurs, fix the file, mark it as resolved, and continue.', 'git add <file-name>\ngit rebase --continue'),
      s('Atau batalkan rebase dan kembali ke kondisi semula.', 'Or cancel the rebase and return to the original state.', 'git rebase --abort'),
    ] }],
    notes: [L('Karena hash commit berubah, cabang yang sudah pernah di-push perlu dikirim ulang dengan git push --force-with-lease.', 'Because commit hashes change, a branch that was pushed before must be sent again with git push --force-with-lease.')],
  },
  {
    id: 'squash-commits', group: 'history', keywords: ['squash', 'fixup', 'interactive', 'rebase -i', 'gabung commit', 'rapikan'],
    q: L('Bagaimana menggabungkan beberapa commit terakhir menjadi satu?', 'How can the last several commits be combined into one?'),
    summary: L('Rebase interaktif memungkinkan beberapa commit kecil digabung menjadi satu sebelum cabang dibagikan, sehingga riwayat lebih rapi.', 'An interactive rebase allows several small commits to be combined into one before the branch is shared, producing a tidier history.'),
    warn: SHARED_WARN,
    sections: [{ steps: [
      s('Buka daftar commit terakhir pada editor.', 'Open the list of recent commits in the editor.', 'git rebase -i HEAD~<number-of-commits>'),
      s('Pada editor, biarkan commit pertama bertuliskan pick, ubah kata pick pada commit lainnya menjadi squash (atau fixup untuk membuang pesannya), simpan, lalu tulis pesan akhir.', 'In the editor, leave the first commit as pick, change the word pick on the other commits to squash (or fixup to discard their messages), save, and write the final message.'),
    ] }],
    notes: [L('Untuk membatalkan di tengah proses gunakan git rebase --abort.', 'To cancel midway, use git rebase --abort.')],
  },
  {
    id: 'search-history', group: 'history', keywords: ['search', 'grep', 'blame', 'find', 'cari', 'siapa', 'pickaxe', '-S'],
    q: L('Bagaimana mencari commit atau mengetahui siapa yang mengubah suatu baris?', 'How can a commit be found or how can it be determined who changed a line?'),
    summary: L('Git dapat mencari pesan commit, perubahan teks tertentu, dan penulis terakhir setiap baris pada sebuah berkas.', 'Git can search commit messages, specific text changes, and the last author of each line in a file.'),
    sections: [{ steps: [
      s('Cari kata pada pesan commit.', 'Search for a word in commit messages.', 'git log --oneline --grep="<search-text>"'),
      s('Cari commit yang menambah atau menghapus teks tertentu pada isi berkas.', 'Find commits that added or removed specific text in file contents.', 'git log --oneline -S"<search-text>"'),
      s('Tampilkan penulis dan commit terakhir untuk setiap baris pada sebuah berkas.', 'Show the author and latest commit for every line of a file.', 'git blame <file-name>'),
      s('Lihat seluruh commit yang menyentuh satu berkas.', 'List every commit that touched a file.', 'git log --oneline -- <file-name>'),
    ] }],
  },
  {
    id: 'git-alias', group: 'history', keywords: ['alias', 'shortcut', 'singkatan', 'config', 'st', 'lg'],
    q: L('Bagaimana membuat singkatan untuk perintah Git yang sering dipakai (alias)?', 'How can shortcuts be created for frequently used Git commands (aliases)?'),
    summary: L('Alias menyimpan perintah panjang sebagai nama pendek di konfigurasi Git sehingga dapat dipanggil sebagai git <alias>.', 'An alias stores a long command under a short name in the Git configuration so that it can be called as git <alias>.'),
    sections: [{ steps: [
      s('Buat alias st untuk status ringkas.', 'Create the alias st for the short status.', 'git config --global alias.st "status -sb"'),
      s('Buat alias lg untuk grafik riwayat.', 'Create the alias lg for the history graph.', 'git config --global alias.lg "log --oneline --graph --decorate --all"'),
      s('Pakai alias tersebut.', 'Use the aliases.', 'git st\ngit lg'),
    ] }],
  },

  // ---------------- Pembatalan ----------------
  {
    id: 'undo-last-commit', group: 'undo', keywords: ['reset', 'soft', 'undo', 'batal', 'commit', 'terakhir', 'uncommit'],
    q: L('Bagaimana membatalkan commit terakhir tetapi mempertahankan perubahannya?', 'How can the last commit be undone while keeping its changes?'),
    summary: L('Reset ke commit sebelumnya memindahkan cabang mundur satu langkah. Isi commit yang dibatalkan tetap tersedia sebagai perubahan sehingga dapat diperbaiki dan di-commit ulang.', 'Resetting to the previous commit moves the branch back one step. The contents of the undone commit remain available as changes so they can be corrected and committed again.'),
    warn: L('Perintah ini menulis ulang riwayat. Bila commit sudah di-push ke cabang bersama, gunakan git revert agar riwayat tidak berubah.', 'This command rewrites history. If the commit has already been pushed to a shared branch, use git revert so the history is not altered.'),
    sections: [{ steps: [
      s('Batalkan commit; perubahan tetap berada di staging area.', 'Undo the commit; the changes stay in the staging area.', 'git reset --soft HEAD~1'),
      s('Alternatif: batalkan commit; perubahan kembali menjadi belum di-add pada direktori kerja.', 'Alternative: undo the commit; the changes return to unstaged changes in the working directory.', 'git reset HEAD~1'),
    ] }],
    notes: [L('Opsi --hard juga membuang perubahannya secara permanen dan sebaiknya dihindari kecuali memang dimaksudkan.', 'The --hard option also discards the changes permanently and should be avoided unless that is intended.')],
  },
  {
    id: 'clean-untracked', group: 'undo', keywords: ['clean', 'untracked', 'delete', 'hapus', 'bersihkan', 'dry-run'],
    q: L('Bagaimana menghapus berkas dan direktori yang belum dilacak?', 'How can untracked files and directories be removed?'),
    summary: L('Perintah clean membuang berkas yang tidak dikenal Git, misalnya hasil build atau berkas sementara. Selalu lihat dahulu apa yang akan dihapus.', 'The clean command removes files unknown to Git, such as build output or temporary files. Always preview what will be deleted first.'),
    warn: L('Berkas yang dihapus oleh git clean tidak dapat dipulihkan melalui Git. Jalankan pratinjau (-n) terlebih dahulu.', 'Files removed by git clean cannot be recovered through Git. Run the preview (-n) first.'),
    sections: [{ steps: [
      s('Pratinjau: tampilkan berkas dan direktori yang akan dihapus tanpa menghapusnya.', 'Preview: list the files and directories that would be deleted without deleting them.', 'git clean -n -d'),
      s('Hapus berkas dan direktori tersebut.', 'Delete those files and directories.', 'git clean -f -d'),
    ] }],
    notes: [L('Berkas yang diabaikan oleh .gitignore tidak ikut dihapus kecuali ditambahkan opsi -x.', 'Files ignored by .gitignore are not removed unless the -x option is added.')],
  },
];
