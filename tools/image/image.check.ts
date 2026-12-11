// Uji logika Gambar & Base64. Jalankan: npm run check:image (butuh python3 + PIL)
import { eq, throws, finish } from '../formatter/check-util';
import { detectType, bytesToBase64, base64ToBytes, parseDataUri, toDataUri, fitSize, readExif, stripJpeg, stripPng, humanSize, base64Size } from './lib/image';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'img-'));
const py = (code: string) => execFileSync('python3', ['-c', code], { cwd: dir }).toString().trim();
let hasPil = false;
try {
  py(`from PIL import Image`);
  hasPil = true;
} catch {
  console.log('  INFO: Python3 / PIL tidak tersedia di lingkungan ini; pengujian berbasis PIL dilewati.');
}

if (hasPil) {
  // fixture dibuat PIL: JPEG dengan EXIF lengkap + GPS, JPEG tanpa EXIF, PNG dengan tEXt, WebP, GIF, BMP
  py(`
from PIL import Image, ImageDraw, PngImagePlugin
from PIL.TiffImagePlugin import IFDRational
b = bytes((i * 37) % 256 for i in range(80 * 60 * 3))
im = Image.frombytes('RGB', (80, 60), b)
ex = Image.Exif()
ex[0x010f] = 'KameraMerk'; ex[0x0110] = 'Model X1'; ex[0x0131] = 'Perangkat Lunak 1.2'; ex[0x0112] = 6; ex[0x0132] = '2026:11:21 10:30:44'
ex[0x013b] = 'Budi Santoso'
sub = ex.get_ifd(0x8769); sub[0x9003] = '2026:11:21 10:30:40'; sub[0x829a] = 0.008; sub[0x829d] = IFDRational(9, 5); sub[0x920a] = IFDRational(35, 1); sub[0x8827] = 200; sub[0xa434] = 'Lensa 35mm'
g = ex.get_ifd(0x8825); g[1] = 'S'; g[2] = (6.0, 12.0, 30.0); g[3] = 'E'; g[4] = (106.0, 49.0, 12.0); g[5] = 0; g[6] = 25.5
im.save('exif.jpg', quality=90, exif=ex, comment=b'komentar rahasia')
im.save('plain.jpg', quality=90)
pi = PngImagePlugin.PngInfo(); pi.add_text('Author', 'Budi'); pi.add_text('Comment', 'rahasia')
rgba_b = bytes((i * 37) % 256 if i % 4 < 3 else 200 for i in range(80 * 60 * 4))
rgba = Image.frombytes('RGBA', (80, 60), rgba_b)
rgba.save('meta.png', pnginfo=pi, exif=ex)
im.save('a.webp'); im.save('a.gif'); im.save('a.bmp')
`);
}
const f = (n: string) => new Uint8Array(readFileSync(join(dir, n)));

if (hasPil) {
  eq('deteksi tipe', ['exif.jpg', 'meta.png', 'a.webp', 'a.gif', 'a.bmp'].map((n) => detectType(f(n))), ['jpeg', 'png', 'webp', 'gif', 'bmp']);

  // EXIF dibaca benar
  {
    const e = readExif(f('exif.jpg'));
    const t = Object.fromEntries(e.tags.map((x) => [x.name, x.value]));
    eq('EXIF: merk, model, orientasi, tanggal, artis, lensa', [t.Make, t.Model, e.orientation, t.DateTime, t.Artist, t.LensModel, t.DateTimeOriginal], ['KameraMerk', 'Model X1', 6, '2026:11:21 10:30:44', 'Budi Santoso', 'Lensa 35mm', '2026:11:21 10:30:40']);
    eq('EXIF: ISO, f-number (RATIONAL), exposure (DOUBLE), focal length', [t.ISO, t.FNumber, t.ExposureTime, t.FocalLength], ['200', '1.8', '0.008', '35']);
    // GPS: 6°12'30" S = -6.208333 ; 106°49'12" E = 106.82
    eq('GPS: koordinat (S/E) dan ketinggian', [e.gps?.lat, e.gps?.lon, e.gps?.alt], [-6.208333, 106.82, 25.5]);
    eq('JPEG tanpa EXIF', readExif(f('plain.jpg')), { tags: [], hasExif: false });
    throws('bukan JPEG', () => readExif(f('a.gif')), /hanya mendukung JPEG/);
    const trunc = f('exif.jpg').slice(0, 60); eq('JPEG terpotong tidak crash (error jelas atau kosong)', (() => { try { readExif(trunc); return 'ok'; } catch (x) { return /rusak|tidak dikenal/.test(String(x)) ? 'ok' : String(x); } })(), 'ok');
  }
  // strip JPEG: lossless, metadata hilang, piksel sama persis
  {
    const orig = f('exif.jpg'), s = stripJpeg(orig);
    eq('strip: yang dibuang', s.removed.sort(), ['EXIF', 'Komentar']);
    writeFileSync(join(dir, 'stripped.jpg'), s.bytes);
    const out = py(`
from PIL import Image
a = Image.open('exif.jpg'); b = Image.open('stripped.jpg')
print(len(b.getexif()), 'comment' in b.info, a.tobytes() == b.tobytes(), a.size == b.size)
`);
    eq('strip: tanpa EXIF/komentar, piksel identik, ukuran lebih kecil', [out, s.bytes.length < orig.length], ['0 False True True', true]);
    const k = stripJpeg(orig, { keepOrientation: true }); writeFileSync(join(dir, 'keep.jpg'), k.bytes);
    const out2 = py(`
from PIL import Image
im = Image.open('keep.jpg'); e = im.getexif()
print(e.get(0x0112), e.get(0x010f), e.get(0x8825), len(e))
`);
    eq('strip + pertahankan orientasi: hanya orientasi 6 tersisa, GPS hilang', out2, '6 None None 1');
    eq('hasil keepOrientation terbaca pembaca kita', [readExif(k.bytes).orientation, readExif(k.bytes).gps, readExif(k.bytes).tags.length], [6, undefined, 1]);
    eq('strip file tanpa metadata -> tak berubah isi', Buffer.from(stripJpeg(f('plain.jpg')).bytes).equals(Buffer.from(f('plain.jpg'))), true);
    const dec = (n: string) => py(`from PIL import Image;import hashlib;print(hashlib.md5(Image.open('${n}').tobytes()).hexdigest())`);
    eq('decode piksel keepOrientation = asli', dec('keep.jpg'), dec('exif.jpg'));
    throws('strip bukan JPEG', () => stripJpeg(f('a.gif')), /Bukan berkas JPEG/);
  }
  // strip PNG
  {
    const orig = f('meta.png'), s = stripPng(orig); writeFileSync(join(dir, 'clean.png'), s.bytes);
    eq('PNG: chunk dibuang', s.removed.some((x) => x.startsWith('Teks')) && s.removed.includes('EXIF'), true);
    const out = py(`
from PIL import Image
a = Image.open('meta.png'); b = Image.open('clean.png'); b.load()
print(a.tobytes() == b.tobytes(), len(b.info.get('exif', b'')), 'Author' in b.info, b.mode)
`);
    eq('PNG: piksel (RGBA) identik, tanpa teks/EXIF', out, 'True 0 False RGBA');
    throws('PNG terpotong', () => stripPng(orig.slice(0, orig.length - 20)), /rusak/);
  }
}

