// Prapemrosesan piksel untuk OCR (fungsi murni di atas buffer RGBA, mudah diuji tanpa browser).
// Urutan: abu-abu → kontras otomatis → hitam-putih (Otsu) → balik warna. Tanpa opsi aktif, gambar dipakai apa adanya.
export type Rotation = 0 | 90 | 180 | 270;
export type ScaleMode = 'auto' | '1' | '2' | '3';
export interface PixelOpts { contrast: boolean; binarize: boolean; invert: boolean }

/** Sisi terpanjang maksimum (canvas di perangkat seluler dibatasi sekitar 16 juta piksel). */
export const MAX_SIDE = 4096;

export interface ScalePlan { w: number; h: number; factor: number }
/** Menentukan ukuran akhir. Teks kecil diperbesar (Tesseract paling akurat pada tinggi huruf ±20–30 px); gambar raksasa diperkecil. */
export function planScale(w: number, h: number, mode: ScaleMode): ScalePlan {
  const long = Math.max(w, h, 1);
  let factor = mode === 'auto' ? (long < 800 ? 3 : long < 1600 ? 2 : 1) : Number(mode);
  factor = Math.min(factor, MAX_SIDE / long); // jangan melewati batas sisi
  if (mode === 'auto' && long > MAX_SIDE) factor = MAX_SIDE / long;
  return { w: Math.max(1, Math.round(w * factor)), h: Math.max(1, Math.round(h * factor)), factor };
}
/** Ukuran setelah rotasi (90/270 menukar lebar dan tinggi). */
export const rotatedSize = (w: number, h: number, r: Rotation) => (r === 90 || r === 270 ? { w: h, h: w } : { w, h });

const clamp8 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

export function grayscale(d: Uint8ClampedArray) {
  for (let i = 0; i < d.length; i += 4) { const y = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]); d[i] = d[i + 1] = d[i + 2] = y; }
}
function histogram(d: Uint8ClampedArray): { h: Uint32Array; n: number } {
  const h = new Uint32Array(256); let n = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] === 0) continue; h[d[i]]++; n++; } // piksel transparan tidak dihitung
  return { h, n };
}
/** Regangkan histogram abu-abu ke 0..255 dengan memotong `clip` (pecahan) di kedua ujung. Mengembalikan batas yang dipakai. */
export function autoContrast(d: Uint8ClampedArray, clip = 0.01): { lo: number; hi: number } {
  const { h, n } = histogram(d);
  if (!n) return { lo: 0, hi: 255 };
  const cut = Math.floor(n * clip);
  let lo = 0, hi = 255, acc = 0;
  for (; lo < 255; lo++) { acc += h[lo]; if (acc > cut) break; }
  acc = 0;
  for (; hi > 0; hi--) { acc += h[hi]; if (acc > cut) break; }
  if (hi <= lo) return { lo, hi };
  const k = 255 / (hi - lo);
  for (let i = 0; i < d.length; i += 4) { const v = clamp8(Math.round((d[i] - lo) * k)); d[i] = d[i + 1] = d[i + 2] = v; }
  return { lo, hi };
}
/** Ambang global Otsu (memaksimalkan varians antar-kelas) pada histogram abu-abu. */
export function otsu(d: Uint8ClampedArray): number {
  const { h, n } = histogram(d);
  if (!n) return 128;
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * h[i];
  let wB = 0, sumB = 0, best = -1, thr = 128;
  for (let t = 0; t < 256; t++) {
    wB += h[t]; if (!wB) continue;
    const wF = n - wB; if (!wF) break;
    sumB += t * h[t];
    const mB = sumB / wB, mF = (sum - sumB) / wF, between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) { best = between; thr = t; }
  }
  return thr;
}
export function binarize(d: Uint8ClampedArray, t: number) {
  for (let i = 0; i < d.length; i += 4) { const v = d[i] > t ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = v; }
}
export function invert(d: Uint8ClampedArray) {
  for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
}
/** Latar transparan (mis. PNG tangkapan layar) dijadikan putih sebelum diproses agar tidak terbaca hitam. */
export function flattenAlpha(d: Uint8ClampedArray) {
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]; if (a === 255) continue;
    const k = a / 255;
    d[i] = Math.round(d[i] * k + 255 * (1 - k)); d[i + 1] = Math.round(d[i + 1] * k + 255 * (1 - k)); d[i + 2] = Math.round(d[i + 2] * k + 255 * (1 - k)); d[i + 3] = 255;
  }
}
export function processPixels(d: Uint8ClampedArray, o: PixelOpts) {
  flattenAlpha(d);
  if (!o.contrast && !o.binarize && !o.invert) return;
  grayscale(d);
  if (o.contrast) autoContrast(d);
  if (o.binarize) binarize(d, otsu(d));
  if (o.invert) invert(d);
}
