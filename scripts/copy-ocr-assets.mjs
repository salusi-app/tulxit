// Menyalin aset OCR (worker, inti WASM, data bahasa) dari node_modules ke public/ocr/ lalu menulis manifest.json.
// Dengan aset lokal, tool "Image to Text" tidak memerlukan CDN dan tetap berjalan offline setelah dimuat sekali.
// Pemakaian:  npm run ocr:assets            (selalu menyalin ulang)
//             node scripts/copy-ocr-assets.mjs  (dipanggil predev/prebuild; dilewati bila hasil sudah terbaru)
// Variabel: OCR_LANGS=eng,ind (kode bahasa yang disalin; paketnya @tesseract.js-data/<kode>), OCR_CORE=lstm (hanya varian LSTM),
//           OCR_ASSETS_ROOT=<dir> (akar proyek; dipakai untuk uji). Skrip tidak pernah menggagalkan build: bila paket belum ada, ia dilewati.
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const root = process.env.OCR_ASSETS_ROOT ?? process.cwd();
const out = join(root, 'public', 'ocr');
const force = process.argv.includes('--force');
const langs = (process.env.OCR_LANGS ?? 'eng,ind').split(',').map((s) => s.trim()).filter((s) => /^[a-z_]+$/.test(s));
const nm = (...p) => join(root, 'node_modules', ...p);
const log = (m) => console.log(`[ocr-assets] ${m}`);
const mb = (n) => (n / 1048576).toFixed(1) + ' MB';

function findFiles(dir, name, depth = 4) {
  if (depth < 0 || !existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? findFiles(join(dir, e.name), name, depth - 1) : e.name === name ? [join(dir, e.name)] : []));
}
/** Pilih berkas data bahasa: varian "best_int" (akurat dan ringkas) lebih dulu, lalu "fast", lalu jalur terpendek. */
const rank = (p) => (p.includes('best_int') ? 0 : p.includes('fast') ? 1 : 2);
const pick = (files) => [...files].sort((a, b) => rank(a) - rank(b) || a.length - b.length)[0];

function main() {
  const tess = nm('tesseract.js');
  if (!existsSync(join(tess, 'package.json'))) return log('tesseract.js belum terpasang (npm install); aset OCR dilewati, tool memakai CDN.');
  const manifestPath = join(out, 'manifest.json');
  if (!force && existsSync(manifestPath) && statSync(manifestPath).mtimeMs >= statSync(join(tess, 'package.json')).mtimeMs) return log('aset OCR sudah terbaru.');

  const worker = join(tess, 'dist', 'worker.min.js');
  if (!existsSync(worker)) return log('dist/worker.min.js tidak ditemukan; aset OCR dilewati.');
  let coreDir = nm('tesseract.js-core');
  if (!existsSync(coreDir)) { try { coreDir = dirname(createRequire(join(tess, 'package.json')).resolve('tesseract.js-core/package.json')); } catch { coreDir = ''; } }
  const lstmOnly = process.env.OCR_CORE === 'lstm';
  const cores = coreDir && existsSync(coreDir) ? readdirSync(coreDir).filter((f) => /^tesseract-core.*\.(js|wasm)$/.test(f) && (!lstmOnly || /lstm/.test(f))) : [];
  if (!cores.length) return log('tesseract.js-core tidak ditemukan; aset OCR dilewati.');

  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, 'core'), { recursive: true }); mkdirSync(join(out, 'lang'), { recursive: true });
  let total = 0;
  const cp = (src, dst) => { copyFileSync(src, dst); total += statSync(dst).size; };
  cp(worker, join(out, 'worker.min.js'));
  for (const f of cores) cp(join(coreDir, f), join(out, 'core', f));
  const copied = [];
  for (const l of langs) {
    const src = pick(findFiles(nm('@tesseract.js-data', l), `${l}.traineddata.gz`));
    if (!src) { log(`data bahasa "${l}" tidak ditemukan (npm i -D @tesseract.js-data/${l}); bahasa itu diunduh dari CDN.`); continue; }
    cp(src, join(out, 'lang', `${l}.traineddata.gz`)); copied.push(l);
  }
  writeFileSync(manifestPath, JSON.stringify({ worker: 'worker.min.js', core: 'core', lang: 'lang', langs: copied }, null, 2) + '\n');
  log(`selesai: worker, ${cores.length} berkas inti, bahasa [${copied.join(', ')}] → public/ocr (${mb(total)}).`);
}
try { main(); } catch (e) { log(`gagal menyalin aset OCR (${e instanceof Error ? e.message : e}); tool memakai CDN.`); }
