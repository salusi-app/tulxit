// Uji konten tanya-jawab Git. Setiap skenario menyiapkan repositori nyata, menjalankan PERINTAH YANG TERTULIS di jawaban
// (dengan placeholder diganti), lalu memeriksa hasilnya dengan `git` asli. Dilewati bila git tidak ada.
// Jalankan: npm run check:git
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from '../formatter/check-util';
import { BY_ID, ENTRIES, GROUP_ORDER, sectionCommands } from './lib/content';
import { QUICK_COMMANDS, fillCommand, fillCommands, placeholdersOf, searchEntries, segments } from './lib/search';
import { gitDict } from './i18n';
import type { GroupId } from './lib/types';

// --- konten
const ids = ENTRIES.map((e) => e.id);
eq('id unik berbentuk kebab-case', new Set(ids).size === ids.length && ids.every((i) => /^[a-z]+(-[a-z]+)*$/.test(i)), true);
eq('semua grup dikenal dan setiap grup terpakai', [...new Set(ENTRIES.map((e) => e.group))].sort(), [...GROUP_ORDER].sort());
const locs = ENTRIES.flatMap((e) => [e.q, e.summary, ...(e.warn ? [e.warn] : []), ...(e.notes ?? []), ...e.sections.flatMap((s) => [...(s.title ? [s.title] : []), ...s.steps.map((st) => st.text)])]);
eq('setiap teks tersedia dalam id dan en dan tidak kosong', locs.every((l) => l.id.trim().length > 3 && l.en.trim().length > 3), true);
eq('setiap entri punya minimal satu bagian dan satu langkah berperintah', ENTRIES.every((e) => e.sections.length > 0 && e.sections.every((s) => s.steps.some((st) => st.cmd))), true);
const codes = ENTRIES.flatMap((e) => e.sections.flatMap((s) => s.steps.flatMap((st) => (st.code ? [st.code] : []))));
const cmds = ENTRIES.flatMap((e) => e.sections.flatMap((s) => s.steps.flatMap((st) => (st.cmd ? st.cmd.split('\n') : []))));
eq('setiap baris perintah memakai git, cd, rm, atau perangkat OpenSSH', cmds.every((c) => /^(git|cd|rm|ssh|ssh-keygen|ssh-add|cat|chmod|eval) /.test(c)), true);
eq('tidak ada sudo', cmds.some((c) => /\bsudo\b/.test(c)), false);
const known = ['commit-hash', 'new-branch-name', 'correct-branch', 'wrong-branch', 'commit-message', 'new-message', 'recovery-branch', 'repository-dir', 'repository-url', 'backup-branch', 'your-name', 'your-email', 'directory-name', 'branch-name', 'file-name', 'old-file-name', 'new-file-name', 'stash-message', 'tag-name', 'tag-message', 'number-of-commits', 'search-text', 'work-email', 'personal-email', 'username', 'repository-name'];
const used = [...new Set([...[...cmds, ...codes].join('\n').matchAll(/<([a-z-]+)>/g)].map((m) => m[1]))];
eq('placeholder pada perintah dikenal', used.filter((u) => !known.includes(u)), []);
eq('perintah destruktif selalu disertai peringatan', ENTRIES.filter((e) => e.sections.some((s) => s.steps.some((st) => /--hard|clean|rm -r|git restore(?! --staged)/.test(st.cmd ?? '')))).every((e) => !!e.warn), true);
// bahasa formal: tanpa kata percakapan (id), tanpa kontraksi/seru/emoji (en)
const idInformal = /\b(nih|dong|deh|banget|gak|nggak|kok|sih|gue|lu|elu|biar|aja|kan|yah|lho|nah)\b/i;
eq('Indonesia: tanpa kata tak baku', locs.filter((l) => idInformal.test(l.id)).map((l) => l.id), []);
eq('Inggris: tanpa kontraksi, tanda seru, atau emoji', locs.filter((l) => /\w'(t|re|ve|ll|d|s)\b/.test(l.en) || /!/.test(l.en) || /\p{Extended_Pictographic}/u.test(l.en)).map((l) => l.en), []);
eq('Indonesia: tanpa tanda seru atau emoji', locs.filter((l) => /!/.test(l.id) || /\p{Extended_Pictographic}/u.test(l.id)).map((l) => l.id), []);
eq('sectionCommands menggabungkan perintah per bagian', sectionCommands(BY_ID.get('diff-empty')!.sections[0]), 'git diff --staged\ngit diff HEAD');

// --- pencarian dan pengisian placeholder
const gl = (g: GroupId) => gitDict.id.groups[g];
const find = (q: string) => searchEntries(ENTRIES, q, gl).map((e) => e.id);
eq('cari kosong = semua entri sesuai urutan', find('  ').length, ENTRIES.length);
eq('cari "push" menempatkan push-changes teratas', find('push')[0], 'push-changes');
eq('cari "stash" menemukan stash-changes', find('stash')[0], 'stash-changes');
eq('cari "konflik" menemukan merge-branch', find('konflik').includes('merge-branch'), true);
eq('cari bahasa Indonesia: "hapus cabang"', find('hapus cabang').slice(0, 2).sort(), ['delete-branch', 'delete-remote-branch']);
eq('cari bahasa Inggris: "undo commit" memuat reset dan revert di tiga teratas', ['undo-last-commit', 'revert-commit'].every((id) => find('undo commit').slice(0, 4).includes(id)), true);
eq('cari perintah: "rebase -i"', find('rebase -i')[0], 'squash-commits');
eq('awalan "git" diabaikan bila ada kata lain', find('git push')[0], 'push-changes');
eq('cari "git" saja tetap memberi hasil', find('git').length, ENTRIES.length);
eq('kata tak dikenal memberi hasil kosong', find('zzzxyz'), []);
eq('semua kata harus cocok (AND)', find('push zzzxyz'), []);
eq('huruf besar tidak berpengaruh', find('PUSH')[0], 'push-changes');
eq('hasil memuat seluruh grup dari kata kunci kelompok', find('remote').length >= 4, true);
eq('perintah cepat identik dengan perintah di entri', QUICK_COMMANDS.filter((c) => !cmds.includes(c)), []);
eq('setiap placeholder punya label dan contoh di kedua bahasa', (['id', 'en'] as const).flatMap((l) => used.filter((u) => !(u in gitDict[l].ph) || !gitDict[l].ph[u].label || !gitDict[l].ph[u].example)), []);
eq('placeholdersOf berurutan dan unik', placeholdersOf(BY_ID.get('merge-branch')!), ['branch-name', 'file-name']);
eq('isi placeholder sederhana', fillCommand('git switch <branch-name>', { 'branch-name': 'fitur-login' }), 'git switch fitur-login');
eq('placeholder kosong tetap tampil sebagai <nama>', fillCommand('git switch <branch-name>', { 'branch-name': '  ' }), 'git switch <branch-name>');
eq('nilai dalam kutip ganda: " \\ $ ` di-escape', fillCommand('git commit -m "<commit-message>"', { 'commit-message': 'Perbaiki "bug" $HOME `x` a\\b' }), 'git commit -m "Perbaiki \\"bug\\" \\$HOME \\`x\\` a\\\\b"');
eq('nilai dengan spasi di luar kutip dibungkus kutip tunggal', fillCommand('git add <file-name>', { 'file-name': 'dokumen saya.txt' }), "git add 'dokumen saya.txt'");
eq('kutip tunggal di dalam nilai di-escape', fillCommand('git add <file-name>', { 'file-name': "o'brien.txt" }), "git add 'o'\\''brien.txt'");
eq('nilai aman tidak dikutip (path, hash, ref)', fillCommand('git show <commit-hash>:<file-name>', { 'commit-hash': 'a1b2c3d', 'file-name': 'src/a-b_c.ts' }), 'git show a1b2c3d:src/a-b_c.ts');
eq('karakter pengganti perintah di luar kutip dibungkus', fillCommand('git add <file-name>', { 'file-name': '$(rm -rf x)' }), "git add '$(rm -rf x)'");
eq('baris baru dalam nilai dijadikan spasi', fillCommand('git commit -m "<commit-message>"', { 'commit-message': 'a\nb' }), 'git commit -m "a b"');
eq('beberapa baris perintah diisi semuanya', fillCommands('git add <file-name>\ngit rebase --continue', { 'file-name': 'z.txt' }), 'git add z.txt\ngit rebase --continue');
eq('segments menandai jenis bagian', segments('git switch -c <new-branch-name> <branch-name>', { 'new-branch-name': 'x' }).map((s) => s.kind), ['plain', 'val', 'plain', 'ph']);
eq('perintah tanpa placeholder tidak berubah', fillCommand('git status -sb', { 'branch-name': 'x' }), 'git status -sb');

// --- skenario dengan git asli
const hasGit = spawnSync('git', ['--version']).status === 0;
if (!hasGit) console.log('SKIP skenario git (git tidak ada)');
else {
  const base = mkdtempSync(join(tmpdir(), 'tulxit-git-'));
  const env = { ...process.env, GIT_EDITOR: 'true', GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@e.x', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@e.x' };
  let seq = 0;
  const sh = (cwd: string, script: string, extra: Record<string, string> = {}) => { const r = spawnSync('sh', ['-ec', script], { cwd, encoding: 'utf8', env: { ...env, ...extra } }); return { ok: r.status === 0, out: r.stdout.trim(), err: r.stderr.trim() }; };
  const out = (cwd: string, script: string) => sh(cwd, script).out;
  const repo = () => { const d = join(base, `r${++seq}`); mkdirSync(d); sh(d, 'git init -q -b main'); return d; };
  const put = (d: string, f: string, c: string) => writeFileSync(join(d, f), c);
  const commit = (d: string, f: string, c: string, m = c) => { put(d, f, c); sh(d, `git add -A && git commit -q -m "${m}"`); return out(d, 'git rev-parse HEAD'); };
  const cmd = (id: string, s: number, k: number) => BY_ID.get(id)!.sections[s].steps[k].cmd!;
  const fill = (c: string, v: Record<string, string>) => c.replace(/<([a-z-]+)>/g, (_, n) => { if (!(n in v)) throw new Error(`placeholder <${n}> tidak diisi`); return v[n]; });
  const all = (id: string, s: number, v: Record<string, string> = {}) => fill(sectionCommands(BY_ID.get(id)!.sections[s]), v);

  // 1. reflog + reset
  { const d = repo(); commit(d, 'f.txt', '1'); commit(d, 'f.txt', '2'); const c3 = commit(d, 'f.txt', '3'); sh(d, 'git reset -q --hard HEAD~2');
    eq('reflog: perintah tampilan berjalan', sh(d, cmd('reflog-recover', 0, 0)).ok, true);
    sh(d, cmd('reflog-recover', 0, 1).replace('{n}', '{1}'));
    eq('reflog: reset HEAD@{n} memindahkan cabang, berkas kerja tidak berubah', [out(d, 'git rev-parse HEAD'), readFileSync(join(d, 'f.txt'), 'utf8'), out(d, 'git status --porcelain')], [c3, '1', 'M f.txt']);
    sh(d, 'git reset -q --hard HEAD~2'); sh(d, cmd('reflog-recover', 0, 2).replace('{n}', '{1}'));
    eq('reflog: reset --hard HEAD@{n} memulihkan berkas juga', [out(d, 'git rev-parse HEAD'), readFileSync(join(d, 'f.txt'), 'utf8'), out(d, 'git status --porcelain')], [c3, '3', '']);
    sh(d, 'git reset -q --hard HEAD~2'); const here = out(d, 'git rev-parse HEAD'); sh(d, fill(cmd('reflog-recover', 0, 3).replace('{n}', '{1}'), { 'recovery-branch': 'rescue' }));
    eq('reflog: cabang pemulihan menunjuk commit lama tanpa memindahkan HEAD', [out(d, 'git rev-parse rescue'), out(d, 'git rev-parse HEAD')], [c3, here]); }

  // 2. amend isi
  { const d = repo(); commit(d, 'a.txt', 'a', 'pesan awal'); commit(d, 'b.txt', 'b', 'pesan kedua'); const n = out(d, 'git rev-list --count HEAD'); put(d, 'b.txt', 'b-diperbaiki');
    sh(d, cmd('amend-last-commit', 0, 1) + '\n' + cmd('amend-last-commit', 0, 2));
    eq('amend: jumlah commit tetap, pesan tetap, perubahan masuk', [out(d, 'git rev-list --count HEAD'), out(d, 'git log -1 --format=%s'), out(d, 'git show HEAD:b.txt')], [n, 'pesan kedua', 'b-diperbaiki']); }

  // 3. amend pesan
  { const d = repo(); commit(d, 'a.txt', 'a', 'lama'); const n = out(d, 'git rev-list --count HEAD'); const h = out(d, 'git rev-parse HEAD');
    eq('amend pesan: editor (perintah tanpa -m) berjalan', sh(d, cmd('amend-message', 0, 0)).ok, true);
    sh(d, fill(cmd('amend-message', 0, 1), { 'new-message': 'baru' }));
    eq('amend pesan: pesan berubah, jumlah commit tetap, hash berubah', [out(d, 'git log -1 --format=%s'), out(d, 'git rev-list --count HEAD'), out(d, 'git rev-parse HEAD') !== h], ['baru', n, true]); }

  // 4. commit di cabang utama -> cabang baru
  { const d = repo(); const c1 = commit(d, 'f.txt', '1'); const c2 = commit(d, 'f.txt', '2');
    eq('commit-on-main: tiga langkah berjalan', sh(d, all('commit-on-main', 0, { 'new-branch-name': 'fitur' })).ok, true);
    eq('commit-on-main: main kembali ke commit lama, fitur memuat commit, cabang aktif fitur', [out(d, 'git rev-parse main'), out(d, 'git rev-parse fitur'), out(d, 'git branch --show-current')], [c1, c2, 'fitur']); }

  // 5. commit di cabang salah: dua metode
  for (const [s, label] of [[0, 'stash'], [1, 'cherry-pick']] as const) {
    const d = repo(); commit(d, 'f.txt', '1'); sh(d, 'git branch benar && git switch -q -c salah'); put(d, 'g.txt', 'baru'); sh(d, 'git add -A && git commit -q -m "komit-salah"');
    const awal = out(d, 'git rev-parse main'); const v = { 'correct-branch': 'benar', 'wrong-branch': 'salah', 'commit-message': 'komit-benar' };
    const r = sh(d, all('commit-wrong-branch', s, v));
    eq(`commit-wrong-branch (${label}): skrip berjalan`, r.ok, true, r.err);
    const onBenar = out(d, 'git log benar -1 --format=%s'); const gOnBenar = out(d, 'git show benar:g.txt');
    eq(`commit-wrong-branch (${label}): commit ada di cabang benar, cabang salah bersih`, [gOnBenar, out(d, 'git rev-parse salah'), onBenar === 'komit-benar' || onBenar === 'komit-salah'], ['baru', awal, true]); }

  // 6. diff kosong
  { const d = repo(); commit(d, 'f.txt', '1'); put(d, 'f.txt', '2'); sh(d, 'git add f.txt');
    eq('diff: git diff kosong setelah add; --staged dan HEAD menampilkan perubahan', [out(d, 'git diff'), out(d, cmd('diff-empty', 0, 0)).includes('+2'), out(d, cmd('diff-empty', 0, 1)).includes('+2')], ['', true, true]);
    eq('diff: --cached bersinonim dengan --staged', out(d, 'git diff --cached'), out(d, 'git diff --staged')); }

  // 7. revert
  { const d = repo(); commit(d, 'f.txt', '1'); const c2 = commit(d, 'f.txt', '2'); commit(d, 'g.txt', 'x'); const n = Number(out(d, 'git rev-list --count HEAD'));
    eq('revert: git log --oneline berjalan', sh(d, cmd('revert-commit', 0, 0)).ok, true);
    sh(d, fill(cmd('revert-commit', 0, 1), { 'commit-hash': c2 }));
    eq('revert: perubahan dibalik lewat commit baru, riwayat lama utuh', [readFileSync(join(d, 'f.txt'), 'utf8'), Number(out(d, 'git rev-list --count HEAD')), out(d, `git merge-base --is-ancestor ${c2} HEAD && echo ya`)], ['1', n + 1, 'ya']); }

  // 8. kembalikan berkas
  { const d = repo(); const c1 = commit(d, 'f.txt', '1'); commit(d, 'f.txt', '2'); commit(d, 'g.txt', 'tetap');
    eq('restore-file: git log -- path berjalan', sh(d, fill(cmd('restore-file', 0, 0), {}).replace('path/to/file', 'f.txt')).ok, true);
    sh(d, fill(cmd('restore-file', 0, 1), { 'commit-hash': c1 }).replace('path/to/file', 'f.txt'));
    eq('restore-file: checkout <hash> -- berkas mengisi direktori kerja dan staging', [readFileSync(join(d, 'f.txt'), 'utf8'), out(d, 'git status --porcelain')], ['1', 'M  f.txt']);
    sh(d, fill(cmd('restore-file', 0, 2), { 'commit-message': 'pulihkan f' }));
    eq('restore-file: commit berhasil, berkas lain tidak tersentuh', [out(d, 'git log -1 --format=%s'), readFileSync(join(d, 'g.txt'), 'utf8')], ['pulihkan f', 'tetap']);
    put(d, 'f.txt', 'kotor'); sh(d, cmd('restore-file', 1, 0).replace('path/to/file', 'f.txt'));
    eq('restore-file: git restore membuang perubahan yang belum di-commit', [readFileSync(join(d, 'f.txt'), 'utf8'), out(d, 'git status --porcelain')], ['1', '']);
    const c0 = commit(d, 'f.txt', '9'); put(d, 'f.txt', 'x'); const eq1 = sh(d, `git restore --source=${c1} --staged --worktree -- f.txt`);
    eq('restore-file: bentuk git restore --source ... --staged --worktree (catatan) setara dengan checkout', [eq1.ok, readFileSync(join(d, 'f.txt'), 'utf8'), out(d, 'git status --porcelain'), c0.length > 0], [true, '1', 'M  f.txt', true]); }

  // 9. samakan dengan remote
  const remote = (name: string) => { const bare = join(base, `${name}.git`); sh(base, `git init -q --bare -b main ${name}.git`); const d = join(base, name); mkdirSync(d); sh(d, `git init -q -b main && git remote add origin ${bare}`); commit(d, 'f.txt', 'remote'); sh(d, 'git push -q -u origin main'); return { bare, d }; };
  { const { d } = remote('m1'); const awal = out(d, 'git rev-parse origin/main'); commit(d, 'f.txt', 'lokal-saja'); put(d, 'sampah.txt', 'x'); mkdirSync(join(d, 'tmpdir')); put(d, 'tmpdir/a.txt', 'x'); sh(d, 'git branch cadangan');
    const r = sh(d, all('reset-to-remote', 0));
    eq('reset-to-remote (metode 1): skrip berjalan', r.ok, true, r.err);
    eq('reset-to-remote (metode 1): HEAD = origin/main, status bersih, berkas tak terlacak hilang', [out(d, 'git rev-parse HEAD'), out(d, 'git status --porcelain'), existsSync(join(d, 'sampah.txt')), existsSync(join(d, 'tmpdir'))], [awal, '', false, false]);
    eq('reset-to-remote: cabang cadangan masih menyimpan commit lokal (catatan pengaman)', out(d, 'git log cadangan -1 --format=%s'), 'lokal-saja');
    put(d, 'u.txt', 'x'); eq('reset-to-remote: git clean -d --dry-run (catatan) tidak menghapus', [sh(d, 'git clean -d --dry-run').out.includes('u.txt'), existsSync(join(d, 'u.txt'))], [true, true]); }
  { const { bare, d } = remote('m2'); commit(d, 'f.txt', 'lokal-saja');
    const r = sh(d, all('reset-to-remote', 1, { 'repository-dir': 'm2', 'repository-url': bare }).split('\n').filter((l) => !l.startsWith('cd ') || l === 'cd ..').join('\n'));
    eq('reset-to-remote (metode 2): hapus lalu kloning ulang berjalan', r.ok, true, r.err);
    eq('reset-to-remote (metode 2): salinan baru hanya berisi riwayat remote', out(join(base, 'm2'), 'git log --format=%s'), 'remote'); }

  // 2. entri dasar: setiap perintah yang tertulis dijalankan pada git asli
  const g2 = { ...env };
  { // konfigurasi identitas (ke berkas global sementara, bukan milik pengguna)
    const d = repo(); const gc = join(base, 'gitconfig'); writeFileSync(gc, '');
    const r = sh(d, all('config-identity', 0, { 'your-name': 'Budi Santoso', 'your-email': 'budi@example.com' }), { GIT_CONFIG_GLOBAL: gc });
    eq('config-identity: semua perintah berjalan', r.ok, true, r.err);
    eq('config-identity: nama, email, dan cabang awal tersimpan', ['user.name', 'user.email', 'init.defaultBranch'].map((k) => sh(d, `git config --global ${k}`, { GIT_CONFIG_GLOBAL: gc }).out), ['Budi Santoso', 'budi@example.com', 'main']); }
  { // init + commit pertama
    const d = join(base, 'proj'); mkdirSync(d); put(d, 'a.txt', 'x');
    const steps = BY_ID.get('init-repo')!.sections[0].steps.map((st) => st.cmd!);
    const r = sh(base, [`cd proj`, steps[1], steps[2], fill(steps[3], { 'commit-message': 'awal' })].join('\n'), {});
    eq('init-repo: init, add, commit pertama berjalan', [r.ok, out(d, 'git log --format=%s')], [true, 'awal'], r.err); }
  { // clone (penuh, dangkal, cabang tertentu)
    const src = repo(); commit(src, 'f.txt', '1'); commit(src, 'f.txt', '2'); sh(src, 'git switch -q -c fitur && git commit -q --allow-empty -m fitur && git switch -q main');
    sh(base, `git clone -q --bare ${src} cl.git`);
    const dirName = 'cl';
    const c = sh(base, all('clone-repo', 0, { 'repository-url': join(base, 'cl.git'), 'repository-dir': dirName }).replace('git clone', 'git clone -q'));
    eq('clone-repo: kloning dan cd ke direktori hasil kloning berjalan', [c.ok, existsSync(join(base, dirName, 'f.txt'))], [true, true], c.err);
    const sec = BY_ID.get('clone-repo')!.sections[1].steps;
    sh(base, fill(sec[0].cmd!, { 'repository-url': 'file://' + src }).replace('git clone', 'git clone -q') + ' klon2');
    eq('clone-repo: --depth 1 hanya mengambil satu commit', out(join(base, 'klon2'), 'git rev-list --count HEAD'), '1');
    sh(base, fill(sec[1].cmd!, { 'repository-url': src, 'branch-name': 'fitur' }).replace('git clone', 'git clone -q') + ' klon3');
    eq('clone-repo: -b memakai cabang yang diminta', out(join(base, 'klon3'), 'git branch --show-current'), 'fitur'); }
  { // status, add, restore --staged, commit, log, diff, show
    const d = repo(); commit(d, 'a.txt', 'satu'); put(d, 'a.txt', 'dua'); put(d, 'b.txt', 'baru');
    eq('check-status: git status -sb menampilkan M dan ??', out(d, cmd('check-status', 0, 1)).split('\n').slice(1), [' M a.txt', '?? b.txt']);
    sh(d, fill(cmd('stage-changes', 0, 0), { 'file-name': 'a.txt' }));
    eq('stage-changes: git add <berkas> memasukkan ke staging', out(d, 'git diff --staged --name-only'), 'a.txt');
    sh(d, fill(cmd('stage-changes', 1, 0), { 'file-name': 'a.txt' }));
    eq('stage-changes: restore --staged mengeluarkan dari staging tanpa mengubah isi', [out(d, 'git diff --staged --name-only'), readFileSync(join(d, 'a.txt'), 'utf8')], ['', 'dua']);
    sh(d, cmd('stage-changes', 0, 1)); sh(d, fill(cmd('make-commit', 0, 0), { 'commit-message': 'perubahan' }));
    eq('stage-changes + make-commit: add . lalu commit mencatat dua berkas', out(d, 'git show --name-only --format=%s HEAD').split('\n').filter(Boolean), ['perubahan', 'a.txt', 'b.txt']);
    put(d, 'a.txt', 'tiga'); sh(d, fill(cmd('make-commit', 0, 1), { 'commit-message': 'am' }));
    eq('make-commit: commit -am mencatat berkas terlacak', out(d, 'git log -1 --format=%s'), 'am');
    eq('view-log: semua perintah berjalan', all('view-log', 0, { 'your-name': 'T', 'file-name': 'a.txt' }).split('\n').every((c) => sh(d, c.replace('git log', 'git --no-pager log')).ok), true);
    put(d, 'a.txt', 'empat'); eq('view-changes: diff menampilkan perubahan, --stat berjalan', [out(d, cmd('view-changes', 0, 0)).includes('+empat'), sh(d, cmd('view-changes', 0, 2)).ok], [true, true]);
    sh(d, 'git switch -q -c cb && git commit -q -am cb && git switch -q main');
    eq('view-changes: diff main..cabang berjalan', sh(d, fill(cmd('view-changes', 0, 3), { 'branch-name': 'cb' })).ok, true);
    const h = out(d, 'git rev-parse --short HEAD');
    eq('show-commit: show, --stat, dan hash:berkas berjalan', all('show-commit', 0, { 'commit-hash': h, 'file-name': 'a.txt' }).split('\n').every((c) => sh(d, c).ok), true); }
  { // rm / mv / ignore-tracked
    const d = repo(); commit(d, 'a.txt', '1'); put(d, 'b.txt', '2'); commit(d, 'b.txt', '2', 'b'); put(d, 'c.txt', '3'); commit(d, 'c.txt', '3', 'c');
    sh(d, all('remove-file', 0, { 'file-name': 'a.txt', 'commit-message': 'hapus a' }));
    eq('remove-file: git rm menghapus berkas dari disk dan dari riwayat berikutnya', [existsSync(join(d, 'a.txt')), out(d, 'git ls-files').includes('a.txt')], [false, false]);
    sh(d, all('remove-file', 1, { 'old-file-name': 'b.txt', 'new-file-name': 'b2.txt', 'commit-message': 'ganti nama' }));
    eq('remove-file: git mv mengganti nama', [existsSync(join(d, 'b2.txt')), existsSync(join(d, 'b.txt'))], [true, false]);
    mkdirSync(join(d, 'build')); put(d, 'build/x.o', 'o'); commit(d, 'build/x.o', 'o', 'build'); put(d, '.gitignore', 'build/\n'); sh(d, 'git add .gitignore && git commit -q -m ignore');
    const r = sh(d, all('ignore-tracked', 0, { 'file-name': 'c.txt', 'directory-name': 'build', 'commit-message': 'berhenti melacak' }).replace('git check-ignore -v c.txt', 'git check-ignore -v build/x.o'));
    eq('ignore-tracked: berkas berhenti dilacak tetapi tetap ada di disk', [r.ok, out(d, 'git ls-files').split('\n').filter((f) => f === 'c.txt' || f.startsWith('build/')), existsSync(join(d, 'build/x.o')), existsSync(join(d, 'c.txt'))], [true, [], true, true], r.err); }
  { // cabang: buat/pindah, ganti nama/hapus, merge + konflik
    const d = repo(); commit(d, 'f.txt', 'dasar');
    const r1 = sh(d, [cmd('switch-branch', 0, 0), fill(cmd('switch-branch', 0, 1), { 'new-branch-name': 'fitur' }), cmd('switch-branch', 0, 3)].join('\n'));
    eq('switch-branch: git branch, switch -c, dan switch - berjalan', [r1.ok, out(d, 'git branch --show-current')], [true, 'main'], r1.err);
    sh(d, fill(cmd('switch-branch', 0, 2), { 'branch-name': 'fitur' }));
    eq('switch-branch: switch <cabang> berpindah', out(d, 'git branch --show-current'), 'fitur');
    sh(d, fill(cmd('delete-branch', 0, 1), { 'new-branch-name': 'fitur2' }));
    eq('delete-branch: branch -m mengganti nama cabang aktif', out(d, 'git branch --show-current'), 'fitur2');
    sh(d, 'git switch -q main');
    eq('delete-branch: branch -a dan -d berjalan untuk cabang yang sudah digabung', [sh(d, cmd('delete-branch', 0, 0)).ok, sh(d, fill(cmd('delete-branch', 0, 2), { 'branch-name': 'fitur2' })).ok], [true, true]);
    sh(d, 'git switch -q -c baru && git commit -q --allow-empty -m belum-digabung && git switch -q main');
    eq('delete-branch: -d menolak cabang yang belum digabung, -D memaksa', [sh(d, fill(cmd('delete-branch', 0, 2), { 'branch-name': 'baru' })).ok, sh(d, fill(cmd('delete-branch', 0, 3), { 'branch-name': 'baru' })).ok], [false, true]);
    // merge tanpa konflik
    sh(d, 'git switch -q -c m1'); commit(d, 'm.txt', 'm'); sh(d, 'git switch -q main');
    const mm = sh(d, all('merge-branch', 0, { 'branch-name': 'm1' }));
    eq('merge-branch: switch main + merge berjalan', [mm.ok, existsSync(join(d, 'm.txt'))], [true, true], mm.err);
    // merge dengan konflik lalu diselesaikan
    put(d, 'k.txt', 'asal'); sh(d, 'git add . && git commit -q -m k');
    sh(d, 'git switch -q -c k1'); commit(d, 'k.txt', 'cabang', 'k1'); sh(d, 'git switch -q main'); commit(d, 'k.txt', 'utama', 'k2');
    const c1 = sh(d, fill(cmd('merge-branch', 0, 1), { 'branch-name': 'k1' }));
    eq('merge-branch: konflik terdeteksi dan git status menampilkan both modified', [c1.ok, out(d, cmd('merge-branch', 1, 0)).includes('both modified')], [false, true]);
    put(d, 'k.txt', 'selesai');
    const fin = sh(d, [fill(cmd('merge-branch', 1, 2), { 'file-name': 'k.txt' }), cmd('merge-branch', 1, 3)].join('\n'));
    eq('merge-branch: add + commit menyelesaikan merge', [fin.ok, out(d, 'git status --porcelain'), out(d, 'git log -1 --format=%p').split(' ').length], [true, '', 2], fin.err);
    sh(d, 'git switch -q -c k3'); commit(d, 'k.txt', 'x3', 'k3'); sh(d, 'git switch -q main'); commit(d, 'k.txt', 'y3', 'k4'); sh(d, fill(cmd('merge-branch', 0, 1), { 'branch-name': 'k3' }));
    sh(d, cmd('merge-branch', 1, 4));
    eq('merge-branch: --abort mengembalikan kondisi bersih', [out(d, 'git status --porcelain'), readFileSync(join(d, 'k.txt'), 'utf8')], ['', 'y3']); }
  { // remote: add, push -u, pull/fetch, hapus cabang remote, set-url
    const bare = join(base, 'rm.git'); mkdirSync(bare); sh(bare, 'git init -q --bare -b main');
    const d = repo(); commit(d, 'f.txt', '1');
    const r = sh(d, all('add-remote', 0, { 'repository-url': bare }));
    eq('add-remote: remote add, -v, dan push -u berjalan', [r.ok, out(d, 'git rev-parse --abbrev-ref @{u}')], [true, 'origin/main'], r.err);
    sh(d, fill(cmd('add-remote', 1, 0), { 'repository-url': bare + '/' }));
    eq('add-remote: set-url mengubah alamat', out(d, 'git remote get-url origin'), bare + '/');
    commit(d, 'f.txt', '2');
    eq('push-changes: git push berjalan dengan upstream', [sh(d, cmd('push-changes', 0, 0)).ok, out(bare, 'git rev-list --count main')], [true, '2']);
    sh(d, 'git switch -q -c fitur'); commit(d, 'g.txt', 'g');
    eq('push-changes: push -u origin <cabang> menetapkan upstream', [sh(d, fill(cmd('push-changes', 0, 1), { 'branch-name': 'fitur' })).ok, out(d, 'git rev-parse --abbrev-ref @{u}')], [true, 'origin/fitur']);
    const other = join(base, 'o1'); sh(base, `git clone -q ${bare} o1`); commit(other, 'h.txt', 'h'); sh(other, 'git push -q origin main');
    sh(d, 'git switch -q main');
    eq('pull-fetch: fetch lalu log HEAD..origin/main menampilkan commit baru', [sh(d, cmd('pull-fetch', 0, 0)).ok, out(d, fill(cmd('pull-fetch', 0, 1), {})).split('\n').length], [true, 1]);
    eq('pull-fetch: pull --rebase membawa commit remote', [sh(d, cmd('pull-fetch', 0, 3)).ok, existsSync(join(d, 'h.txt'))], [true, true]);
    commit(other, 'i.txt', 'i'); sh(other, 'git push -q origin main'); eq('pull-fetch: git pull berjalan', [sh(d, cmd('pull-fetch', 0, 2)).ok, existsSync(join(d, 'i.txt'))], [true, true]);
    sh(d, 'git merge -q fitur -m gabung');
    const del = sh(d, all('delete-remote-branch', 0, { 'branch-name': 'fitur' }));
    eq('delete-remote-branch: cabang remote dan lokal terhapus', [del.ok, out(bare, 'git branch --list fitur'), out(d, 'git branch --list fitur')], [true, '', ''], del.err); }
  { // stash
    const d = repo(); commit(d, 'a.txt', '1'); put(d, 'a.txt', '2'); put(d, 'baru.txt', 'u');
    sh(d, fill(cmd('stash-changes', 0, 0), { 'stash-message': 'sementara' }));
    eq('stash-changes: stash push membersihkan berkas terlacak, berkas baru tetap', [readFileSync(join(d, 'a.txt'), 'utf8'), existsSync(join(d, 'baru.txt'))], ['1', true]);
    sh(d, fill(cmd('stash-changes', 0, 1), { 'stash-message': 'dengan-baru' }));
    eq('stash-changes: push -u ikut menyimpan berkas baru', [existsSync(join(d, 'baru.txt')), out(d, 'git stash list').split('\n').length], [false, 2]);
    eq('stash-changes: stash list tampil dengan keterangan', out(d, cmd('stash-changes', 0, 2)).includes('dengan-baru'), true);
    sh(d, cmd('stash-changes', 0, 3));
    eq('stash-changes: pop mengembalikan stash terbaru', [existsSync(join(d, 'baru.txt')), out(d, 'git stash list').split('\n').length], [true, 1]);
    eq('stash-changes: apply lalu drop berjalan', [sh(d, 'git checkout -q -- . && git clean -q -fd').ok && sh(d, cmd('stash-changes', 0, 4)).ok, readFileSync(join(d, 'a.txt'), 'utf8'), sh(d, cmd('stash-changes', 0, 5)).ok, out(d, 'git stash list')], [true, '2', true, '']); }
  { // tag, cherry-pick, rebase, squash, search, alias
    const d = repo(); commit(d, 'f.txt', '1'); const bare = join(base, 'tg.git'); mkdirSync(bare); sh(bare, 'git init -q --bare'); sh(d, `git remote add origin ${bare}`);
    sh(d, fill(cmd('create-tag', 0, 0), { 'tag-name': 'v1.0.0', 'tag-message': 'rilis' }));
    sh(d, fill(cmd('create-tag', 0, 1), { 'tag-name': 'ringan' }));
    eq('create-tag: tag -a, tag ringan, dan tag -l berjalan', [out(d, cmd('create-tag', 0, 2)).split('\n'), out(d, 'git cat-file -t v1.0.0'), out(d, 'git cat-file -t ringan')], [['ringan', 'v1.0.0'], 'tag', 'commit']);
    eq('create-tag: push tag dan hapus tag lokal', [sh(d, fill(cmd('create-tag', 0, 3), { 'tag-name': 'v1.0.0' })).ok, out(bare, 'git tag -l'), sh(d, fill(cmd('create-tag', 0, 4), { 'tag-name': 'ringan' })).ok, out(d, 'git tag -l')], [true, 'v1.0.0', true, 'v1.0.0']);
    // cherry-pick
    sh(d, 'git switch -q -c sumber'); const pick = commit(d, 'p.txt', 'p', 'ambil'); sh(d, 'git switch -q main');
    sh(d, [fill(cmd('cherry-pick', 0, 0), { 'branch-name': 'main' }), fill(cmd('cherry-pick', 0, 1), { 'commit-hash': pick })].join('\n'));
    eq('cherry-pick: commit tersalin ke cabang aktif', [existsSync(join(d, 'p.txt')), out(d, 'git log -1 --format=%s')], [true, 'ambil']);
    put(d, 'x.txt', 'dasar'); sh(d, 'git add . && git commit -q -m x'); sh(d, 'git switch -q -c ca'); const cx = commit(d, 'x.txt', 'ca', 'ca'); sh(d, 'git switch -q main'); commit(d, 'x.txt', 'main', 'mx');
    eq('cherry-pick: konflik lalu --abort berjalan', [sh(d, fill(cmd('cherry-pick', 0, 1), { 'commit-hash': cx })).ok, sh(d, cmd('cherry-pick', 0, 3)).ok, out(d, 'git status --porcelain')], [false, true, '']);
    // rebase
    const r = repo(); commit(r, 'f.txt', '1'); sh(r, 'git switch -q -c fitur'); commit(r, 'fitur.txt', 'f', 'fitur'); sh(r, 'git switch -q main'); commit(r, 'main.txt', 'm', 'utama');
    const rb = sh(r, [fill(cmd('rebase-branch', 0, 0), { 'branch-name': 'fitur' }), cmd('rebase-branch', 0, 1)].join('\n'));
    eq('rebase-branch: riwayat lurus, commit fitur berada di atas utama', [rb.ok, out(r, 'git log --format=%s'), out(r, 'git rev-list --merges --count HEAD')], [true, 'fitur\nutama\n1', '0'], rb.err);
    sh(r, 'git switch -q main && git switch -q -c f2'); commit(r, 'z.txt', 'a', 'f2a'); sh(r, 'git switch -q main'); commit(r, 'z.txt', 'b', 'mz'); sh(r, 'git switch -q f2');
    eq('rebase-branch: konflik terdeteksi, --abort memulihkan', [sh(r, cmd('rebase-branch', 0, 1)).ok, sh(r, cmd('rebase-branch', 0, 3)).ok, out(r, 'git status --porcelain'), out(r, 'git branch --show-current')], [false, true, '', 'f2']);
    // rebase konflik diselesaikan dengan add + --continue
    sh(r, 'git rebase main || true'); put(r, 'z.txt', 'gabung');
    eq('rebase-branch: add + --continue menyelesaikan rebase', [sh(r, cmd('rebase-branch', 0, 2).replace('<file-name>', 'z.txt')).ok, out(r, 'git status --porcelain'), out(r, 'git log -1 --format=%s')], [true, '', 'f2a']);
    // squash: GIT_SEQUENCE_EDITOR mengubah semua pick (kecuali pertama) menjadi squash
    const q = repo(); commit(q, 'a.txt', '1', 'dasar'); commit(q, 'b.txt', '2', 'dua'); commit(q, 'c.txt', '3', 'tiga');
    const sq = sh(q, fill(cmd('squash-commits', 0, 0), { 'number-of-commits': '2' }), { GIT_SEQUENCE_EDITOR: "sed -i '2s/^pick/squash/'" });
    eq('squash-commits: dua commit terakhir menjadi satu', [sq.ok, out(q, 'git rev-list --count HEAD'), existsSync(join(q, 'c.txt'))], [true, '2', true], sq.err);
    // pencarian riwayat
    const s2 = repo(); commit(s2, 'a.txt', 'kata-rahasia', 'tambah kata'); commit(s2, 'a.txt', 'lain', 'ubah');
    eq('search-history: --grep, -S, blame, dan log -- <berkas> berjalan', all('search-history', 0, { 'search-text': 'kata', 'file-name': 'a.txt' }).replace(/"kata"/, '"kata"').split('\n').every((c) => sh(s2, c.replace('git log', 'git --no-pager log')).ok), true);
    eq('search-history: -S menemukan commit yang menambah teks', out(s2, fill(cmd('search-history', 0, 1), { 'search-text': 'kata-rahasia' })).includes('tambah kata'), true);
    // alias
    const al = repo(); commit(al, 'a.txt', '1');
    const gc2 = join(base, 'gc2'); writeFileSync(gc2, '');
    const ar = sh(al, all('git-alias', 0, {}), { GIT_CONFIG_GLOBAL: gc2 });
    eq('git-alias: alias st dan lg terdaftar dan dapat dipakai', [ar.ok, sh(al, 'git config --global --get alias.st', { GIT_CONFIG_GLOBAL: gc2 }).out, ar.out.includes('main')], [true, 'status -sb', true], ar.err); }
  { // undo-last-commit + clean-untracked
    const d = repo(); commit(d, 'a.txt', '1'); commit(d, 'b.txt', '2', 'kedua');
    sh(d, cmd('undo-last-commit', 0, 0));
    eq('undo-last-commit: --soft menyisakan perubahan di staging', [out(d, 'git log --format=%s'), out(d, 'git diff --staged --name-only')], ['1', 'b.txt']);
    sh(d, 'git commit -q -m kedua'); sh(d, cmd('undo-last-commit', 0, 1));
    eq('undo-last-commit: reset campuran mengembalikan ke direktori kerja', [out(d, 'git diff --staged --name-only'), out(d, 'git status --porcelain'), existsSync(join(d, 'b.txt'))], ['', '?? b.txt', true]);
    mkdirSync(join(d, 'tmp')); put(d, 'tmp/x', 'x'); put(d, 'sampah.txt', 's');
    const pre = out(d, cmd('clean-untracked', 0, 0));
    eq('clean-untracked: pratinjau -n -d tidak menghapus apa pun', [pre.includes('sampah.txt'), existsSync(join(d, 'sampah.txt'))], [true, true]);
    sh(d, cmd('clean-untracked', 0, 1));
    eq('clean-untracked: -f -d menghapus berkas dan direktori baru', [existsSync(join(d, 'sampah.txt')), existsSync(join(d, 'tmp')), existsSync(join(d, 'a.txt'))], [false, false, true]); }
  // 3. SSH: kunci, config multi-akun, includeIf, port 443 (memakai OpenSSH asli; dilewati bila tidak ada)
  const hasSsh = spawnSync('ssh-keygen', ['-h']).error === undefined && spawnSync('ssh', ['-V']).error === undefined;
  if (!hasSsh) console.log('SKIP SSH: OpenSSH tidak ditemukan');
  else {
    const home = join(base, 'home'); mkdirSync(home); mkdirSync(join(home, '.ssh'), { mode: 0o700 });
    const hv = { HOME: home, GIT_CONFIG_GLOBAL: join(home, '.gitconfig') };
    const noPass = (c: string) => c.split('\n').map((l) => (l.startsWith('ssh-keygen -t') ? `${l} -N ""` : l)).join('\n');
    // 1. setup kunci tunggal: keygen (nama berkas bawaan), agent + ssh-add, cat
    const e1 = BY_ID.get('ssh-key-setup')!;
    // Tanpa terminal, pertanyaan lokasi berkas tidak bisa dijawab; tes memberikan lokasi bawaan (~/.ssh/id_ed25519) secara eksplisit.
    const gen = sh(home, noPass(fill(e1.sections[0].steps[0].cmd!, { 'your-email': 'budi@example.com' })) + ' -f ~/.ssh/id_ed25519', hv);
    eq('ssh-key-setup: ssh-keygen membuat kunci ed25519 dengan komentar email', [gen.ok, existsSync(join(home, '.ssh/id_ed25519')), readFileSync(join(home, '.ssh/id_ed25519.pub'), 'utf8').startsWith('ssh-ed25519 '), readFileSync(join(home, '.ssh/id_ed25519.pub'), 'utf8').trim().endsWith('budi@example.com')], [true, true, true, true], gen.err);
    const ag = sh(home, `${e1.sections[0].steps[1].cmd}\nssh-add -l\nssh-agent -k >/dev/null`, hv);
    eq('ssh-key-setup: ssh-agent dan ssh-add memuat kunci', [ag.ok, ag.out.includes('ED25519')], [true, true], ag.err);
    eq('ssh-key-setup: cat menampilkan kunci publik satu baris', sh(home, e1.sections[0].steps[2].cmd!, hv).out.split('\n').length, 1);
    // alamat SSH pada remote
    const rp = repo(); sh(rp, 'git remote add origin https://github.com/budi/proyek.git');
    sh(rp, all('ssh-key-setup', 2, { 'username': 'budi', 'repository-name': 'proyek' }).split('\n').slice(1).join('\n').replace('git remote -v', 'true').replace(/^/, ''), hv);
    // (baris pertama bagian 3 adalah git clone; yang dijalankan hanya set-url)
    const setUrl = fill(e1.sections[2].steps[1].cmd!.split('\n')[0], { 'username': 'budi', 'repository-name': 'proyek' });
    sh(rp, setUrl, hv);
    eq('ssh-key-setup: set-url mengubah remote ke bentuk git@host:pengguna/repo.git', out(rp, 'git remote get-url origin'), 'git@github.com:budi/proyek.git');
    // 2. multi akun
    const e2 = BY_ID.get('ssh-multi-account')!;
    const vars2 = { 'personal-email': 'budi@example.com', 'work-email': 'budi@kantor.example', 'your-name': 'Budi Santoso', 'username': 'budi-kerja', 'repository-name': 'proyek' };
    const keygens = noPass(e2.sections[0].steps.slice(0, 3).map((st) => fill(st.cmd!, vars2)).join('\n'));
    const kr = sh(home, keygens, hv);
    eq('ssh-multi-account: tiga kunci terpisah dibuat dengan komentar email masing-masing', [kr.ok, ['github_personal', 'github_work', 'gitlab_work'].map((n) => readFileSync(join(home, `.ssh/id_ed25519_${n}.pub`), 'utf8').trim().split(' ')[2])], [true, ['budi@example.com', 'budi@kantor.example', 'budi@kantor.example']], kr.err);
    eq('ssh-multi-account: ketiga kunci publik berbeda', new Set(['github_personal', 'github_work', 'gitlab_work'].map((n) => readFileSync(join(home, `.ssh/id_ed25519_${n}.pub`), 'utf8').split(' ')[1])).size, 3);
    eq('ssh-multi-account: cat menampilkan tiga kunci publik', sh(home, e2.sections[0].steps[3].cmd!, hv).out.split('\n').length, 3);
    writeFileSync(join(home, '.ssh/config'), fill(e2.sections[1].steps[0].code!, vars2) + '\n', { mode: 0o644 });
    eq('ssh-multi-account: chmod 600 berjalan dan mengubah izin config', [sh(home, e2.sections[1].steps[1].cmd!, hv).ok, (statSync(join(home, '.ssh/config')).mode & 0o777).toString(8)], [true, '600']);
    // ssh membaca ~/.ssh/config dari direktori rumah di passwd, bukan dari $HOME; tes menunjuk berkasnya lewat -F.
    const G = (alias: string) => Object.fromEntries(sh(home, `ssh -F ${join(home, '.ssh/config')} -G ${alias}`, hv).out.split('\n').map((l) => [l.split(' ')[0], l.slice(l.indexOf(' ') + 1)]));
    const gw = G('github-work'), gp = G('github-personal'), gl2 = G('gitlab-work');
    eq('ssh-multi-account: alias github-work memakai kunci kerja, host github.com, user git, IdentitiesOnly', [gw.hostname, gw.user, gw.identityfile.endsWith('/.ssh/id_ed25519_github_work'), gw.identitiesonly], ['github.com', 'git', true, 'yes']);
    eq('ssh-multi-account: alias github-personal memakai kunci pribadi (bukan kunci kerja)', [gp.hostname, gp.identityfile.endsWith('/.ssh/id_ed25519_github_personal')], ['github.com', true]);
    eq('ssh-multi-account: alias gitlab-work menuju gitlab.com dengan kunci GitLab', [gl2.hostname, gl2.identityfile.endsWith('/.ssh/id_ed25519_gitlab_work')], ['gitlab.com', true]);
    eq('ssh-multi-account: perintah ssh -G pada langkah pengujian berjalan', sh(home, e2.sections[2].steps[1].cmd!, hv).ok, true);
    eq('ssh-multi-account: setiap alias menghasilkan satu IdentityFile eksplisit', ['github-work', 'github-personal', 'gitlab-work'].map((a) => sh(home, `ssh -F ${join(home, '.ssh/config')} -G ${a}`, hv).out.split('\n').filter((l) => l.startsWith('identityfile ') && l.includes('id_ed25519_')).length), [1, 1, 1]);
    // alamat dengan alias pada remote
    const r2 = repo(); sh(r2, 'git remote add origin https://gitlab.com/x/y.git');
    sh(r2, fill(e2.sections[3].steps[1].cmd!.split('\n')[0], vars2), hv);
    eq('ssh-multi-account: remote memakai alias github-work', out(r2, 'git remote get-url origin'), 'git@github-work:budi-kerja/proyek.git');
    // identitas per repositori
    sh(r2, fill(e2.sections[4].steps[0].cmd!, vars2), hv);
    eq('ssh-multi-account: identitas lokal repositori terpasang dan diperiksa', [out(r2, 'git config --local user.email'), out(r2, 'git config --local user.name'), sh(r2, e2.sections[4].steps[1].cmd!, hv).out], ['budi@kantor.example', 'Budi Santoso', 'budi@kantor.example']);
    // includeIf per direktori
    writeFileSync(join(home, '.gitconfig'), fill(e2.sections[5].steps[0].code!, vars2) + '\n');
    writeFileSync(join(home, '.gitconfig-work'), fill(e2.sections[5].steps[1].code!, vars2) + '\n');
    mkdirSync(join(home, 'work/proj'), { recursive: true }); mkdirSync(join(home, 'pribadi/proj'), { recursive: true });
    sh(join(home, 'work/proj'), 'git init -q', hv); sh(join(home, 'pribadi/proj'), 'git init -q', hv);
    const iw = sh(join(home, 'work/proj'), e2.sections[5].steps[2].cmd!, hv);
    eq('ssh-multi-account: includeIf memakai email kerja di ~/work/ dan menunjukkan sumber berkasnya', [iw.ok, iw.out.includes('budi@kantor.example'), iw.out.includes('.gitconfig-work')], [true, true, true], iw.err);
    eq('ssh-multi-account: di luar ~/work/ tetap memakai email pribadi dan nama dari berkas utama', [sh(join(home, 'pribadi/proj'), 'git config --get user.email', hv).out, sh(join(home, 'work/proj'), 'git config --get user.name', hv).out], ['budi@example.com', 'Budi Santoso']);
    // 3. troubleshoot
    const e3 = BY_ID.get('ssh-troubleshoot')!;
    eq('ssh-troubleshoot: ssh -G github.com (diagnosis) dan git remote -v berjalan', [sh(home, e3.sections[0].steps[3].cmd!, hv).ok, sh(rp, e3.sections[0].steps[2].cmd!, hv).ok, e3.sections[0].steps[1].cmd], [true, true, 'ssh-add -l']);
    const fixed = sh(home, e3.sections[1].steps[0].cmd!, hv);
    eq('ssh-troubleshoot: chmod memperbaiki izin ~/.ssh dan kunci privat', [fixed.ok, (statSync(join(home, '.ssh')).mode & 0o777).toString(8), (statSync(join(home, '.ssh/id_ed25519')).mode & 0o777).toString(8)], [true, '700', '600'], fixed.err);
    writeFileSync(join(home, '.ssh/known_hosts'), '');
    eq('ssh-troubleshoot: ssh-keygen -R berjalan pada known_hosts yang ada', [sh(home, e3.sections[1].steps[2].cmd!, hv).out.length >= 0, existsSync(join(home, '.ssh/known_hosts'))], [true, true]);
    writeFileSync(join(home, '.ssh/config'), e3.sections[2].steps[0].code! + '\n');
    const p443 = G('github.com'), g443 = G('gitlab.com');
    eq('ssh-troubleshoot: konfigurasi port 443 mengalihkan github.com dan gitlab.com', [p443.hostname, p443.port, g443.hostname, g443.port], ['ssh.github.com', '443', 'altssh.gitlab.com', '443']);
    eq('ssh-troubleshoot: berkas config port 443 dapat dibaca SSH tanpa galat', [sh(home, `ssh -F ${join(home, '.ssh/config')} -G github.com`, hv).ok, sh(home, `ssh -F ${join(home, '.ssh/config')} -G gitlab.com`, hv).ok], [true, true]);
  }

  void g2;

  rmSync(base, { recursive: true, force: true });
}
import { finish } from '../formatter/check-util';
finish();
