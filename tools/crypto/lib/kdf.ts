// Password hashing / KDF. PBKDF2 (Web Crypto) dan scrypt (murni TS) berjalan lokal tanpa dependensi;
// bcrypt (bcryptjs) dan Argon2id (hash-wasm) dimuat lazy hanya saat dipakai.
import { buf, concat, utf8 } from './bytes';
import { md5 } from './hashes';

export type Pbkdf2Hash = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';

export async function pbkdf2(password: Uint8Array, salt: Uint8Array, iterations: number, hash: Pbkdf2Hash, lenBytes: number): Promise<Uint8Array> {
  if (!Number.isInteger(iterations) || iterations < 1) throw new Error('Jumlah iterasi harus bilangan bulat >= 1.');
  const k = await crypto.subtle.importKey('raw', buf(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: buf(salt), iterations, hash }, k, lenBytes * 8));
}

// ---- scrypt (RFC 7914) ----
const rotl = (x: number, n: number) => (x << n) | (x >>> (32 - n));

function salsa8(B: Uint32Array): void {
  const x = Uint32Array.from(B);
  for (let i = 0; i < 4; i++) {
    x[4] ^= rotl((x[0] + x[12]) | 0, 7); x[8] ^= rotl((x[4] + x[0]) | 0, 9); x[12] ^= rotl((x[8] + x[4]) | 0, 13); x[0] ^= rotl((x[12] + x[8]) | 0, 18);
    x[9] ^= rotl((x[5] + x[1]) | 0, 7); x[13] ^= rotl((x[9] + x[5]) | 0, 9); x[1] ^= rotl((x[13] + x[9]) | 0, 13); x[5] ^= rotl((x[1] + x[13]) | 0, 18);
    x[14] ^= rotl((x[10] + x[6]) | 0, 7); x[2] ^= rotl((x[14] + x[10]) | 0, 9); x[6] ^= rotl((x[2] + x[14]) | 0, 13); x[10] ^= rotl((x[6] + x[2]) | 0, 18);
    x[3] ^= rotl((x[15] + x[11]) | 0, 7); x[7] ^= rotl((x[3] + x[15]) | 0, 9); x[11] ^= rotl((x[7] + x[3]) | 0, 13); x[15] ^= rotl((x[11] + x[7]) | 0, 18);
    x[1] ^= rotl((x[0] + x[3]) | 0, 7); x[2] ^= rotl((x[1] + x[0]) | 0, 9); x[3] ^= rotl((x[2] + x[1]) | 0, 13); x[0] ^= rotl((x[3] + x[2]) | 0, 18);
    x[6] ^= rotl((x[5] + x[4]) | 0, 7); x[7] ^= rotl((x[6] + x[5]) | 0, 9); x[4] ^= rotl((x[7] + x[6]) | 0, 13); x[5] ^= rotl((x[4] + x[7]) | 0, 18);
    x[11] ^= rotl((x[10] + x[9]) | 0, 7); x[8] ^= rotl((x[11] + x[10]) | 0, 9); x[9] ^= rotl((x[8] + x[11]) | 0, 13); x[10] ^= rotl((x[9] + x[8]) | 0, 18);
    x[12] ^= rotl((x[15] + x[14]) | 0, 7); x[13] ^= rotl((x[12] + x[15]) | 0, 9); x[14] ^= rotl((x[13] + x[12]) | 0, 13); x[15] ^= rotl((x[14] + x[13]) | 0, 18);
  }
  for (let i = 0; i < 16; i++) B[i] = (B[i] + x[i]) | 0;
}

function blockMix(B: Uint32Array, r: number): void {
  const X = B.slice((2 * r - 1) * 16, 2 * r * 16);
  const Y = new Uint32Array(B.length);
  for (let i = 0; i < 2 * r; i++) {
    for (let j = 0; j < 16; j++) X[j] ^= B[i * 16 + j];
    salsa8(X);
    Y.set(X, ((i & 1) * r + (i >> 1)) * 16);
  }
  B.set(Y);
}

