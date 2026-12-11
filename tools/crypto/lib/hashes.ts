// Algoritma hash. SHA-1/2 memakai Web Crypto; sisanya implementasi murni TypeScript
// (diuji silang dengan OpenSSL/Python lewat `npm run check:crypto`). BLAKE3 memakai hash-wasm (lazy).
import { buf, concat, fromHex } from './bytes';

export interface HashAlgo {
  id: string;
  label: string;
  block: number; // ukuran blok (byte), dipakai HMAC
  weak?: string; // pesan peringatan bila lemah
  hmac: boolean; // false = tidak bermakna untuk HMAC (CRC32)
  fn: (d: Uint8Array) => Promise<Uint8Array>;
}

const rotl = (x: number, n: number) => ((x << n) | (x >>> (32 - n))) >>> 0;
const add = (...v: number[]) => v.reduce((a, b) => (a + b) >>> 0, 0);

/** Padding gaya MD (little-endian panjang), kelipatan 64 byte. */
function padLE(data: Uint8Array): Uint8Array {
  const len = data.length;
  const total = (((len + 8) >> 6) + 1) << 6;
  const out = new Uint8Array(total);
  out.set(data);
  out[len] = 0x80;
  const dv = new DataView(out.buffer);
  dv.setUint32(total - 8, (len << 3) >>> 0, true);
  dv.setUint32(total - 4, Math.floor(len / 0x20000000), true);
  return out;
}

function wordsToBytesLE(h: number[]): Uint8Array {
  const out = new Uint8Array(h.length * 4);
  const dv = new DataView(out.buffer);
  h.forEach((v, i) => dv.setUint32(i * 4, v >>> 0, true));
  return out;
}

export function md5(data: Uint8Array): Uint8Array {
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const m = padLE(data);
  const dv = new DataView(m.buffer);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let off = 0; off < m.length; off += 64) {
    const M = Array.from({ length: 16 }, (_, i) => dv.getUint32(off + i * 4, true));
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F: number, g: number;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = add(F, A, K[i], M[g]);
      A = D; D = C; C = B;
      B = add(B, rotl(F, S[(i >> 4) * 4 + (i % 4)]));
    }
    a0 = add(a0, A); b0 = add(b0, B); c0 = add(c0, C); d0 = add(d0, D);
  }
  return wordsToBytesLE([a0, b0, c0, d0]);
}

