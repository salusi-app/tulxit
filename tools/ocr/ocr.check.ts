// Uji bagian murni tool Image to Text: piksel, teks, perencana aset, dan skrip penyalin aset (pada pohon node_modules palsu).
// Mesin Tesseract.js dan UI diuji terpisah di browser. Jalankan: npm run check:ocr
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { eq, finish } from '../formatter/check-util';
import { LANGS, OCR_BASE, PSM_VALUE, isLang, parseManifest, planAssets, toProgress } from './lib/engine';
import { MAX_SIDE, autoContrast, binarize, flattenAlpha, grayscale, invert, otsu, planScale, processPixels, rotatedSize } from './lib/pixels';
import { cleanText, textStats } from './lib/text';

const px = (...v: number[]) => new Uint8ClampedArray(v.flatMap((g) => [g, g, g, 255]));
const gray = (d: Uint8ClampedArray) => Array.from({ length: d.length / 4 }, (_, i) => d[i * 4]);

// --- skala
eq('planScale: teks kecil diperbesar 3x/2x, sedang 1x', [planScale(500, 300, 'auto').factor, planScale(1000, 700, 'auto').factor, planScale(2000, 1500, 'auto').factor], [3, 2, 1]);
eq('planScale: gambar raksasa diperkecil ke MAX_SIDE', [planScale(8000, 4000, 'auto').w, planScale(8000, 4000, 'auto').h], [MAX_SIDE, 2048]);
eq('planScale: faktor manual dibatasi MAX_SIDE', [planScale(3000, 1000, '3').w, planScale(1000, 500, '2')], [MAX_SIDE, { w: 2000, h: 1000, factor: 2 }]);
eq('planScale: tidak pernah 0 atau NaN', [planScale(0, 0, 'auto'), planScale(1, 1, '1')].every((p) => p.w >= 1 && p.h >= 1 && Number.isFinite(p.factor)), true);
eq('rotatedSize menukar sisi pada 90/270', [rotatedSize(40, 10, 0), rotatedSize(40, 10, 90), rotatedSize(40, 10, 180), rotatedSize(40, 10, 270)], [{ w: 40, h: 10 }, { w: 10, h: 40 }, { w: 40, h: 10 }, { w: 10, h: 40 }]);

// --- piksel
{ const d = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255]); grayscale(d);
  eq('grayscale: bobot luminans', gray(d), [76, 150, 29]); eq('grayscale: R=G=B dan alfa tetap', [d[0] === d[1] && d[1] === d[2], d[3]], [true, 255]); }
{ const d = px(100, 120, 140, 160); const r = autoContrast(d, 0);
  eq('autoContrast: meregangkan ke 0..255', [r, gray(d)[0], gray(d)[3]], [{ lo: 100, hi: 160 }, 0, 255]);
  const flat = px(90, 90, 90); eq('autoContrast: gambar rata tidak diubah', [autoContrast(flat), gray(flat)], [{ lo: 90, hi: 90 }, [90, 90, 90]]);
  const noisy = px(...Array(98).fill(128), 0, 255); autoContrast(noisy, 0.01); eq('autoContrast: pencilan 1% dipotong', gray(noisy).slice(0, 98).every((v) => v === 128), true); }
{ const bimodal = px(...Array(50).fill(30), ...Array(50).fill(200)); const t = otsu(bimodal);
  eq('otsu: ambang di antara dua puncak', t >= 30 && t < 200, true);
  binarize(bimodal, t); eq('binarize: hanya 0 dan 255', [...new Set(gray(bimodal))].sort((a, b) => a - b), [0, 255]);
  eq('otsu: gambar kosong/rata tidak melempar', [otsu(new Uint8ClampedArray(0)), typeof otsu(px(10, 10, 10))], [128, 'number']); }
{ const d = new Uint8ClampedArray([10, 20, 30, 255]); invert(d); eq('invert: RGB dibalik, alfa tetap', Array.from(d), [245, 235, 225, 255]); }
{ const d = new Uint8ClampedArray([0, 0, 0, 0, 0, 0, 0, 128]); flattenAlpha(d);
  eq('flattenAlpha: transparan jadi putih, setengah transparan terang, alfa penuh', [Array.from(d.slice(0, 4)), d[7], d[4] > 120 && d[4] < 135], [[255, 255, 255, 255], 255, true]); }
{ const d = new Uint8ClampedArray([200, 10, 10, 255, 30, 30, 30, 255]); const copy = d.slice(); processPixels(d, { contrast: false, binarize: false, invert: false });
  eq('processPixels tanpa opsi: warna asli dipertahankan', Array.from(d), Array.from(copy));
  const p = px(60, 60, 200, 200); processPixels(p, { contrast: true, binarize: true, invert: false }); eq('processPixels kontras + hitam-putih', gray(p), [0, 0, 255, 255]);
  const q = px(60, 60, 200, 200); processPixels(q, { contrast: true, binarize: true, invert: true }); eq('processPixels + balik warna', gray(q), [255, 255, 0, 0]); }

