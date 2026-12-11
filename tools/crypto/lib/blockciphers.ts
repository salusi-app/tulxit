// Block cipher murni TypeScript: AES (untuk ECB/CBC/CTR dan padding bebas) dan Blowfish,
// plus mode operasi generik. GCM memakai Web Crypto (lihat symmetric.ts).
import { concat } from './bytes';

export interface BlockCipher {
  blockSize: number;
  encrypt(block: Uint8Array): Uint8Array;
  decrypt(block: Uint8Array): Uint8Array;
}

// ---------- AES ----------
const SBOX = new Uint8Array(256);
const INV_SBOX = new Uint8Array(256);
(() => {
  const rot8 = (x: number, n: number) => ((x << n) | (x >> (8 - n))) & 0xff;
  let p = 1, q = 1;
  do {
    p = (p ^ (p << 1) ^ (p & 0x80 ? 0x1b : 0)) & 0xff;
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 0xff;
    if (q & 0x80) q ^= 0x09;
    SBOX[p] = (q ^ rot8(q, 1) ^ rot8(q, 2) ^ rot8(q, 3) ^ rot8(q, 4) ^ 0x63) & 0xff;
  } while (p !== 1);
  SBOX[0] = 0x63;
  for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;
})();

const xtime = (x: number) => ((x << 1) ^ (x & 0x80 ? 0x1b : 0)) & 0xff;
function gmul(a: number, b: number): number {
  let r = 0;
  while (b) { if (b & 1) r ^= a; a = xtime(a); b >>= 1; }
  return r;
}

export class AES implements BlockCipher {
  readonly blockSize = 16;
  private rk: Uint8Array;
  private rounds: number;

  constructor(key: Uint8Array) {
    if (![16, 24, 32].includes(key.length)) throw new Error(`Panjang kunci AES harus 16, 24, atau 32 byte (sekarang ${key.length}).`);
    const nk = key.length / 4;
    this.rounds = nk + 6;
    const w = new Uint8Array(16 * (this.rounds + 1));
    w.set(key);
    let rcon = 1;
    for (let i = nk; i < 4 * (this.rounds + 1); i++) {
      let t = Array.from(w.subarray((i - 1) * 4, i * 4));
      if (i % nk === 0) { t = [SBOX[t[1]] ^ rcon, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]]; rcon = xtime(rcon); }
      else if (nk > 6 && i % nk === 4) t = t.map((b) => SBOX[b]);
      for (let j = 0; j < 4; j++) w[i * 4 + j] = w[(i - nk) * 4 + j] ^ t[j];
    }
    this.rk = w;
  }

  private addKey(s: Uint8Array, round: number) { for (let i = 0; i < 16; i++) s[i] ^= this.rk[round * 16 + i]; }

  encrypt(block: Uint8Array): Uint8Array {
    let s = Uint8Array.from(block);
    this.addKey(s, 0);
    for (let r = 1; r <= this.rounds; r++) {
      const t = new Uint8Array(16);
      for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) t[row + 4 * c] = SBOX[s[row + 4 * ((c + row) % 4)]];
      if (r < this.rounds) {
        for (let c = 0; c < 4; c++) {
          const a = [t[4 * c], t[4 * c + 1], t[4 * c + 2], t[4 * c + 3]];
          s[4 * c] = xtime(a[0]) ^ (xtime(a[1]) ^ a[1]) ^ a[2] ^ a[3];
          s[4 * c + 1] = a[0] ^ xtime(a[1]) ^ (xtime(a[2]) ^ a[2]) ^ a[3];
          s[4 * c + 2] = a[0] ^ a[1] ^ xtime(a[2]) ^ (xtime(a[3]) ^ a[3]);
          s[4 * c + 3] = (xtime(a[0]) ^ a[0]) ^ a[1] ^ a[2] ^ xtime(a[3]);
        }
      } else s = t;
      this.addKey(s, r);
    }
    return s;
  }

  decrypt(block: Uint8Array): Uint8Array {
    let s = Uint8Array.from(block);
    this.addKey(s, this.rounds);
    for (let r = this.rounds - 1; r >= 0; r--) {
      const t = new Uint8Array(16);
      for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) t[row + 4 * ((c + row) % 4)] = INV_SBOX[s[row + 4 * c]];
      s = t;
      this.addKey(s, r);
      if (r > 0) {
        for (let c = 0; c < 4; c++) {
          const a = [s[4 * c], s[4 * c + 1], s[4 * c + 2], s[4 * c + 3]];
          s[4 * c] = gmul(a[0], 14) ^ gmul(a[1], 11) ^ gmul(a[2], 13) ^ gmul(a[3], 9);
          s[4 * c + 1] = gmul(a[0], 9) ^ gmul(a[1], 14) ^ gmul(a[2], 11) ^ gmul(a[3], 13);
          s[4 * c + 2] = gmul(a[0], 13) ^ gmul(a[1], 9) ^ gmul(a[2], 14) ^ gmul(a[3], 11);
          s[4 * c + 3] = gmul(a[0], 11) ^ gmul(a[1], 13) ^ gmul(a[2], 9) ^ gmul(a[3], 14);
        }
      }
    }
    return s;
  }
}

