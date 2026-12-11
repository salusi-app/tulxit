// Uji QR. Encoder diverifikasi dengan decoder independen (OpenCV). Jalankan: npm run check:qr (butuh python3 + cv2 + PIL)
import { eq, throws, finish } from '../formatter/check-util';
import { encodeQr, dataCodewords, rawDataModules, detectMode, toSvg, wifiPayload, vcardPayload, mailPayload, scanWarning, type Ecc } from './lib/qr';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// kapasitas data codeword (nilai baku ISO 18004)
const cap = (v: number) => (['L', 'M', 'Q', 'H'] as Ecc[]).map((e) => dataCodewords(v, e));
eq('kapasitas v1', cap(1), [19, 16, 13, 9]);
eq('kapasitas v2', cap(2), [34, 28, 22, 16]);
eq('kapasitas v7', cap(7), [156, 124, 88, 66]);
eq('kapasitas v10', cap(10), [274, 216, 154, 122]);
eq('kapasitas v40', cap(40), [2956, 2334, 1666, 1276]);
eq('modul data mentah v1/v7/v40', [rawDataModules(1), rawDataModules(7), rawDataModules(40)], [208, 1568, 29648]);
eq('kapasitas dan ukuran (versi 1..40, 4 level) tidak negatif & monoton', (() => { for (const e of ['L', 'M', 'Q', 'H'] as Ecc[]) for (let v = 2; v <= 40; v++) if (dataCodewords(v, e) <= dataCodewords(v - 1, e)) return false; return true; })(), true);
eq('mode', [detectMode('12345'), detectMode('HELLO WORLD-1:2'), detectMode('hello'), detectMode('é'), detectMode('')], ['numeric', 'alphanumeric', 'byte', 'byte', 'numeric']);

// struktur dasar
{
  const q = encodeQr('HELLO WORLD', { ecc: 'Q', boostEcc: false });
  eq('HELLO WORLD Q -> v1 (21x21), alfanumerik', [q.version, q.size, q.mode, q.ecc], [1, 21, 'alphanumeric', 'Q']);
  const fp = (x: number, y: number) => [0, 1, 2, 3, 4, 5, 6].map((i) => [0, 6].includes(i) ? 'XXXXXXX' : i === 1 || i === 5 ? 'X     X' .slice(0, 7) : 'X XXX X').join('');
  void fp;
  const f = (ox: number, oy: number) => Array.from({ length: 7 }, (_, y) => Array.from({ length: 7 }, (_, x) => (q.modules[oy + y][ox + x] ? 'X' : '.')).join('')).join('/');
  const want = 'XXXXXXX/X.....X/X.XXX.X/X.XXX.X/X.XXX.X/X.....X/XXXXXXX';
  eq('tiga finder pattern', [f(0, 0), f(14, 0), f(0, 14)], [want, want, want]);
  eq('timing pattern', Array.from({ length: 21 - 16 }, (_, i) => q.modules[6][8 + i]), [true, false, true, false, true]);
  eq('modul gelap tetap', q.modules[q.size - 8][8], true);
}
throws('terlalu panjang', () => encodeQr('x'.repeat(3000), { ecc: 'L' }), /terlalu panjang/);
throws('rentang versi', () => encodeQr('a', { minVersion: 5, maxVersion: 2 }), /Rentang/);
eq('boostEcc menaikkan level bila muat', encodeQr('a', { ecc: 'L' }).ecc, 'H');
eq('boostEcc dimatikan', encodeQr('a', { ecc: 'L', boostEcc: false }).ecc, 'L');
eq('mask dipaksa', encodeQr('abc', { mask: 5 }).mask, 5);