// --- teks
eq('cleanText: \\f penutup Tesseract dan CRLF dibuang', cleanText('Halo\r\nDunia\n\f', { joinLines: false, cleanSpaces: false }), 'Halo\nDunia');
eq('cleanText: tanpa opsi tidak menyentuh spasi dalam', cleanText('a   b\n  c', { joinLines: false, cleanSpaces: false }), 'a   b\n  c');
eq('cleanText: cleanSpaces merapikan spasi, tepi baris, dan baris kosong berlebih', cleanText('  a   b \t c \n\n\n\n  d  ', { joinLines: false, cleanSpaces: true }), 'a b c\n\nd');
eq('cleanText: joinLines menyambung baris dalam paragraf', cleanText('Baris satu\nbaris dua\n\nParagraf dua\nlanjut', { joinLines: true, cleanSpaces: true }), 'Baris satu baris dua\n\nParagraf dua lanjut');
eq('cleanText: kata terpotong tanda hubung disatukan hanya bila lanjutannya huruf kecil', cleanText('peng-\nolahan data\nA-\nB', { joinLines: true, cleanSpaces: true }), 'pengolahan data A- B');
eq('cleanText: joinLines tanpa cleanSpaces tetap memangkas tepi baris', cleanText(' a \n b ', { joinLines: true, cleanSpaces: false }), 'a b');
eq('cleanText: kosong tetap kosong', [cleanText('', { joinLines: true, cleanSpaces: true }), cleanText('\n\f', { joinLines: false, cleanSpaces: false })], ['', '']);
eq('textStats', [textStats(''), textStats('satu dua\n\ntiga empat lima')], [{ chars: 0, words: 0, lines: 0 }, { chars: 20, words: 5, lines: 2 }]);

// --- bahasa dan PSM
eq('daftar bahasa: id unik, kode valid', new Set(LANGS.map((l) => l.id)).size === LANGS.length && LANGS.every((l) => /^[a-z_]+(\+[a-z_]+)*$/.test(l.id)), true);
eq('isLang', [isLang('ind+eng'), isLang('xx'), isLang(3)], [true, false, false]);
eq('PSM bernilai 3/6/7/11', PSM_VALUE, { auto: '3', block: '6', line: '7', sparse: '11' });

// --- manifest dan rencana aset
const good = { worker: 'worker.min.js', core: 'core/', lang: 'lang', langs: ['eng', 'ind'] };
eq('parseManifest: sah (garis miring akhir dibuang)', parseManifest(good), { worker: 'worker.min.js', core: 'core', lang: 'lang', langs: ['eng', 'ind'] });
eq('parseManifest: menolak bentuk salah, jalur berbahaya, dan kode bahasa aneh', [null, 5, {}, { ...good, worker: '../x.js' }, { ...good, core: '/abs' }, { ...good, lang: 'a b' }, { ...good, langs: ['E N'] }, { ...good, langs: 'eng' }].map((m) => parseManifest(m)), Array(8).fill(null));
const man = parseManifest(good)!;
eq('planAssets: tanpa manifest = CDN bawaan (tidak ada jalur)', planAssets(['eng'], null, 'https://x.test'), { local: false });
eq('planAssets: semua bahasa lokal -> jalur absolut', planAssets(['ind', 'eng'], man, 'https://x.test'), { workerPath: 'https://x.test/ocr/worker.min.js', corePath: 'https://x.test/ocr/core', langPath: 'https://x.test/ocr/lang', local: true });
eq('planAssets: bahasa non-lokal -> worker/inti lokal, data bahasa dari CDN', planAssets(['eng', 'jpn'], man, 'https://x.test'), { workerPath: 'https://x.test/ocr/worker.min.js', corePath: 'https://x.test/ocr/core', local: false });
eq('planAssets: jalur absolut meskipun origin berpath/port', planAssets(['eng'], man, 'http://localhost:3000').workerPath, 'http://localhost:3000/ocr/worker.min.js');
eq('OCR_BASE diawali dan diakhiri /', [OCR_BASE.startsWith('/'), OCR_BASE.endsWith('/')], [true, true]);
eq('toProgress: status Tesseract.js dipetakan', ['loading tesseract core', 'initializing tesseract', 'loading language traineddata', 'initializing api', 'recognizing text', 'xyz'].map((s) => toProgress({ status: s, progress: 0.5 }).stage), ['core', 'init', 'lang', 'init', 'recognize', 'other']);
eq('toProgress: nilai dibatasi 0..1 dan NaN -> 0', [toProgress({ progress: 9 }).value, toProgress({ progress: -1 }).value, toProgress({ progress: NaN }).value, toProgress({}).value], [1, 0, 0, 0]);

