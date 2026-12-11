// Encoder QR Code (ISO/IEC 18004), versi 1–40, koreksi error L/M/Q/H, mode numerik/alfanumerik/byte (UTF-8).
// Ditulis sendiri tanpa dependensi; keluarannya diverifikasi dengan decoder independen (OpenCV) di uji.

export type Ecc = 'L' | 'M' | 'Q' | 'H';
const ORD: Record<Ecc, number> = { L: 0, M: 1, Q: 2, H: 3 };
const FMT_BITS: Record<Ecc, number> = { L: 1, M: 0, Q: 3, H: 2 };

// Indeks 0 = padding; versi 1..40.
const ECC_PER_BLOCK: number[][] = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
];
const NUM_BLOCKS: number[][] = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
];

export function rawDataModules(ver: number): number {
  let r = (16 * ver + 128) * ver + 64;
  if (ver >= 2) { const n = Math.floor(ver / 7) + 2; r -= (25 * n - 10) * n - 55; if (ver >= 7) r -= 36; }
  return r;
}
export const dataCodewords = (ver: number, ecc: Ecc) => Math.floor(rawDataModules(ver) / 8) - ECC_PER_BLOCK[ORD[ecc]][ver] * NUM_BLOCKS[ORD[ecc]][ver];

// ---------- Segmen ----------
export type Mode = 'numeric' | 'alphanumeric' | 'byte';
const ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
export function detectMode(s: string): Mode { return /^[0-9]*$/.test(s) ? 'numeric' : [...s].every((c) => ALNUM.includes(c)) ? 'alphanumeric' : 'byte'; }
const MODE_BITS: Record<Mode, number> = { numeric: 1, alphanumeric: 2, byte: 4 };
const ccBits = (m: Mode, ver: number) => { const i = ver <= 9 ? 0 : ver <= 26 ? 1 : 2; return { numeric: [10, 12, 14], alphanumeric: [9, 11, 13], byte: [8, 16, 16] }[m][i]; };

class Bits { a: number[] = []; push(v: number, n: number) { for (let i = n - 1; i >= 0; i--) this.a.push((v >>> i) & 1); } }

function encodeData(text: string, mode: Mode, ver: number): { bits: Bits; count: number } {
  const b = new Bits();
  let count: number;
  if (mode === 'byte') { const bytes = new TextEncoder().encode(text); count = bytes.length; b.push(MODE_BITS.byte, 4); b.push(count, ccBits(mode, ver)); for (const x of bytes) b.push(x, 8); }
  else if (mode === 'numeric') { count = text.length; b.push(MODE_BITS.numeric, 4); b.push(count, ccBits(mode, ver)); for (let i = 0; i < count; i += 3) { const g = text.slice(i, i + 3); b.push(parseInt(g, 10), g.length * 3 + 1); } }
  else { count = text.length; b.push(MODE_BITS.alphanumeric, 4); b.push(count, ccBits(mode, ver)); for (let i = 0; i < count; i += 2) { if (i + 1 < count) b.push(ALNUM.indexOf(text[i]) * 45 + ALNUM.indexOf(text[i + 1]), 11); else b.push(ALNUM.indexOf(text[i]), 6); } }
  return { bits: b, count };
}

// ---------- Reed-Solomon GF(256), polinomial 0x11D ----------
const mul = (x: number, y: number) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z & 0xff; };
function rsDivisor(deg: number): number[] { const r = new Array(deg).fill(0); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = mul(root, 0x02); } return r; }
function rsRemainder(data: number[], div: number[]): number[] { const r = new Array(div.length).fill(0); for (const b of data) { const f = b ^ (r.shift() as number); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); } return r; }

export interface Qr { version: number; size: number; ecc: Ecc; mask: number; mode: Mode; modules: boolean[][] }
export interface QrOptions { ecc?: Ecc; minVersion?: number; maxVersion?: number; mask?: number; boostEcc?: boolean }

