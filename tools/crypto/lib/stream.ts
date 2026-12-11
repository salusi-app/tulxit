// Stream cipher dan AEAD murni TypeScript: ChaCha20-Poly1305 (RFC 8439) dan RC4 (legacy).
import { concat, equalBytes } from './bytes';

const rotl = (x: number, n: number) => ((x << n) | (x >>> (32 - n))) >>> 0;

function chachaBlock(key: Uint8Array, counter: number, nonce: Uint8Array): Uint8Array {
  const kv = new DataView(key.buffer, key.byteOffset, 32);
  const nv = new DataView(nonce.buffer, nonce.byteOffset, 12);
  const s = new Uint32Array(16);
  s.set([0x61707865, 0x3320646e, 0x79622d32, 0x6b206574]);
  for (let i = 0; i < 8; i++) s[4 + i] = kv.getUint32(i * 4, true);
  s[12] = counter >>> 0;
  for (let i = 0; i < 3; i++) s[13 + i] = nv.getUint32(i * 4, true);
  const x = Uint32Array.from(s);
  const qr = (a: number, b: number, c: number, d: number) => {
    x[a] = (x[a] + x[b]) >>> 0; x[d] = rotl(x[d] ^ x[a], 16);
    x[c] = (x[c] + x[d]) >>> 0; x[b] = rotl(x[b] ^ x[c], 12);
    x[a] = (x[a] + x[b]) >>> 0; x[d] = rotl(x[d] ^ x[a], 8);
    x[c] = (x[c] + x[d]) >>> 0; x[b] = rotl(x[b] ^ x[c], 7);
  };
  for (let i = 0; i < 10; i++) {
    qr(0, 4, 8, 12); qr(1, 5, 9, 13); qr(2, 6, 10, 14); qr(3, 7, 11, 15);
    qr(0, 5, 10, 15); qr(1, 6, 11, 12); qr(2, 7, 8, 13); qr(3, 4, 9, 14);
  }
  const out = new Uint8Array(64);
  const ov = new DataView(out.buffer);
  for (let i = 0; i < 16; i++) ov.setUint32(i * 4, (x[i] + s[i]) >>> 0, true);
  return out;
}

export function chacha20(key: Uint8Array, nonce: Uint8Array, data: Uint8Array, counter = 1): Uint8Array {
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 64) {
    const ks = chachaBlock(key, counter + i / 64, nonce);
    for (let j = 0; j < 64 && i + j < data.length; j++) out[i + j] = data[i + j] ^ ks[j];
  }
  return out;
}

function le(b: Uint8Array): bigint {
  let r = 0n;
  for (let i = b.length - 1; i >= 0; i--) r = (r << 8n) | BigInt(b[i]);
  return r;
}

function poly1305(key: Uint8Array, msg: Uint8Array): Uint8Array {
  const r = le(key.subarray(0, 16)) & 0x0ffffffc0ffffffc0ffffffc0fffffffn;
  const s = le(key.subarray(16, 32));
  const p = (1n << 130n) - 5n;
  let acc = 0n;
  for (let i = 0; i < msg.length; i += 16) {
    const chunk = msg.subarray(i, i + 16);
    acc = ((acc + le(chunk) + (1n << BigInt(8 * chunk.length))) * r) % p;
  }
  acc = (acc + s) & ((1n << 128n) - 1n);
  const out = new Uint8Array(16);
  for (let i = 0; i < 16; i++) { out[i] = Number(acc & 0xffn); acc >>= 8n; }
  return out;
}

const pad16 = (n: number) => new Uint8Array((16 - (n % 16)) % 16);
const len64 = (n: number) => { const o = new Uint8Array(8); new DataView(o.buffer).setBigUint64(0, BigInt(n), true); return o; };

function chachaCheck(key: Uint8Array, nonce: Uint8Array) {
  if (key.length !== 32) throw new Error(`Kunci ChaCha20 harus 32 byte (sekarang ${key.length}).`);
  if (nonce.length !== 12) throw new Error(`Nonce ChaCha20-Poly1305 harus 12 byte (sekarang ${nonce.length}).`);
}

const macData = (aad: Uint8Array, ct: Uint8Array) => concat(aad, pad16(aad.length), ct, pad16(ct.length), len64(aad.length), len64(ct.length));

/** Hasil: ciphertext || tag(16). */
export function chacha20poly1305Encrypt(key: Uint8Array, nonce: Uint8Array, plain: Uint8Array, aad: Uint8Array = new Uint8Array(0)): Uint8Array {
  chachaCheck(key, nonce);
  const otk = chachaBlock(key, 0, nonce).subarray(0, 32);
  const ct = chacha20(key, nonce, plain, 1);
  return concat(ct, poly1305(otk, macData(aad, ct)));
}

export function chacha20poly1305Decrypt(key: Uint8Array, nonce: Uint8Array, data: Uint8Array, aad: Uint8Array = new Uint8Array(0)): Uint8Array {
  chachaCheck(key, nonce);
  if (data.length < 16) throw new Error('Data terlalu pendek: harus memuat tag 16 byte di akhir.');
  const ct = data.subarray(0, data.length - 16);
  const tag = data.subarray(data.length - 16);
  const otk = chachaBlock(key, 0, nonce).subarray(0, 32);
  if (!equalBytes(tag, poly1305(otk, macData(aad, ct)))) throw new Error('Autentikasi gagal: kunci, nonce, atau AAD salah, atau data diubah.');
  return chacha20(key, nonce, ct, 1);
}

export function rc4(key: Uint8Array, data: Uint8Array): Uint8Array {
  if (key.length < 1 || key.length > 256) throw new Error('Panjang kunci RC4 harus 1 sampai 256 byte.');
  const S = new Uint8Array(256).map((_, i) => i);
  for (let i = 0, j = 0; i < 256; i++) { j = (j + S[i] + key[i % key.length]) & 255; [S[i], S[j]] = [S[j], S[i]]; }
  const out = new Uint8Array(data.length);
  for (let n = 0, i = 0, j = 0; n < data.length; n++) {
    i = (i + 1) & 255; j = (j + S[i]) & 255; [S[i], S[j]] = [S[j], S[i]];
    out[n] = data[n] ^ S[(S[i] + S[j]) & 255];
  }
  return out;
}