// --- skrip penyalin aset pada pohon palsu
const script = resolve(__dirname, '../../scripts/copy-ocr-assets.mjs');
const tmp = mkdtempSync(join(tmpdir(), 'tulxit-ocr-'));
const put = (root: string, rel: string, c = 'x') => { const p = join(root, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, c); };
const run = (root: string, extra: string[] = [], env: Record<string, string> = {}) => spawnSync('node', [script, ...extra], { env: { ...process.env, OCR_ASSETS_ROOT: root, ...env }, encoding: 'utf8' });
const tree = (root: string) => { const out = join(root, 'public', 'ocr'); const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)).map((f) => `${e.name}/${f}`) : [e.name])); return existsSync(out) ? walk(out).sort() : []; };
{ const r = join(tmp, 'a');
  put(r, 'node_modules/tesseract.js/package.json', '{}'); put(r, 'node_modules/tesseract.js/dist/worker.min.js', 'WORKER');
  for (const f of ['tesseract-core.wasm.js', 'tesseract-core-simd.wasm.js', 'tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js', 'README.md', 'package.json']) put(r, `node_modules/tesseract.js-core/${f}`);
  for (const [d, c] of [['4.0.0', 'STD'], ['4.0.0_best_int', 'BEST'], ['4.0.0_fast', 'FAST']]) put(r, `node_modules/@tesseract.js-data/eng/${d}/eng.traineddata.gz`, c);
  put(r, 'node_modules/@tesseract.js-data/ind/4.0.0/ind.traineddata.gz', 'IND');
  const res = run(r);
  eq('skrip: berjalan tanpa error', res.status, 0, res.stderr);
  eq('skrip: berkas yang disalin (inti tanpa README/package.json)', tree(r), ['core/tesseract-core-lstm.wasm.js', 'core/tesseract-core-relaxedsimd-lstm.wasm.js', 'core/tesseract-core-simd-lstm.wasm.js', 'core/tesseract-core-simd.wasm.js', 'core/tesseract-core.wasm.js', 'lang/eng.traineddata.gz', 'lang/ind.traineddata.gz', 'manifest.json', 'worker.min.js']);
  eq('skrip: memilih varian best_int, lalu varian yang ada', [readFileSync(join(r, 'public/ocr/lang/eng.traineddata.gz'), 'utf8'), readFileSync(join(r, 'public/ocr/lang/ind.traineddata.gz'), 'utf8')], ['BEST', 'IND']);
  const mf = JSON.parse(readFileSync(join(r, 'public/ocr/manifest.json'), 'utf8'));
  eq('skrip: manifest lolos parseManifest dan memuat bahasa tersalin', [parseManifest(mf)?.langs, mf.worker], [['eng', 'ind'], 'worker.min.js']);
  put(r, 'public/ocr/basi.txt'); run(r, ['--force']); eq('skrip: --force membersihkan berkas basi', existsSync(join(r, 'public/ocr/basi.txt')), false);
  const again = run(r); eq('skrip: tanpa --force dilewati bila sudah terbaru', again.stdout.includes('sudah terbaru'), true);
  const lstm = run(r, ['--force'], { OCR_CORE: 'lstm' }); eq('skrip: OCR_CORE=lstm hanya menyalin varian LSTM', [lstm.status, tree(r).filter((f) => f.startsWith('core/')).every((f) => /lstm/.test(f))], [0, true]);
  const more = run(r, ['--force'], { OCR_LANGS: 'eng,jpn' }); eq('skrip: bahasa yang paketnya tak ada hanya diperingatkan', [more.status, more.stdout.includes('"jpn"'), JSON.parse(readFileSync(join(r, 'public/ocr/manifest.json'), 'utf8')).langs], [0, true, ['eng']]); }
{ const r = join(tmp, 'b'); mkdirSync(r, { recursive: true }); const res = run(r);
  eq('skrip: tanpa tesseract.js dilewati (exit 0, tidak membuat public/ocr)', [res.status, existsSync(join(r, 'public/ocr')), res.stdout.includes('belum terpasang')], [0, false, true]); }
{ const r = join(tmp, 'c'); put(r, 'node_modules/tesseract.js/package.json', '{}'); put(r, 'node_modules/tesseract.js/dist/worker.min.js'); put(r, 'node_modules/tesseract.js/node_modules/tesseract.js-core/package.json', '{"name":"tesseract.js-core"}'); put(r, 'node_modules/tesseract.js/node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js'); put(r, 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz');
  const res = run(r); eq('skrip: inti bersarang di dalam tesseract.js ditemukan', [res.status, tree(r).includes('core/tesseract-core-lstm.wasm.js')], [0, true], res.stdout); }
{ const r = join(tmp, 'd'); put(r, 'node_modules/tesseract.js/package.json', '{}'); put(r, 'node_modules/tesseract.js/dist/worker.min.js'); const res = run(r);
  eq('skrip: tanpa inti dilewati tanpa merusak', [res.status, existsSync(join(r, 'public/ocr/manifest.json'))], [0, false]); }
rmSync(tmp, { recursive: true, force: true });
finish();