export function encodeQr(text: string, o: QrOptions = {}): Qr {
  const mode = detectMode(text);
  let ecc: Ecc = o.ecc ?? 'M';
  const minV = o.minVersion ?? 1, maxV = o.maxVersion ?? 40;
  if (minV < 1 || maxV > 40 || minV > maxV) throw new Error('Rentang versi QR tidak valid (1–40).');
  let ver = minV, used = 0;
  for (;; ver++) {
    if (ver > maxV) throw new Error('Teks terlalu panjang untuk QR Code pada level koreksi error ini. Turunkan level (mis. L) atau perpendek teks.');
    used = encodeData(text, mode, ver).bits.a.length;
    if (used <= dataCodewords(ver, ecc) * 8) break;
  }
  if (o.boostEcc !== false) for (const e of ['M', 'Q', 'H'] as Ecc[]) if (ORD[e] > ORD[ecc] && used <= dataCodewords(ver, e) * 8) ecc = e;
  const { bits } = encodeData(text, mode, ver);
  const cap = dataCodewords(ver, ecc) * 8;
  bits.push(0, Math.min(4, cap - bits.a.length));
  bits.push(0, (8 - (bits.a.length % 8)) % 8);
  for (let pad = 0xec; bits.a.length < cap; pad ^= 0xec ^ 0x11) bits.push(pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.a.length; i += 8) data.push(parseInt(bits.a.slice(i, i + 8).join(''), 2));
  const all = addEccAndInterleave(data, ver, ecc);
  return build(ver, ecc, mode, all, o.mask);
}

function addEccAndInterleave(data: number[], ver: number, ecc: Ecc): number[] {
  const nb = NUM_BLOCKS[ORD[ecc]][ver], bl = ECC_PER_BLOCK[ORD[ecc]][ver], raw = Math.floor(rawDataModules(ver) / 8);
  const shortN = nb - (raw % nb), shortLen = Math.floor(raw / nb);
  const blocks: number[][] = []; const div = rsDivisor(bl);
  for (let i = 0, k = 0; i < nb; i++) {
    const d = data.slice(k, k + shortLen - bl + (i < shortN ? 0 : 1)); k += d.length;
    blocks.push([...d, ...(i < shortN ? [-1] : []), ...rsRemainder(d, div)]); // -1 = penanda posisi kosong blok pendek
  }
  const out: number[] = [];
  for (let i = 0; i < blocks[0].length; i++) blocks.forEach((b, j) => { if (i !== shortLen - bl || j >= shortN) out.push(b[i]); });
  return out;
}

function alignPositions(ver: number): number[] {
  if (ver === 1) return [];
  const n = Math.floor(ver / 7) + 2, size = ver * 4 + 17;
  const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
  const r = [6]; for (let p = size - 7; r.length < n; p -= step) r.splice(1, 0, p);
  return r;
}

function build(ver: number, ecc: Ecc, mode: Mode, codewords: number[], forceMask?: number): Qr {
  const size = ver * 4 + 17;
  const m: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const fn: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x: number, y: number, v: boolean) => { m[y][x] = v; fn[y][x] = true; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx: number, cy: number) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
  const ap = alignPositions(ver);
  for (let i = 0; i < ap.length; i++) for (let j = 0; j < ap.length; j++) {
    if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ap[i] + dx, ap[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  const drawFormat = (mask: number) => {
    const d = (FMT_BITS[ecc] << 3) | mask; let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((d << 10) | rem) ^ 0x5412, bit = (i: number) => ((bits >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (ver >= 7) {
    let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) { const c = ((bits >>> i) & 1) !== 0, a = size - 11 + (i % 3), b = Math.floor(i / 3); set(a, b, c); set(b, a, c); }
  }
  // tempatkan codeword zig-zag
  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (!fn[y][x] && i < codewords.length * 8) { m[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0; i++; }
    }
  }
  const applyMask = (mask: number) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const inv = [(x + y) % 2 === 0, y % 2 === 0, x % 3 === 0, (x + y) % 3 === 0, (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, ((x * y) % 2) + ((x * y) % 3) === 0, (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (((x + y) % 2) + ((x * y) % 3)) % 2 === 0][mask];
    if (!fn[y][x] && inv) m[y][x] = !m[y][x]; } };
  let best = forceMask ?? -1;
  if (best < 0) {
    let min = Infinity;
    for (let mask = 0; mask < 8; mask++) { applyMask(mask); drawFormat(mask); const p = penalty(m, size); if (p < min) { min = p; best = mask; } applyMask(mask); }
  }
  applyMask(best); drawFormat(best);
  return { version: ver, size, ecc, mask: best, mode, modules: m };
}

function penalty(m: boolean[][], size: number): number {
  let r = 0;
  const run = (get: (a: number, b: number) => boolean) => {
    for (let a = 0; a < size; a++) {
      let len = 1, hist = '';
      for (let b = 0; b < size; b++) {
        if (b > 0 && get(a, b) === get(a, b - 1)) { len++; } else { if (len >= 5) r += 3 + len - 5; len = 1; }
        hist += get(a, b) ? '1' : '0';
      }
      if (len >= 5) r += 3 + len - 5;
      for (const p of ['00001011101', '10111010000']) { let k = -1; while ((k = hist.indexOf(p, k + 1)) >= 0) r += 40; }
    }
  };
  run((y, x) => m[y][x]); run((x, y) => m[y][x]);
  for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const c = m[y][x]; if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) r += 3; }
  let dark = 0; for (const row of m) for (const c of row) if (c) dark++;
  r += (Math.ceil(Math.abs(dark * 20 - size * size * 10) / (size * size)) - 1) * 10;
  return r;
}

