// Uji logika Livecode (tanpa DOM). Jalankan: npm run check:livecode
// Penjembatan console, IndexedDB, dan layout diuji terpisah di Chromium.
import { eq, finish } from '../formatter/check-util';
import { STARTER, buildSrcdoc, validatePath, validateProject, languageOf, normalizePath, cloneProject, BRIDGE, type Project } from './lib/project';
import { makeZip, crc32 } from './lib/zip';
import { encodeShare, decodeShare, MAX_HASH_CHARS } from './lib/share';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// ---- nama file
eq('path valid', ['a.js', 'src/app.js', 'x y.txt'].map((p) => validatePath(p)), [null, null, null]);
eq('path tidak valid', ['', '/a', 'a//b', '../a', 'a/../b', 'a\\b', './a', 'a<b', 'x'.repeat(101)].map((p) => validatePath(p) !== null), Array(9).fill(true));
eq('path duplikat', validatePath('a.js', ['a.js']), 'File "a.js" sudah ada.');
eq('bahasa', ['a.html', 'a.CSS', 'a.mjs', 'a.json', 'a.md', 'a'].map(languageOf), ['html', 'css', 'js', 'json', 'md', 'text']);
eq('normalizePath', [normalizePath('./a.css'), normalizePath('/b.js'), normalizePath(' c.js ')], ['a.css', 'b.js', 'c.js']);
eq('validateProject starter', validateProject(STARTER), null);
eq('validateProject kebesaran', validateProject({ name: 'x', files: [{ path: 'a.js', content: 'x'.repeat(1_000_001) }] })?.includes('terlalu besar'), true);
eq('validateProject kebanyakan', validateProject({ name: 'x', files: Array.from({ length: 51 }, (_, i) => ({ path: `f${i}.js`, content: '' })) })?.includes('Maksimal'), true);

// ---- srcdoc
{
  const r = buildSrcdoc(STARTER);
  eq('entry index.html', r.entry, 'index.html');
  eq('CSS di-inline', r.html.includes('<style data-file="style.css">body { font-family') && !r.html.includes('<link'), true);
  eq('JS di-inline', r.html.includes('<script data-file="app.js">let n = 0;') && !r.html.includes('src="app.js"'), true);
  eq('bridge sesudah <head>', r.html.indexOf('<head>') < r.html.indexOf('tulxit: 1') && r.html.indexOf('tulxit: 1') < r.html.indexOf('<meta charset'), true);
  eq('doctype tetap pertama', r.html.startsWith('<!doctype html>'), true);
  eq('tidak ada file hilang', r.missing, []);
}
{
  const p: Project = { name: 'x', files: [{ path: 'index.html', content: '<link rel="stylesheet" href="./nope.css"><link rel="stylesheet" href="https://cdn.example/x.css"><link rel="icon" href="a.png"><script src="https://cdn.example/lib.js"></script><script src="gone.js"></script><script type="module" src="/m.js"></script>' }, { path: 'm.js', content: 'console.log("</script><b>bahaya</b>")' }] };
  const r = buildSrcdoc(p);
  eq('file hilang dilaporkan', r.missing, ['./nope.css', 'gone.js']);
  eq('CDN dan icon dibiarkan', r.html.includes('href="https://cdn.example/x.css"') && r.html.includes('<script src="https://cdn.example/lib.js"></script>') && r.html.includes('href="a.png"'), true);
  eq('type=module dipertahankan', r.html.includes('<script type="module" data-file="/m.js">'), true);
  eq('</script dalam JS di-escape', r.html.includes('console.log("<\\/script><b>bahaya</b>")') && (r.html.match(/<\/script>/gi) ?? []).length === 3, true);
  eq('tanpa <head>/doctype: bridge di depan', r.html.startsWith('<script>(function(){'), true);
}
eq('tanpa html: pesan', buildSrcdoc({ name: 'x', files: [{ path: 'a.js', content: '' }] }).entry, null);
eq('html selain index dipakai', buildSrcdoc({ name: 'x', files: [{ path: 'halaman.html', content: '<p>x</p>' }] }).entry, 'halaman.html');
eq('bridge tidak mengandung </script', BRIDGE.toLowerCase().includes('</script'), false);
eq('bridge sintaks JS valid', (() => { try { new Function(BRIDGE); return true; } catch { return false; } })(), true);
eq('cloneProject independen', (() => { const c = cloneProject(STARTER); c.files[0].content = 'x'; return STARTER.files[0].content !== 'x'; })(), true);

