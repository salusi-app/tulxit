// Kriptografi asimetris lewat Web Crypto: pembuat key pair (PEM/JWK), RSA-OAEP, RSA-PSS, ECDSA, Ed25519, ECDH.
import { buf, fromBase64, toBase64, toHex } from './bytes';

export type KeyKind = 'rsa-oaep' | 'rsa-pss' | 'ecdsa' | 'ed25519' | 'ecdh';
export type Curve = 'P-256' | 'P-384' | 'P-521';
export type ShaName = 'SHA-256' | 'SHA-384' | 'SHA-512' | 'SHA-1';

export interface KeyOpts { kind: KeyKind; modulus?: 2048 | 3072 | 4096; curve?: Curve; hash?: ShaName }

export const kindLabel: Record<KeyKind, string> = {
  'rsa-oaep': 'RSA-OAEP (enkripsi)',
  'rsa-pss': 'RSA-PSS (tanda tangan)',
  ecdsa: 'ECDSA (tanda tangan)',
  ed25519: 'Ed25519 (tanda tangan)',
  ecdh: 'ECDH (tukar kunci)',
};

/** Parameter algoritma untuk generateKey / importKey. */
export function algParams(o: KeyOpts): any {
  const hash = o.hash ?? 'SHA-256';
  switch (o.kind) {
    case 'rsa-oaep': return { name: 'RSA-OAEP', hash };
    case 'rsa-pss': return { name: 'RSA-PSS', hash };
    case 'ecdsa': return { name: 'ECDSA', namedCurve: o.curve ?? 'P-256' };
    case 'ecdh': return { name: 'ECDH', namedCurve: o.curve ?? 'P-256' };
    case 'ed25519': return { name: 'Ed25519' };
  }
}

const usagesFor = (kind: KeyKind, which: 'public' | 'private'): KeyUsage[] =>
  kind === 'rsa-oaep' ? (which === 'public' ? ['encrypt'] : ['decrypt'])
  : kind === 'ecdh' ? (which === 'public' ? [] : ['deriveBits'])
  : which === 'public' ? ['verify'] : ['sign'];

export function toPem(der: Uint8Array, label: 'PUBLIC KEY' | 'PRIVATE KEY'): string {
  const b64 = toBase64(der).match(/.{1,64}/g)!.join('\n');
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

export interface KeyPairOut { publicPem: string; privatePem: string; publicJwk: string; privateJwk: string }

export async function generateKeyPair(o: KeyOpts): Promise<KeyPairOut> {
  const base = algParams(o);
  const gen = o.kind.startsWith('rsa') ? { ...base, modulusLength: o.modulus ?? 2048, publicExponent: new Uint8Array([1, 0, 1]) } : base;
  let pair: CryptoKeyPair;
  try {
    pair = (await crypto.subtle.generateKey(gen, true, o.kind === 'ecdh' ? ['deriveBits'] : o.kind === 'rsa-oaep' ? ['encrypt', 'decrypt'] : ['sign', 'verify'])) as CryptoKeyPair;
  } catch {
    throw new Error(o.kind === 'ed25519' ? 'Browser ini belum mendukung Ed25519 di Web Crypto. Pakai Chrome/Edge/Firefox/Safari versi terbaru.' : 'Gagal membuat key pair di browser ini.');
  }
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey));
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  const pj = await crypto.subtle.exportKey('jwk', pair.publicKey);
  const sj = await crypto.subtle.exportKey('jwk', pair.privateKey);
  return { publicPem: toPem(spki, 'PUBLIC KEY'), privatePem: toPem(pkcs8, 'PRIVATE KEY'), publicJwk: JSON.stringify(pj, null, 2), privateJwk: JSON.stringify(sj, null, 2) };
}

/** Impor kunci dari PEM (SPKI/PKCS#8) atau JWK; format dideteksi otomatis. */
export async function importKeyAny(text: string, alg: any, usages: KeyUsage[], which: 'public' | 'private'): Promise<CryptoKey> {
  const t = text.trim();
  if (!t) throw new Error(`Kunci ${which === 'public' ? 'publik' : 'privat'} masih kosong.`);
  try {
    if (t.startsWith('{')) return await crypto.subtle.importKey('jwk', JSON.parse(t), alg, false, usages);
    const m = /-----BEGIN ([A-Z ]+)-----([\s\S]+?)-----END \1-----/.exec(t);
    if (!m) throw new Error('Format kunci tidak dikenali. Gunakan PEM (-----BEGIN ...) atau JWK (JSON).');
    if (m[1] === 'RSA PRIVATE KEY' || m[1] === 'EC PRIVATE KEY') throw new Error(`PEM "${m[1]}" (PKCS#1/SEC1) belum didukung. Ubah ke PKCS#8: openssl pkcs8 -topk8 -nocrypt -in key.pem`);
    if (m[1] === 'ENCRYPTED PRIVATE KEY') throw new Error('Kunci terenkripsi belum didukung. Buka enkripsinya dulu dengan openssl pkcs8.');
    const der = fromBase64(m[2]);
    const fmt = m[1] === 'PUBLIC KEY' ? 'spki' : m[1] === 'PRIVATE KEY' ? 'pkcs8' : null;
    if (!fmt) throw new Error(`Jenis PEM "${m[1]}" tidak didukung (pakai PUBLIC KEY atau PRIVATE KEY).`);
    if ((which === 'public') !== (fmt === 'spki')) throw new Error(`Kunci ${which === 'public' ? 'publik' : 'privat'} diminta, tetapi PEM yang ditempel adalah ${fmt === 'spki' ? 'publik' : 'privat'}.`);
    return await crypto.subtle.importKey(fmt, buf(der), alg, false, usages);
  } catch (e) {
    if (e instanceof Error && !/^(Operation|Cannot|The |Data|Invalid|Unsupported|key|Key|Unexpected)/.test(e.message) && e.message.length > 25) throw e;
    throw new Error(`Gagal membaca kunci: ${e instanceof Error ? e.message : e}. Periksa jenis algoritma, kurva, dan hash yang dipilih sudah sama dengan kuncinya.`);
  }
}