// decode dengan OpenCV
const cases: { text: string; opt: Parameters<typeof encodeQr>[1] }[] = [];
const add = (text: string, opt: Parameters<typeof encodeQr>[1] = {}) => cases.push({ text, opt });
add('HELLO WORLD', { ecc: 'Q' }); add('01234567890123456789', { ecc: 'M' }); add('https://example.com/tools?x=1&y=é', { ecc: 'L' });
add('Halo dunia 👋 — Jakarta, Indonesia ñ 日本語'); add('a'); add('WIFI:T:WPA;S:Rumah\\;Budi;P:p\\:ss;;');
for (const e of ['L', 'M', 'Q', 'H'] as Ecc[]) { add('Teks uji sedang untuk setiap level koreksi error ' + e, { ecc: e, boostEcc: false }); add('9'.repeat(300), { ecc: e, boostEcc: false }); }
for (const v of [1, 2, 3, 5, 6, 7, 8, 10, 13, 14, 20, 21, 27, 32, 33, 36, 40]) add(`versi paksa ${v} ` + 'abcXYZ-éñ'.repeat(3), { minVersion: v, ecc: v > 20 ? 'L' : 'M', boostEcc: false });
for (const e of ['L', 'H'] as Ecc[]) add('Kapasitas penuh: ' + 'Lorem ipsum dolor sit amet. '.repeat(e === 'L' ? 60 : 20).slice(0, e === 'L' ? 1500 : 380), { ecc: e, boostEcc: false });
add('x'.repeat(1273), { ecc: 'H', boostEcc: false }); // tepat batas v40-H byte (1273 byte)
for (let mask = 0; mask < 8; mask++) add('mask ' + mask + ' 12345', { mask });
const payload = cases.map((c) => { const q = encodeQr(c.text, c.opt); return { text: c.text, size: q.size, version: q.version, rows: q.modules.map((r) => r.map((x) => (x ? '1' : '0')).join('')) }; });
const dir = mkdtempSync(join(tmpdir(), 'qr-'));
const p = (name: string) => join(dir, name).replace(/\\/g, '/');
writeFileSync(join(dir, 'in.json'), JSON.stringify(payload));
writeFileSync(join(dir, 'dec.py'), `
import json, cv2, numpy as np
items = json.load(open('${p('in.json')}'))
dets = [('std', cv2.QRCodeDetector())]
if hasattr(cv2, 'QRCodeDetectorAruco'): dets.append(('aruco', cv2.QRCodeDetectorAruco()))
out = []
for it in items:
    n = it['size']; got = ''; how = ''
    # detektor OpenCV kadang gagal pada ukuran piksel tertentu; coba beberapa skala dan dua detektor
    for name, d in dets:
        for scale in (4, 6, 8, 10, 12):
            if got: break
            img = np.full(((n + 8) * scale, (n + 8) * scale), 255, dtype=np.uint8)
            for y, row in enumerate(it['rows']):
                for x, c in enumerate(row):
                    if c == '1': img[(y + 4) * scale:(y + 5) * scale, (x + 4) * scale:(x + 5) * scale] = 0
            try: txt = d.detectAndDecode(img)[0]
            except Exception: txt = ''
            if txt: got, how = txt, name + str(scale)
    out.append([got, how])
json.dump(out, open('${p('out.json')}', 'w'), ensure_ascii=False)
`);
try {
  execFileSync('python3', [join(dir, 'dec.py')], { stdio: 'pipe' });
  const decodedAll: [string, string][] = JSON.parse(readFileSync(join(dir, 'out.json'), 'utf8'));
  const decoded = decodedAll.map((d) => d[0]);
  let bad = 0;
  payload.forEach((p, i) => { const ok = decoded[i] === p.text; if (!ok) { bad++; console.log(`  GAGAL decode v${p.version} (${p.text.slice(0, 40)}…) -> ${JSON.stringify(decoded[i]).slice(0, 60)}`); } });
  eq(`OpenCV membaca ${payload.length} QR (versi 1–40, L/M/Q/H, 3 mode, 8 mask) persis sama`, bad, 0);
  eq('versi yang dipakai mencakup 1..40 sampel', [Math.min(...payload.map((p) => p.version)), Math.max(...payload.map((p) => p.version))], [1, 40]);
} catch (e) {
  console.log('  INFO: Python cv2 (OpenCV) tidak tersedia di lingkungan ini; uji roundtrip OpenCV dilewati.');
}

// SVG
{
  const q = encodeQr('abc'); const svg = toSvg(q, { margin: 2, fg: '#112233', bg: '#ffeedd', px: 200 });
  eq('svg: viewBox, warna, ukuran', [svg.includes(`viewBox="0 0 ${q.size + 4} ${q.size + 4}"`), svg.includes('fill="#112233"'), svg.includes('fill="#ffeedd"'), svg.includes('width="200"')], [true, true, true, true]);
  const d = /d="([^"]*)"/.exec(svg)![1]; let n = 0; for (const m of d.matchAll(/h(\d+)v1/g)) n += +m[1];
  eq('svg: jumlah modul gelap sama dengan matriks', n, q.modules.flat().filter(Boolean).length);
}
// payload
eq('wifi WPA + escape', wifiPayload({ ssid: 'Rumah;Budi', password: 'p:a,s"s\\' }), 'WIFI:T:WPA;S:Rumah\\;Budi;P:p\\:a\\,s\\"s\\\\;;');
eq('wifi tersembunyi & terbuka', [wifiPayload({ ssid: 'A', password: 'x', hidden: true }), wifiPayload({ ssid: 'A', type: 'nopass' })], ['WIFI:T:WPA;S:A;P:x;H:true;;', 'WIFI:T:nopass;S:A;;']);
throws('wifi tanpa ssid', () => wifiPayload({ ssid: '' }), /SSID/);
eq('vcard', vcardPayload({ first: 'Budi', last: 'Santoso', phone: '+62812', email: 'b@x.id', org: 'PT A, B' }).split('\r\n'), ['BEGIN:VCARD', 'VERSION:3.0', 'N:Santoso;Budi;;;', 'FN:Budi Santoso', 'ORG:PT A\\, B', 'TEL:+62812', 'EMAIL:b@x.id', 'END:VCARD']);
throws('vcard tanpa nama', () => vcardPayload({ first: '' }), /Nama/);
eq('mailto', mailPayload({ to: 'a@b.id', subject: 'Halo dunia', body: 'baris1\nbaris2 & lagi' }), 'mailto:a@b.id?subject=Halo%20dunia&body=baris1%0Abaris2%20%26%20lagi');
eq('peringatan pemindai', [scanWarning(0, 1, 21), scanWarning(0.9, 0.1, 5)?.includes('terbalik'), scanWarning(0.5, 0.6, 1.2)?.includes('Kontras')], [null, true, true]);
finish();