function roMix(B: Uint32Array, N: number, r: number): void {
  const w = 32 * r;
  const V = new Uint32Array(N * w);
  for (let i = 0; i < N; i++) { V.set(B, i * w); blockMix(B, r); }
  for (let i = 0; i < N; i++) {
    const j = (B[(2 * r - 1) * 16] >>> 0) & (N - 1);
    for (let k = 0; k < w; k++) B[k] ^= V[j * w + k];
    blockMix(B, r);
  }
}

export async function scrypt(password: Uint8Array, salt: Uint8Array, N: number, r: number, p: number, dkLen: number): Promise<Uint8Array> {
  if (N < 2 || (N & (N - 1)) !== 0) throw new Error('N scrypt harus pangkat dua (mis. 16384).');
  if (N > 1 << 17) throw new Error('N terlalu besar untuk browser (maks 131072) karena memakai banyak memori.');
  const B = await pbkdf2(password, salt, 1, 'SHA-256', p * 128 * r);
  const words = new Uint32Array(B.buffer, B.byteOffset, B.length / 4); // little-endian di semua browser modern
  for (let i = 0; i < p; i++) {
    roMix(words.subarray(i * 32 * r, (i + 1) * 32 * r), N, r);
    await new Promise((res) => setTimeout(res, 0)); // beri napas ke UI
  }
  return pbkdf2(password, new Uint8Array(words.buffer, words.byteOffset, B.length), 1, 'SHA-256', dkLen);
}

// ---- bcrypt (bcryptjs, lazy) ----
async function bcryptLib() {
  const mod = (await import('bcryptjs')) as any;
  return (mod.default ?? mod) as { hash(s: string, cost: number): Promise<string>; compare(s: string, h: string): Promise<boolean> };
}
export async function bcryptHash(password: string, cost: number): Promise<string> {
  if (cost < 4 || cost > 16) throw new Error('Cost bcrypt harus 4 sampai 16.');
  return (await bcryptLib()).hash(password, cost);
}
export async function bcryptVerify(password: string, hash: string): Promise<boolean> {
  if (!/^\$2[abxy]?\$\d{2}\$.{53}$/.test(hash.trim())) throw new Error('Format hash bcrypt tidak valid (harus diawali $2a$/$2b$ dan panjang 60 karakter).');
  return (await bcryptLib()).compare(password, hash.trim());
}

// ---- Argon2id (hash-wasm, lazy) ----
export interface Argon2Params { memoryKiB: number; iterations: number; parallelism: number; hashLength: number }
export const ARGON2_DEFAULT: Argon2Params = { memoryKiB: 19456, iterations: 2, parallelism: 1, hashLength: 32 }; // rekomendasi OWASP

export async function argon2idHash(password: string, salt: Uint8Array, prm: Argon2Params): Promise<string> {
  const { argon2id } = (await import('hash-wasm')) as any;
  return argon2id({ password, salt, parallelism: prm.parallelism, iterations: prm.iterations, memorySize: prm.memoryKiB, hashLength: prm.hashLength, outputType: 'encoded' }) as Promise<string>;
}
export async function argon2idVerify(password: string, hash: string): Promise<boolean> {
  const { argon2Verify } = (await import('hash-wasm')) as any;
  return argon2Verify({ password, hash: hash.trim() }) as Promise<boolean>;
}

// ---- EVP_BytesToKey (OpenSSL lama, MD5, 1 iterasi) ----
export function evpBytesToKey(pass: Uint8Array, salt: Uint8Array, keyLen: number, ivLen: number): { key: Uint8Array; iv: Uint8Array } {
  let d: Uint8Array = new Uint8Array(0), prev: Uint8Array = new Uint8Array(0);
  while (d.length < keyLen + ivLen) { prev = md5(concat(prev, pass, salt)); d = concat(d, prev); }
  return { key: d.slice(0, keyLen), iv: d.slice(keyLen, keyLen + ivLen) };
}

export const passBytes = (s: string) => utf8(s);