export const importForKind = (text: string, o: KeyOpts, which: 'public' | 'private') => importKeyAny(text, algParams(o), usagesFor(o.kind, which), which);

// ---- RSA-OAEP ----
export async function rsaOaep(op: 'encrypt' | 'decrypt', keyText: string, hash: ShaName, data: Uint8Array): Promise<Uint8Array> {
  const key = await importForKind(keyText, { kind: 'rsa-oaep', hash }, op === 'encrypt' ? 'public' : 'private');
  try {
    return new Uint8Array(await (op === 'encrypt' ? crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, buf(data)) : crypto.subtle.decrypt({ name: 'RSA-OAEP' }, key, buf(data))));
  } catch {
    throw new Error(op === 'encrypt' ? 'Enkripsi gagal: data terlalu panjang untuk ukuran kunci RSA (batas = ukuran kunci dikurangi 2 x hash - 2 byte).' : 'Dekripsi gagal: kunci privat tidak cocok, hash OAEP berbeda, atau data rusak.');
  }
}

// ---- Tanda tangan ----
export type SigFormat = 'raw' | 'der'; // ECDSA: raw = r||s (Web Crypto/JWT), der = ASN.1 (Java, OpenSSL)

const curveBytes: Record<Curve, number> = { 'P-256': 32, 'P-384': 48, 'P-521': 66 };

function derLen(n: number): number[] { return n < 128 ? [n] : n < 256 ? [0x81, n] : [0x82, n >> 8, n & 255]; }
function derInt(b: Uint8Array): number[] {
  let i = 0;
  while (i < b.length - 1 && b[i] === 0) i++;
  const v = Array.from(b.slice(i));
  if (v[0] & 0x80) v.unshift(0);
  return [0x02, ...derLen(v.length), ...v];
}

export function p1363ToDer(sig: Uint8Array): Uint8Array {
  const n = sig.length / 2;
  const body = [...derInt(sig.slice(0, n)), ...derInt(sig.slice(n))];
  return new Uint8Array([0x30, ...derLen(body.length), ...body]);
}

export function derToP1363(der: Uint8Array, size: number): Uint8Array {
  let p = 0;
  const readLen = () => { let l = der[p++]; if (l & 0x80) { const k = l & 0x7f; l = 0; for (let i = 0; i < k; i++) l = (l << 8) | der[p++]; } return l; };
  if (der[p++] !== 0x30) throw new Error('Tanda tangan DER tidak valid.');
  readLen();
  const out = new Uint8Array(size * 2);
  for (let part = 0; part < 2; part++) {
    if (der[p++] !== 0x02) throw new Error('Tanda tangan DER tidak valid (INTEGER tidak ditemukan).');
    let l = readLen();
    let start = p;
    while (l > size && der[start] === 0) { start++; l--; }
    if (l > size) throw new Error('Tanda tangan DER tidak cocok dengan kurva yang dipilih.');
    out.set(der.slice(start, start + l), part * size + (size - l));
    p = start + l;
  }
  return out;
}

export interface SignOpts extends KeyOpts { saltLength?: number; sigFormat?: SigFormat }

function signAlg(o: SignOpts): any {
  if (o.kind === 'rsa-pss') return { name: 'RSA-PSS', saltLength: o.saltLength ?? 32 };
  if (o.kind === 'ecdsa') return { name: 'ECDSA', hash: o.hash ?? 'SHA-256' };
  return { name: 'Ed25519' };
}

export async function sign(o: SignOpts, privText: string, data: Uint8Array): Promise<Uint8Array> {
  const key = await importForKind(privText, o, 'private');
  const sig = new Uint8Array(await crypto.subtle.sign(signAlg(o), key, buf(data)));
  return o.kind === 'ecdsa' && o.sigFormat === 'der' ? p1363ToDer(sig) : sig;
}

export async function verify(o: SignOpts, pubText: string, data: Uint8Array, sig: Uint8Array): Promise<boolean> {
  const key = await importForKind(pubText, o, 'public');
  const raw = o.kind === 'ecdsa' && o.sigFormat === 'der' ? derToP1363(sig, curveBytes[o.curve ?? 'P-256']) : sig;
  return crypto.subtle.verify(signAlg(o), key, buf(raw), buf(data));
}

// ---- ECDH ----
export async function ecdhDerive(privText: string, pubText: string, curve: Curve): Promise<string> {
  const priv = await importForKind(privText, { kind: 'ecdh', curve }, 'private');
  const pub = await importForKind(pubText, { kind: 'ecdh', curve }, 'public');
  const bits = curve === 'P-521' ? 528 : curve === 'P-384' ? 384 : 256;
  return toHex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, priv, bits)));
}
