// Helper byte/teks bersama untuk seluruh modul Crypto. Murni TypeScript, tanpa dependensi.

export const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s);
export const text = (b: Uint8Array): string => new TextDecoder('utf-8').decode(b);
/** Typing helper: Web Crypto meminta BufferSource, sedangkan Uint8Array modern bertipe generik. */
export const buf = (u: Uint8Array): BufferSource => u as unknown as BufferSource;

export function toHex(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i++) s += b[i].toString(16).padStart(2, '0');
  return s;
}

export function fromHex(input: string): Uint8Array {
  const s = input.replace(/^0x/i, '').replace(/[\s:,-]/g, '');
  if (s.length % 2 !== 0 || /[^0-9a-f]/i.test(s)) throw new Error('Hex tidak valid: harus berisi karakter 0-9 a-f dengan jumlah genap.');
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function toBase64(b: Uint8Array, url = false, pad = true): string {
  let bin = '';
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
  let s = btoa(bin);
  if (url) s = s.replace(/\+/g, '-').replace(/\//g, '_');
  if (!pad) s = s.replace(/=+$/, '');
  return s;
}

/** Menerima Base64 standar maupun URL-safe, dengan atau tanpa padding dan spasi. */
export function fromBase64(input: string): Uint8Array {
  let s = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (/[^A-Za-z0-9+/=]/.test(s)) throw new Error('Base64 tidak valid: ada karakter di luar alfabet Base64.');
  s = s.replace(/=+$/, '');
  if (s.length % 4 === 1) throw new Error('Base64 tidak valid: panjang tidak masuk akal.');
  s += '='.repeat((4 - (s.length % 4)) % 4);
  let bin: string;
  try { bin = atob(s); } catch { throw new Error('Base64 tidak valid.'); }
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

export const randomBytes = (n: number): Uint8Array => crypto.getRandomValues(new Uint8Array(n));

export function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

/** Format representasi byte di antarmuka. */
export type ByteFormat = 'utf8' | 'hex' | 'base64';

export function parseBytes(s: string, fmt: ByteFormat): Uint8Array {
  if (fmt === 'hex') return fromHex(s);
  if (fmt === 'base64') return fromBase64(s);
  return utf8(s);
}

export function formatBytes(b: Uint8Array, fmt: ByteFormat | 'base64url'): string {
  if (fmt === 'hex') return toHex(b);
  if (fmt === 'base64') return toBase64(b);
  if (fmt === 'base64url') return toBase64(b, true, false);
  return text(b);
}