// ---------- Blowfish (tabel dihitung dari digit heksadesimal pi, bukan ditulis tangan) ----------
let PI_WORDS: Uint32Array | null = null;
function piWords(): Uint32Array {
  if (PI_WORDS) return PI_WORDS;
  const words = 18 + 4 * 256;
  const bits = BigInt(words * 32 + 64);
  const one = 1n << bits;
  const atanInv = (x: bigint) => {
    const x2 = x * x;
    let term = one / x, sum = term, k = 1n, sign = -1n;
    while (term > 0n) { term /= x2; k += 2n; sum += (sign * term) / k; sign = -sign; }
    return sum;
  };
  const pi = 16n * atanInv(5n) - 4n * atanInv(239n);
  const frac = (pi - 3n * one) >> 64n; // buang digit pengaman
  const out = new Uint32Array(words);
  for (let i = 0; i < words; i++) out[i] = Number((frac >> BigInt((words - 1 - i) * 32)) & 0xffffffffn);
  PI_WORDS = out;
  return out;
}

export class Blowfish implements BlockCipher {
  readonly blockSize = 8;
  private P: Uint32Array;
  private S: Uint32Array;

  constructor(key: Uint8Array) {
    if (key.length < 4 || key.length > 56) throw new Error('Panjang kunci Blowfish harus 4 sampai 56 byte.');
    const pi = piWords();
    this.P = pi.slice(0, 18);
    this.S = pi.slice(18);
    for (let i = 0, k = 0; i < 18; i++) {
      let w = 0;
      for (let j = 0; j < 4; j++) { w = (w << 8) | key[k]; k = (k + 1) % key.length; }
      this.P[i] ^= w >>> 0;
    }
    let l = 0, r = 0;
    for (let i = 0; i < 18; i += 2) { [l, r] = this.enc(l, r); this.P[i] = l; this.P[i + 1] = r; }
    for (let i = 0; i < 1024; i += 2) { [l, r] = this.enc(l, r); this.S[i] = l; this.S[i + 1] = r; }
  }

  private f(x: number): number {
    const S = this.S;
    return ((((S[x >>> 24] + S[256 + ((x >>> 16) & 255)]) >>> 0) ^ S[512 + ((x >>> 8) & 255)]) + S[768 + (x & 255)]) >>> 0;
  }
  private enc(l: number, r: number): [number, number] {
    for (let i = 0; i < 16; i++) { l = (l ^ this.P[i]) >>> 0; r = (r ^ this.f(l)) >>> 0; [l, r] = [r, l]; }
    [l, r] = [r, l];
    return [(l ^ this.P[17]) >>> 0, (r ^ this.P[16]) >>> 0];
  }
  private dec(l: number, r: number): [number, number] {
    for (let i = 17; i > 1; i--) { l = (l ^ this.P[i]) >>> 0; r = (r ^ this.f(l)) >>> 0; [l, r] = [r, l]; }
    [l, r] = [r, l];
    return [(l ^ this.P[0]) >>> 0, (r ^ this.P[1]) >>> 0];
  }
  encrypt(block: Uint8Array): Uint8Array {
    const dv = new DataView(block.buffer, block.byteOffset, 8);
    const [l, r] = this.enc(dv.getUint32(0), dv.getUint32(4));
    const o = new Uint8Array(8); const od = new DataView(o.buffer);
    od.setUint32(0, l); od.setUint32(4, r);
    return o;
  }
  decrypt(block: Uint8Array): Uint8Array {
    const dv = new DataView(block.buffer, block.byteOffset, 8);
    const [l, r] = this.dec(dv.getUint32(0), dv.getUint32(4));
    const o = new Uint8Array(8); const od = new DataView(o.buffer);
    od.setUint32(0, l); od.setUint32(4, r);
    return o;
  }
}