export function crc32(data: Uint8Array): number {
  let c: number, crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = (crc ^ data[i]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ---- RIPEMD-160 ----
const RL = [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15, 7,4,13,1,10,6,15,3,12,0,9,5,2,14,11,8, 3,10,14,4,9,15,8,1,2,7,0,6,13,11,5,12, 1,9,11,10,0,8,12,4,13,3,7,15,14,5,6,2, 4,0,5,9,7,12,2,10,14,1,3,8,11,6,15,13];
const RR = [5,14,7,0,9,2,11,4,13,6,15,8,1,10,3,12, 6,11,3,7,0,13,5,10,14,15,8,12,4,9,1,2, 15,5,1,3,7,14,6,9,11,8,12,2,10,0,4,13, 8,6,4,1,3,11,15,0,5,12,2,13,9,7,10,14, 12,15,10,4,1,5,8,7,6,2,13,14,0,3,9,11];
const SL = [11,14,15,12,5,8,7,9,11,13,14,15,6,7,9,8, 7,6,8,13,11,9,7,15,7,12,15,9,11,7,13,12, 11,13,6,7,14,9,13,15,14,8,13,6,5,12,7,5, 11,12,14,15,14,15,9,8,9,14,5,6,8,6,5,12, 9,15,5,11,6,8,13,12,5,12,13,14,11,8,5,6];
const SR = [8,9,9,11,13,15,15,5,7,7,8,11,14,14,12,6, 9,13,15,7,12,8,9,11,7,7,12,7,6,15,13,11, 9,7,15,11,8,6,6,14,12,13,5,14,13,13,7,5, 15,5,8,11,14,14,6,14,6,9,12,9,12,5,15,8, 8,5,12,9,12,5,14,6,8,13,6,5,15,13,11,11];
const KL = [0x00000000, 0x5a827999, 0x6ed9eba1, 0x8f1bbcdc, 0xa953fd4e];
const KR = [0x50a28be6, 0x5c4dd124, 0x6d703ef3, 0x7a6d76e9, 0x00000000];
const rf = (j: number, x: number, y: number, z: number) =>
  j < 16 ? x ^ y ^ z : j < 32 ? (x & y) | (~x & z) : j < 48 ? (x | ~y) ^ z : j < 64 ? (x & z) | (y & ~z) : x ^ (y | ~z);

export function ripemd160(data: Uint8Array): Uint8Array {
  const m = padLE(data);
  const dv = new DataView(m.buffer);
  let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
  for (let off = 0; off < m.length; off += 64) {
    const X = Array.from({ length: 16 }, (_, i) => dv.getUint32(off + i * 4, true));
    let a = h0, b = h1, c = h2, d = h3, e = h4, a2 = h0, b2 = h1, c2 = h2, d2 = h3, e2 = h4;
    for (let j = 0; j < 80; j++) {
      const r = j >> 4;
      let t = add(rotl(add(a, rf(j, b, c, d) >>> 0, X[RL[j]], KL[r]), SL[j]), e);
      a = e; e = d; d = rotl(c, 10); c = b; b = t;
      t = add(rotl(add(a2, rf(79 - j, b2, c2, d2) >>> 0, X[RR[j]], KR[r]), SR[j]), e2);
      a2 = e2; e2 = d2; d2 = rotl(c2, 10); c2 = b2; b2 = t;
    }
    const t = add(h1, c, d2);
    h1 = add(h2, d, e2); h2 = add(h3, e, a2); h3 = add(h4, a, b2); h4 = add(h0, b, c2); h0 = t;
  }
  return wordsToBytesLE([h0, h1, h2, h3, h4]);
}

// ---- Keccak / SHA-3 (lane 64-bit memakai BigInt; cukup untuk input teks dan file kecil) ----
const M64 = (1n << 64n) - 1n;
const rotl64 = (x: bigint, n: number) => (n === 0 ? x : ((x << BigInt(n)) | (x >> BigInt(64 - n))) & M64);
const KECCAK_RC: bigint[] = (() => {
  const rc: bigint[] = [];
  let lfsr = 1;
  for (let i = 0; i < 24; i++) {
    let v = 0n;
    for (let j = 0; j < 7; j++) {
      const bit = lfsr & 1;
      lfsr = lfsr & 0x80 ? ((lfsr << 1) ^ 0x71) & 0xff : (lfsr << 1) & 0xff;
      if (bit) v ^= 1n << BigInt((1 << j) - 1);
    }
    rc.push(v);
  }
  return rc;
})();
const KECCAK_ROT: number[] = (() => {
  const r = new Array<number>(25).fill(0);
  let x = 1, y = 0;
  for (let t = 0; t < 24; t++) {
    r[x + 5 * y] = (((t + 1) * (t + 2)) / 2) % 64;
    [x, y] = [y, (2 * x + 3 * y) % 5];
  }
  return r;
})();

function keccakF(A: bigint[]): void {
  for (let round = 0; round < 24; round++) {
    const C = [0, 1, 2, 3, 4].map((x) => A[x] ^ A[x + 5] ^ A[x + 10] ^ A[x + 15] ^ A[x + 20]);
    for (let x = 0; x < 5; x++) {
      const D = C[(x + 4) % 5] ^ rotl64(C[(x + 1) % 5], 1);
      for (let y = 0; y < 5; y++) A[x + 5 * y] ^= D;
    }
    const B = new Array<bigint>(25).fill(0n);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = rotl64(A[x + 5 * y], KECCAK_ROT[x + 5 * y]);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) A[x + 5 * y] = B[x + 5 * y] ^ (~B[((x + 1) % 5) + 5 * y] & M64 & B[((x + 2) % 5) + 5 * y]);
    A[0] ^= KECCAK_RC[round];
  }
}

export function sha3(data: Uint8Array, bits: 224 | 256 | 384 | 512): Uint8Array {
  const rate = 200 - 2 * (bits / 8);
  const padded = new Uint8Array(Math.floor(data.length / rate) * rate + rate);
  padded.set(data);
  padded[data.length] ^= 0x06;
  padded[padded.length - 1] ^= 0x80;
  const A = new Array<bigint>(25).fill(0n);
  for (let off = 0; off < padded.length; off += rate) {
    const dv = new DataView(padded.buffer, off, rate);
    for (let i = 0; i < rate / 8; i++) A[i] ^= dv.getBigUint64(i * 8, true);
    keccakF(A);
  }
  const out = new Uint8Array(200);
  const dv = new DataView(out.buffer);
  A.forEach((v, i) => dv.setBigUint64(i * 8, v, true));
  return out.slice(0, bits / 8);
}

// ---- BLAKE2b ----
const B2_IV = [0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n, 0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n];
const B2_SIGMA = [
  [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15], [14,10,4,8,9,15,13,6,1,12,0,2,11,7,5,3], [11,8,12,0,5,2,15,13,10,14,3,6,7,1,9,4],
  [7,9,3,1,13,12,11,14,2,6,5,10,4,0,15,8], [9,0,5,7,2,4,10,15,14,1,11,12,6,8,3,13], [2,12,6,10,0,11,8,3,4,13,7,5,15,14,1,9],
  [12,5,1,15,14,13,4,10,0,7,6,3,9,2,8,11], [13,11,7,14,12,1,3,9,5,0,15,4,8,6,2,10], [6,15,14,9,11,3,0,8,12,2,13,7,1,4,10,5],
  [10,2,8,4,7,6,1,5,15,11,9,14,3,12,13,0],
];
const rotr64 = (x: bigint, n: number) => ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M64;

export function blake2b(data: Uint8Array, outLen = 64): Uint8Array {
  const h = B2_IV.slice();
  h[0] ^= 0x01010000n ^ BigInt(outLen);
  const nBlocks = Math.max(1, Math.ceil(data.length / 128));
  const padded = new Uint8Array(nBlocks * 128);
  padded.set(data);
  const dv = new DataView(padded.buffer);
  for (let b = 0; b < nBlocks; b++) {
    const last = b === nBlocks - 1;
    const t = BigInt(last ? data.length : (b + 1) * 128);
    const m = Array.from({ length: 16 }, (_, i) => dv.getBigUint64(b * 128 + i * 8, true));
    const v = [...h, ...B2_IV];
    v[12] ^= t & M64;
    if (last) v[14] ^= M64;
    const G = (a: number, bb: number, c: number, d: number, x: bigint, y: bigint) => {
      v[a] = (v[a] + v[bb] + x) & M64; v[d] = rotr64(v[d] ^ v[a], 32);
      v[c] = (v[c] + v[d]) & M64; v[bb] = rotr64(v[bb] ^ v[c], 24);
      v[a] = (v[a] + v[bb] + y) & M64; v[d] = rotr64(v[d] ^ v[a], 16);
      v[c] = (v[c] + v[d]) & M64; v[bb] = rotr64(v[bb] ^ v[c], 63);
    };
    for (let r = 0; r < 12; r++) {
      const s = B2_SIGMA[r % 10];
      G(0, 4, 8, 12, m[s[0]], m[s[1]]); G(1, 5, 9, 13, m[s[2]], m[s[3]]); G(2, 6, 10, 14, m[s[4]], m[s[5]]); G(3, 7, 11, 15, m[s[6]], m[s[7]]);
      G(0, 5, 10, 15, m[s[8]], m[s[9]]); G(1, 6, 11, 12, m[s[10]], m[s[11]]); G(2, 7, 8, 13, m[s[12]], m[s[13]]); G(3, 4, 9, 14, m[s[14]], m[s[15]]);
    }
    for (let i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8];
  }
  const out = new Uint8Array(64);
  const odv = new DataView(out.buffer);
  h.forEach((x, i) => odv.setBigUint64(i * 8, x, true));
  return out.slice(0, outLen);
}

// ---- Registry ----
const subtle = (name: string) => async (d: Uint8Array) => new Uint8Array(await crypto.subtle.digest(name, buf(d)));
const sync = (f: (d: Uint8Array) => Uint8Array) => async (d: Uint8Array) => f(d);

async function blake3(d: Uint8Array): Promise<Uint8Array> {
  const { blake3: b3 } = (await import('hash-wasm')) as any; // lazy: ~ puluhan KB WASM, hanya dimuat saat dipilih
  return fromHex(await b3(d));
}

export const hashAlgos: HashAlgo[] = [
  { id: 'md5', label: 'MD5', block: 64, hmac: true, weak: 'MD5 rusak untuk keamanan (tabrakan mudah dibuat). Pakai hanya untuk checksum non-keamanan.', fn: sync(md5) },
  { id: 'sha1', label: 'SHA-1', block: 64, hmac: true, weak: 'SHA-1 dianggap lemah (serangan tabrakan praktis). Pilih SHA-256 atau lebih.', fn: subtle('SHA-1') },
  { id: 'sha256', label: 'SHA-256', block: 64, hmac: true, fn: subtle('SHA-256') },
  { id: 'sha384', label: 'SHA-384', block: 128, hmac: true, fn: subtle('SHA-384') },
  { id: 'sha512', label: 'SHA-512', block: 128, hmac: true, fn: subtle('SHA-512') },
  { id: 'sha3-224', label: 'SHA3-224', block: 144, hmac: true, fn: sync((d) => sha3(d, 224)) },
  { id: 'sha3-256', label: 'SHA3-256', block: 136, hmac: true, fn: sync((d) => sha3(d, 256)) },
  { id: 'sha3-384', label: 'SHA3-384', block: 104, hmac: true, fn: sync((d) => sha3(d, 384)) },
  { id: 'sha3-512', label: 'SHA3-512', block: 72, hmac: true, fn: sync((d) => sha3(d, 512)) },
  { id: 'ripemd160', label: 'RIPEMD-160', block: 64, hmac: true, fn: sync(ripemd160) },
  { id: 'blake2b-256', label: 'BLAKE2b-256', block: 128, hmac: true, fn: sync((d) => blake2b(d, 32)) },
  { id: 'blake2b-512', label: 'BLAKE2b-512', block: 128, hmac: true, fn: sync((d) => blake2b(d, 64)) },
  { id: 'blake3', label: 'BLAKE3', block: 64, hmac: true, fn: blake3 },
  { id: 'crc32', label: 'CRC32', block: 4, hmac: false, weak: 'CRC32 hanya checksum deteksi error, bukan hash kriptografi.', fn: sync((d) => { const o = new Uint8Array(4); new DataView(o.buffer).setUint32(0, crc32(d)); return o; }) },
];

export const getHash = (id: string): HashAlgo => {
  const h = hashAlgos.find((x) => x.id === id);
  if (!h) throw new Error(`Algoritma hash tidak dikenal: ${id}`);
  return h;
};

/** HMAC generik (RFC 2104) untuk semua hash di atas kecuali CRC32. */
export async function hmac(algo: HashAlgo, key: Uint8Array, msg: Uint8Array): Promise<Uint8Array> {
  if (!algo.hmac) throw new Error(`${algo.label} tidak dipakai untuk HMAC.`);
  let k = key.length > algo.block ? await algo.fn(key) : key;
  const kp = new Uint8Array(algo.block);
  kp.set(k);
  const ipad = kp.map((b) => b ^ 0x36);
  const opad = kp.map((b) => b ^ 0x5c);
  return algo.fn(concat(opad, await algo.fn(concat(ipad, msg))));
}
