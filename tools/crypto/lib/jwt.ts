// JWT: decode, verify, dan generate (HS/RS/PS/ES/EdDSA). Semua lokal; kunci tidak pernah dikirim ke mana pun.
import { buf, fromBase64, text, toBase64, utf8 } from './bytes';
import { importKeyAny } from './asym';

export const JWT_ALGS = ['HS256', 'HS384', 'HS512', 'RS256', 'RS384', 'RS512', 'PS256', 'PS384', 'PS512', 'ES256', 'ES384', 'ES512', 'EdDSA'] as const;
export type JwtAlg = (typeof JWT_ALGS)[number];

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  signingInput: string;
}

export function jwtDecode(token: string): DecodedJwt {
  const parts = token.trim().split('.');
  if (parts.length !== 3) throw new Error('JWT harus terdiri dari 3 bagian dipisah titik (header.payload.signature).');
  const json = (s: string, name: string) => {
    try { return JSON.parse(text(fromBase64(s))) as Record<string, unknown>; } catch { throw new Error(`Bagian ${name} bukan Base64URL/JSON yang valid.`); }
  };
  return { header: json(parts[0], 'header'), payload: json(parts[1], 'payload'), signature: parts[2], signingInput: `${parts[0]}.${parts[1]}` };
}

const bits = (alg: string) => alg.slice(-3) === '512' ? 'SHA-512' : alg.slice(-3) === '384' ? 'SHA-384' : 'SHA-256';

function params(alg: JwtAlg): { alg: any; import: any; usage: 'hmac' | 'asym' } {
  const hash = bits(alg);
  if (alg.startsWith('HS')) return { alg: { name: 'HMAC' }, import: { name: 'HMAC', hash }, usage: 'hmac' };
  if (alg.startsWith('RS')) return { alg: { name: 'RSASSA-PKCS1-v1_5' }, import: { name: 'RSASSA-PKCS1-v1_5', hash }, usage: 'asym' };
  if (alg.startsWith('PS')) return { alg: { name: 'RSA-PSS', saltLength: Number(hash.slice(4)) / 8 }, import: { name: 'RSA-PSS', hash }, usage: 'asym' };
  if (alg.startsWith('ES')) return { alg: { name: 'ECDSA', hash }, import: { name: 'ECDSA', namedCurve: alg === 'ES256' ? 'P-256' : alg === 'ES384' ? 'P-384' : 'P-521' }, usage: 'asym' };
  return { alg: { name: 'Ed25519' }, import: { name: 'Ed25519' }, usage: 'asym' };
}

export type SecretFormat = 'text' | 'base64';
const secretBytes = (s: string, f: SecretFormat) => (f === 'base64' ? fromBase64(s) : utf8(s));

async function hmacKey(alg: JwtAlg, secret: string, fmt: SecretFormat, usage: KeyUsage) {
  if (!secret) throw new Error('Secret HMAC masih kosong.');
  return crypto.subtle.importKey('raw', buf(secretBytes(secret, fmt)), params(alg).import, false, [usage]);
}

export interface VerifyResult { valid: boolean; alg: string; note?: string }

export async function jwtVerify(token: string, key: string, fmt: SecretFormat): Promise<VerifyResult> {
  const d = jwtDecode(token);
  const alg = String(d.header.alg ?? '');
  if (alg.toLowerCase() === 'none') return { valid: false, alg, note: 'Token memakai alg "none" (tidak ditandatangani). Jangan percayai isinya.' };
  if (!(JWT_ALGS as readonly string[]).includes(alg)) throw new Error(`Algoritma "${alg}" belum didukung.`);
  const p = params(alg as JwtAlg);
  const k = p.usage === 'hmac' ? await hmacKey(alg as JwtAlg, key, fmt, 'verify') : await importKeyAny(key, p.import, ['verify'], 'public');
  const valid = await crypto.subtle.verify(p.alg, k, buf(fromBase64(d.signature)), buf(utf8(d.signingInput)));
  return { valid, alg };
}

export async function jwtSign(alg: JwtAlg, payloadJson: string, key: string, fmt: SecretFormat, extraHeader: Record<string, unknown> = {}): Promise<string> {
  let payload: unknown;
  try { payload = JSON.parse(payloadJson); } catch { throw new Error('Payload bukan JSON yang valid.'); }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Payload harus berupa objek JSON.');
  const enc = (o: unknown) => toBase64(utf8(JSON.stringify(o)), true, false);
  const input = `${enc({ alg, typ: 'JWT', ...extraHeader })}.${enc(payload)}`;
  const p = params(alg);
  const k = p.usage === 'hmac' ? await hmacKey(alg, key, fmt, 'sign') : await importKeyAny(key, p.import, ['sign'], 'private');
  const sig = new Uint8Array(await crypto.subtle.sign(p.alg, k, buf(utf8(input))));
  return `${input}.${toBase64(sig, true, false)}`;
}

/** Terjemahan klaim waktu (exp, nbf, iat) menjadi tanggal dan status. */
export function jwtTimes(payload: Record<string, unknown>, nowMs = Date.now()): { claim: string; iso: string; status: string }[] {
  const out: { claim: string; iso: string; status: string }[] = [];
  for (const c of ['iat', 'nbf', 'exp'] as const) {
    const v = payload[c];
    if (typeof v !== 'number') continue;
    const iso = new Date(v * 1000).toISOString();
    const past = v * 1000 <= nowMs;
    const status = c === 'exp' ? (past ? 'sudah kedaluwarsa' : 'masih berlaku') : c === 'nbf' ? (past ? 'sudah aktif' : 'belum aktif') : 'diterbitkan';
    out.push({ claim: c, iso, status });
  }
  return out;
}