eq('deteksi svg/pdf/ico/avif/tak dikenal', [detectType(new TextEncoder().encode('<?xml version="1.0"?><svg xmlns=""/>')), detectType(new TextEncoder().encode('  <svg/>')), detectType(new TextEncoder().encode('%PDF-1.7')), detectType(Uint8Array.from([0, 0, 1, 0, 1, 0])), detectType(Uint8Array.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66])), detectType(new TextEncoder().encode('hello'))], ['svg', 'svg', 'pdf', 'ico', 'avif', null]);

// base64 & data URI
{
  const png = hasPil ? f('meta.png') : new TextEncoder().encode('PNG sample data 12345');
  const b64 = bytesToBase64(png);
  if (hasPil) eq('base64 sama dengan python', b64, py(`import base64;print(base64.b64encode(open('meta.png','rb').read()).decode())`));
  eq('bolak-balik biner 0..255 + ukuran besar', (() => { const a = Uint8Array.from({ length: 300000 }, (_, i) => i % 256); return Buffer.from(base64ToBytes(bytesToBase64(a))).equals(Buffer.from(a)); })(), true);
  eq('base64 url-safe, spasi/newline, tanpa padding', [Buffer.from(base64ToBytes('SGFs\nbG8-_w')).toString('hex'), new TextDecoder().decode(base64ToBytes('SGFsbG8')), new TextDecoder().decode(base64ToBytes('SGFsbG8='))], ['48616c6c6f3eff', 'Hallo', 'Hallo']);
  throws('base64 rusak: karakter', () => base64ToBytes('abc$'), /karakter di luar/);
  throws('base64 rusak: panjang', () => base64ToBytes('abcde'), /sisa 1 karakter/);
  const du = toDataUri(png, 'image/png'); const p = parseDataUri(du);
  eq('data URI bolak-balik', [p.mime, p.hadPrefix, Buffer.from(p.bytes).equals(Buffer.from(png))], ['image/png', true, true]);
  eq('data URI tanpa base64 (URL-encoded) & tanpa awalan', [new TextDecoder().decode(parseDataUri('data:text/plain,Halo%20dunia').bytes), parseDataUri(b64).hadPrefix, parseDataUri('data:image/svg+xml;charset=utf-8;base64,' + btoa('<svg/>')).mime], ['Halo dunia', false, 'image/svg+xml']);
  eq('ukuran dari panjang base64', [base64Size(b64.length, (b64.match(/=+$/) ?? [''])[0].length) === png.length, humanSize(512), humanSize(1536), humanSize(5 * 1048576)], [true, '512 B', '1.5 KB', '5.00 MB']);
}
// fitSize
eq('fitSize: batas lebar', fitSize(4000, 3000, { maxW: 1000 }), { w: 1000, h: 750 });
eq('fitSize: batas lebar+tinggi (yang terketat)', fitSize(4000, 3000, { maxW: 1000, maxH: 500 }), { w: 667, h: 500 });
eq('fitSize: tidak memperbesar secara default', fitSize(400, 300, { maxW: 1000 }), { w: 400, h: 300 });
eq('fitSize: boleh memperbesar', fitSize(400, 300, { maxW: 800, noUpscale: false }), { w: 800, h: 600 });
eq('fitSize: tanpa batas = asli; minimum 1px', [fitSize(10, 10, {}), fitSize(1000, 1, { maxW: 10 })], [{ w: 10, h: 10 }, { w: 10, h: 1 }]);
throws('fitSize ukuran nol', () => fitSize(0, 5, {}), /tidak valid/);
finish();