// ---------- Keluaran ----------
export function toSvg(q: Qr, o: { margin?: number; fg?: string; bg?: string; px?: number } = {}): string {
  const margin = o.margin ?? 4, n = q.size + margin * 2, fg = o.fg ?? '#000000', bg = o.bg ?? '#ffffff';
  let d = '';
  for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++) if (q.modules[y][x]) { let w = 1; while (x + w < q.size && q.modules[y][x + w]) w++; d += `M${x + margin},${y + margin}h${w}v1h-${w}z`; x += w - 1; }
  const px = o.px ? ` width="${o.px}" height="${o.px}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}"${px} shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${n}" height="${n}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}

// ---------- Payload ----------
const wifiEsc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
export function wifiPayload(o: { ssid: string; password?: string; type?: 'WPA' | 'WEP' | 'nopass'; hidden?: boolean }): string {
  if (!o.ssid) throw new Error('SSID wajib diisi.');
  const t = o.type ?? 'WPA';
  return `WIFI:T:${t};S:${wifiEsc(o.ssid)};${t === 'nopass' ? '' : `P:${wifiEsc(o.password ?? '')};`}${o.hidden ? 'H:true;' : ''};`;
}
const vEsc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
export function vcardPayload(o: { first: string; last?: string; phone?: string; email?: string; org?: string; url?: string }): string {
  if (!o.first && !o.last) throw new Error('Nama wajib diisi.');
  return ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(o.last ?? '')};${vEsc(o.first)};;;`, `FN:${vEsc([o.first, o.last].filter(Boolean).join(' '))}`, o.org && `ORG:${vEsc(o.org)}`, o.phone && `TEL:${vEsc(o.phone)}`, o.email && `EMAIL:${vEsc(o.email)}`, o.url && `URL:${o.url}`, 'END:VCARD'].filter(Boolean).join('\r\n');
}
export function mailPayload(o: { to: string; subject?: string; body?: string }): string {
  if (!o.to) throw new Error('Alamat email wajib diisi.');
  const q = [o.subject && `subject=${encodeURIComponent(o.subject)}`, o.body && `body=${encodeURIComponent(o.body)}`].filter(Boolean).join('&');
  return `mailto:${o.to}${q ? '?' + q : ''}`;
}

/** Perkiraan apakah kombinasi warna masih bisa dibaca pemindai (perlu kontras dan fg lebih gelap dari bg). */
export function scanWarning(fgLum: number, bgLum: number, ratio: number): string | null {
  if (ratio < 3) return 'Kontras terlalu rendah; banyak pemindai gagal membaca. Pakai minimal 4:1.';
  if (fgLum > bgLum) return 'Warna terbalik (kode lebih terang dari latar). Sebagian pemindai tidak bisa membaca QR terbalik.';
  return null;
}
