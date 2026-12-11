// Enkripsi simetris tingkat tinggi: memilih cipher, mengurus IV/nonce, padding, tag, dan format OpenSSL.
import { buf, concat, randomBytes, utf8 } from './bytes';
import { AES, Blowfish, cbc, ctr, ecb, type BlockCipher, type Padding } from './blockciphers';
import { chacha20poly1305Decrypt, chacha20poly1305Encrypt, rc4 } from './stream';
import { evpBytesToKey, pbkdf2 } from './kdf';

export type CipherId = 'aes-gcm' | 'aes-cbc' | 'aes-ctr' | 'aes-ecb' | 'chacha20-poly1305' | 'blowfish-cbc' | 'blowfish-ecb' | 'rc4';

export interface CipherInfo {
  id: CipherId;
  label: string;
  ivLen: number; // 0 = tidak memakai IV
  aead: boolean;
  padded: boolean; // mendukung pilihan padding
  keyHint: string;
  warn?: string;
}

export const ciphers: CipherInfo[] = [
  { id: 'aes-gcm', label: 'AES-GCM (disarankan)', ivLen: 12, aead: true, padded: false, keyHint: '16/24/32 byte' },
  { id: 'aes-cbc', label: 'AES-CBC', ivLen: 16, aead: false, padded: true, keyHint: '16/24/32 byte' },
  { id: 'aes-ctr', label: 'AES-CTR', ivLen: 16, aead: false, padded: false, keyHint: '16/24/32 byte', warn: 'CTR tidak mengautentikasi data: ciphertext bisa diubah tanpa terdeteksi. Pakai GCM bila memungkinkan.' },
  { id: 'aes-ecb', label: 'AES-ECB (tidak aman)', ivLen: 0, aead: false, padded: true, keyHint: '16/24/32 byte', warn: 'ECB membocorkan pola data (blok sama menghasilkan ciphertext sama). Jangan dipakai untuk data nyata.' },
  { id: 'chacha20-poly1305', label: 'ChaCha20-Poly1305', ivLen: 12, aead: true, padded: false, keyHint: '32 byte' },
  { id: 'blowfish-cbc', label: 'Blowfish-CBC (legacy)', ivLen: 8, aead: false, padded: true, keyHint: '4–56 byte', warn: 'Blowfish berblok 64-bit dan dianggap usang (rentan serangan Sweet32 untuk data besar). Pakai AES.' },
  { id: 'blowfish-ecb', label: 'Blowfish-ECB (legacy)', ivLen: 0, aead: false, padded: true, keyHint: '4–56 byte', warn: 'Blowfish usang dan ECB membocorkan pola data.' },
  { id: 'rc4', label: 'RC4 (legacy)', ivLen: 0, aead: false, padded: false, keyHint: '1–256 byte', warn: 'RC4 rusak dan dilarang di TLS (RFC 7465). Hanya untuk kompatibilitas data lama.' },
];
export const getCipher = (id: CipherId) => ciphers.find((c) => c.id === id)!;

export interface SymOpts {
  cipher: CipherId;
  op: 'encrypt' | 'decrypt';
  key: Uint8Array;
  iv?: Uint8Array; // kosong saat enkripsi = dibuat acak
  data: Uint8Array;
  padding?: Padding;
  aad?: Uint8Array;
  prefixIv?: boolean; // enkripsi: tulis IV di depan output; dekripsi: baca IV dari depan input
}