// ---- ZIP: diverifikasi dengan unzip & Python zipfile
{
  eq('crc32 vektor "123456789"', crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  const files = [{ path: 'index.html', content: '<h1>é😀</h1>\n' }, { path: 'src/app.js', content: 'console.log(1)\n' }, { path: 'bin.dat', content: Uint8Array.from([0, 255, 1, 2, 3]) }, { path: 'kosong.txt', content: '' }, { path: 'berkas ñ.txt', content: 'ok' }];
  const zip = makeZip(files, new Date(2026, 10, 21, 10, 30, 44));
  const dir = mkdtempSync(join(tmpdir(), 'zip-')); writeFileSync(join(dir, 'a.zip'), zip);
  const zipPath = join(dir, 'a.zip').replace(/\\/g, '/');
  const eZipPath = join(dir, 'e.zip').replace(/\\/g, '/');
  eq('unzip -t', /No errors detected/.test(execFileSync('unzip', ['-t', join(dir, 'a.zip')]).toString()), true);
  eq('unzip isi UTF-8', execFileSync('unzip', ['-p', join(dir, 'a.zip'), 'index.html']).toString(), '<h1>é😀</h1>\n');
  eq('unzip subfolder', execFileSync('unzip', ['-p', join(dir, 'a.zip'), 'src/app.js']).toString(), 'console.log(1)\n');
  const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
  const py = execFileSync(pyCmd, ['-c', `import zipfile;z=zipfile.ZipFile('${zipPath}');print(z.testzip());print(sorted(z.namelist()));print(z.read('bin.dat').hex());print(z.getinfo('index.html').date_time)`]).toString().trim().split(/\r?\n/);
  eq('python zipfile: utuh, nama UTF-8, biner, tanggal', py, ['None', "['berkas ñ.txt', 'bin.dat', 'index.html', 'kosong.txt', 'src/app.js']", '00ff010203', '(2026, 11, 21, 10, 30, 44)']);
  eq('zip kosong valid', (() => { writeFileSync(join(dir, 'e.zip'), makeZip([])); return execFileSync(pyCmd, ['-c', `import zipfile;print(zipfile.ZipFile('${eZipPath}').namelist())`]).toString().trim(); })(), '[]');
}

// ---- share
async function main() {
  const { hash, tooLong } = await encodeShare(STARTER);
  eq('hash prefix & base64url', /^p=[A-Za-z0-9_-]+$/.test(hash), true);
  eq('starter muat di URL', [tooLong, hash.length < 1200], [false, true]);
  const back = await decodeShare('#' + hash);
  eq('bolak-balik', back, STARTER);
  eq('unicode utuh', (await decodeShare(( await encodeShare({ name: 'ñ😀', files: [{ path: 'a.txt', content: 'é😀\n\t' }] })).hash))?.files[0].content, 'é😀\n\t');
  eq('bukan hash proyek', await decodeShare('#abc'), null);
  eq('hash rusak', await decodeShare('#p=@@@@'), null);
  eq('hash terpotong', await decodeShare('#' + hash.slice(0, 40)), null);
  eq('bentuk salah', await decodeShare('#' + (await (async () => { const { encodeShare: e } = await import('./lib/share'); return e({ name: 'x', files: [{ path: '../a', content: '' }] } as Project); })()).hash), null);
  const big = await encodeShare({ name: 'b', files: [{ path: 'a.txt', content: Array.from({ length: 4000 }, (_, i) => `baris unik ${i} ${(i * 7919) % 10007}`).join('\n') }] });
  eq('proyek besar ditandai terlalu panjang', [big.tooLong, big.hash.length > MAX_HASH_CHARS], [true, true]);
  // zip bomb: 3 MB nol terkompresi kecil -> ditolak
  const bomb = await (async () => { const cs = new CompressionStream('deflate-raw'); const w = cs.writable.getWriter(); w.write(new Uint8Array(3_000_000)); w.close(); const r = cs.readable.getReader(); const ch: number[] = []; for (;;) { const { done, value } = await r.read(); if (done) break; ch.push(...value); } return Uint8Array.from(ch); })();
  const b64 = Buffer.from(bomb).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  eq('zip bomb ditolak', [bomb.length < 10000, await decodeShare('#p=' + b64)], [true, null]);
  finish();
}
main();