// ---------- Padding dan mode ----------
export type Padding = 'pkcs7' | 'zero' | 'none';

export function pad(data: Uint8Array, bs: number, mode: Padding): Uint8Array {
  if (mode === 'none') {
    if (data.length % bs) throw new Error(`Tanpa padding, panjang data harus kelipatan ${bs} byte (sekarang ${data.length}).`);
    return data;
  }
  if (mode === 'zero') {
    const n = (bs - (data.length % bs)) % bs;
    return n ? concat(data, new Uint8Array(n)) : data;
  }
  const n = bs - (data.length % bs);
  return concat(data, new Uint8Array(n).fill(n));
}

export function unpad(data: Uint8Array, bs: number, mode: Padding): Uint8Array {
  if (mode === 'none') return data;
  if (mode === 'zero') {
    let end = data.length;
    while (end > 0 && data[end - 1] === 0) end--;
    return data.slice(0, end);
  }
  const n = data[data.length - 1];
  if (!data.length || n < 1 || n > bs || data.slice(-n).some((b) => b !== n)) {
    throw new Error('Padding PKCS#7 tidak valid: kunci atau IV salah, mode tidak cocok, atau data rusak.');
  }
  return data.slice(0, data.length - n);
}

const checkLen = (data: Uint8Array, bs: number) => {
  if (data.length % bs) throw new Error(`Panjang data harus kelipatan ${bs} byte (sekarang ${data.length}). Periksa format input.`);
};

export function ecb(c: BlockCipher, op: 'encrypt' | 'decrypt', data: Uint8Array, padding: Padding): Uint8Array {
  const bs = c.blockSize;
  const src = op === 'encrypt' ? pad(data, bs, padding) : data;
  checkLen(src, bs);
  const out = new Uint8Array(src.length);
  for (let i = 0; i < src.length; i += bs) out.set(c[op](src.subarray(i, i + bs)), i);
  return op === 'encrypt' ? out : unpad(out, bs, padding);
}

export function cbc(c: BlockCipher, op: 'encrypt' | 'decrypt', iv: Uint8Array, data: Uint8Array, padding: Padding): Uint8Array {
  const bs = c.blockSize;
  if (iv.length !== bs) throw new Error(`IV mode CBC harus ${bs} byte (sekarang ${iv.length}).`);
  const src = op === 'encrypt' ? pad(data, bs, padding) : data;
  checkLen(src, bs);
  const out = new Uint8Array(src.length);
  let prev = iv;
  for (let i = 0; i < src.length; i += bs) {
    const blk = src.subarray(i, i + bs);
    if (op === 'encrypt') {
      const x = blk.map((b, j) => b ^ prev[j]);
      prev = c.encrypt(x);
      out.set(prev, i);
    } else {
      const p = c.decrypt(blk);
      out.set(p.map((b, j) => b ^ prev[j]), i);
      prev = blk;
    }
  }
  return op === 'encrypt' ? out : unpad(out, bs, padding);
}

/** CTR dengan counter 128-bit big-endian (sama dengan OpenSSL aes-ctr dan Java AES/CTR/NoPadding). */
export function ctr(c: BlockCipher, iv: Uint8Array, data: Uint8Array): Uint8Array {
  const bs = c.blockSize;
  if (iv.length !== bs) throw new Error(`IV/counter mode CTR harus ${bs} byte (sekarang ${iv.length}).`);
  const counter = Uint8Array.from(iv);
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += bs) {
    const ks = c.encrypt(counter);
    for (let j = 0; j < bs && i + j < data.length; j++) out[i + j] = data[i + j] ^ ks[j];
    for (let k = bs - 1; k >= 0; k--) {
      counter[k] = (counter[k] + 1) & 255;
      if (counter[k] !== 0) break;
    }
  }
  return out;
}