export async function symmetric(o: SymOpts): Promise<{ out: Uint8Array; iv?: Uint8Array }> {
  const info = getCipher(o.cipher);
  const padding = o.padding ?? 'pkcs7';
  let iv = o.iv && o.iv.length ? o.iv : undefined;
  let data = o.data;

  if (info.ivLen) {
    if (o.op === 'decrypt' && o.prefixIv) {
      if (data.length < info.ivLen) throw new Error(`Data terlalu pendek untuk memuat IV ${info.ivLen} byte di depan.`);
      iv = data.slice(0, info.ivLen);
      data = data.slice(info.ivLen);
    }
    if (!iv) {
      if (o.op === 'decrypt') throw new Error(`IV/nonce wajib diisi untuk dekripsi (${info.ivLen} byte), atau aktifkan "IV di depan data".`);
      iv = randomBytes(info.ivLen);
    }
    if (iv.length !== info.ivLen && !(o.cipher === 'aes-gcm' && iv.length > 0)) throw new Error(`IV/nonce untuk ${info.label} harus ${info.ivLen} byte (sekarang ${iv.length}).`);
  }

  let out: Uint8Array;
  switch (o.cipher) {
    case 'aes-gcm': {
      const k = await crypto.subtle.importKey('raw', buf(checkAesKey(o.key)), 'AES-GCM', false, ['encrypt', 'decrypt']);
      const prm = { name: 'AES-GCM', iv: buf(iv!), tagLength: 128, ...(o.aad?.length ? { additionalData: buf(o.aad) } : {}) };
      try {
        out = new Uint8Array(await (o.op === 'encrypt' ? crypto.subtle.encrypt(prm, k, buf(data)) : crypto.subtle.decrypt(prm, k, buf(data))));
      } catch {
        throw new Error(o.op === 'decrypt' ? 'Autentikasi GCM gagal: kunci, IV, atau AAD salah, atau data diubah/terpotong (tag 16 byte harus ada di akhir).' : 'Enkripsi AES-GCM gagal.');
      }
      break;
    }
    case 'aes-cbc': out = cbc(new AES(o.key), o.op, iv!, data, padding); break;
    case 'aes-ctr': out = ctr(new AES(o.key), iv!, data); break;
    case 'aes-ecb': out = ecb(new AES(o.key), o.op, data, padding); break;
    case 'chacha20-poly1305':
      out = o.op === 'encrypt' ? chacha20poly1305Encrypt(o.key, iv!, data, o.aad) : chacha20poly1305Decrypt(o.key, iv!, data, o.aad);
      break;
    case 'blowfish-cbc': out = cbc(new Blowfish(o.key), o.op, iv!, data, padding); break;
    case 'blowfish-ecb': out = ecb(new Blowfish(o.key), o.op, data, padding); break;
    case 'rc4': out = rc4(o.key, data); break;
  }
  if (o.op === 'encrypt' && o.prefixIv && iv) out = concat(iv, out);
  return { out, iv };
}

function checkAesKey(k: Uint8Array) {
  if (![16, 24, 32].includes(k.length)) throw new Error(`Panjang kunci AES harus 16, 24, atau 32 byte (sekarang ${k.length}).`);
  return k;
}

// ---- Format kompatibel OpenSSL: `openssl enc -aes-256-cbc -salt` (header "Salted__") ----
export type OpenSslMode = 'cbc' | 'ctr' | 'ecb';
export interface OpenSslOpts {
  op: 'encrypt' | 'decrypt';
  bits: 128 | 192 | 256;
  mode: OpenSslMode;
  pass: Uint8Array;
  data: Uint8Array;
  kdf: 'md5' | 'pbkdf2'; // md5 = EVP_BytesToKey bawaan lama; pbkdf2 = opsi -pbkdf2 (SHA-256)
  iter?: number; // default 10000 seperti OpenSSL
  salt?: Uint8Array; // 8 byte; kosong = acak
}

const MAGIC = utf8('Salted__');

export async function opensslEnc(o: OpenSslOpts): Promise<Uint8Array> {
  const keyLen = o.bits / 8, ivLen = o.mode === 'ecb' ? 0 : 16;
  let salt: Uint8Array, body = o.data;
  if (o.op === 'decrypt') {
    if (o.data.length < 16 || !MAGIC.every((b, i) => o.data[i] === b)) throw new Error('Header "Salted__" tidak ditemukan. Data harus hasil `openssl enc -salt` (Base64 dibuka dulu).');
    salt = o.data.slice(8, 16);
    body = o.data.slice(16);
  } else {
    salt = o.salt && o.salt.length ? o.salt : randomBytes(8);
    if (salt.length !== 8) throw new Error('Salt OpenSSL harus 8 byte (16 karakter hex).');
  }
  let key: Uint8Array, iv: Uint8Array;
  if (o.kdf === 'md5') ({ key, iv } = evpBytesToKey(o.pass, salt, keyLen, ivLen));
  else {
    const d = await pbkdf2(o.pass, salt, o.iter ?? 10000, 'SHA-256', keyLen + ivLen);
    key = d.slice(0, keyLen); iv = d.slice(keyLen);
  }
  const aes = new AES(key);
  const out = o.mode === 'cbc' ? cbc(aes, o.op, iv, body, 'pkcs7') : o.mode === 'ecb' ? ecb(aes, o.op, body, 'pkcs7') : ctr(aes, iv, body);
  return o.op === 'encrypt' ? concat(MAGIC, salt, out) : out;
}
