// Generator ID: UUID v1/v4/v7, ULID, NanoID, KSUID + validasi dan ekstrak waktu.
// Semua memakai crypto.getRandomValues. Tanpa dependensi.

export const randomBytes = (n: number): Uint8Array => globalThis.crypto.getRandomValues(new Uint8Array(n));
const hex = (b: ArrayLike<number>) => Array.from(b as number[], (x) => x.toString(16).padStart(2, '0')).join('');
const fmtUuid = (h: string) => `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;

export function uuidv4(): string {
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return fmtUuid(hex(b));
}

// v7: 48 bit ms + 12 bit counter (monoton dalam ms yang sama) + 62 bit acak.
let v7ms = 0, v7seq = 0;
export function uuidv7(now: number = Date.now()): string {
  if (now > v7ms) { v7ms = now; v7seq = (randomBytes(2)[0] << 4 | randomBytes(1)[0] >> 4) & 0x3ff; }
  else { v7seq++; if (v7seq > 0xfff) { v7ms++; v7seq = 0; } }
  const b = randomBytes(16);
  let ms = v7ms;
  for (let i = 5; i >= 0; i--) { b[i] = ms % 256; ms = Math.floor(ms / 256); }
  b[6] = 0x70 | (v7seq >> 8);
  b[7] = v7seq & 0xff;
  b[8] = (b[8] & 0x3f) | 0x80;
  return fmtUuid(hex(b));
}

// v1: waktu 100ns sejak 1582-10-15, node acak dengan bit multicast (RFC 9562 §6.10).
const GREG_OFFSET_MS = 12219292800000n;
let v1Clock = (randomBytes(2)[0] << 8 | randomBytes(2)[1]) & 0x3fff;
const v1Node = (() => { const n = randomBytes(6); n[0] |= 0x01; return n; })();
let v1Last = 0n;
export function uuidv1(now: number = Date.now()): string {
  let t = (BigInt(now) + GREG_OFFSET_MS) * 10000n;
  if (t <= v1Last) t = v1Last + 1n;
  v1Last = t;
  const tl = (t & 0xffffffffn).toString(16).padStart(8, '0');
  const tm = ((t >> 32n) & 0xffffn).toString(16).padStart(4, '0');
  const th = (((t >> 48n) & 0x0fffn) | 0x1000n).toString(16).padStart(4, '0');
  const cs = ((v1Clock & 0x3fff) | 0x8000).toString(16).padStart(4, '0');
  return `${tl}-${tm}-${th}-${cs}-${hex(v1Node)}`;
}

// ULID: Crockford base32, 48 bit waktu (10 char) + 80 bit acak (16 char); monoton dalam ms yang sama.
const CROCK = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
let ulidMs = -1, ulidRand = 0n;
export function ulid(now: number = Date.now()): string {
  if (now > ulidMs) { ulidMs = now; ulidRand = BigInt('0x' + hex(randomBytes(10))); }
  else { ulidRand = (ulidRand + 1n) & ((1n << 80n) - 1n); }
  let t = ulidMs, ts = '';
  for (let i = 0; i < 10; i++) { ts = CROCK[t % 32] + ts; t = Math.floor(t / 32); }
  let r = ulidRand, rs = '';
  for (let i = 0; i < 16; i++) { rs = CROCK[Number(r & 31n)] + rs; r >>= 5n; }
  return ts + rs;
}

export const NANO_DEFAULT = '_-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
export function nanoid(size = 21, alphabet = NANO_DEFAULT): string {
  if (alphabet.length < 2 || alphabet.length > 256) throw new Error('Alfabet harus 2–256 karakter.');
  if (size < 1 || size > 1024) throw new Error('Panjang NanoID harus 1–1024.');
  const mask = (2 << (31 - Math.clz32((alphabet.length - 1) | 1))) - 1; // rejection sampling: tanpa bias modulo
  let out = '';
  while (out.length < size) {
    const bytes = randomBytes(Math.ceil((1.6 * mask * (size - out.length)) / alphabet.length) + 8);
    for (const x of bytes) { const c = alphabet[x & mask]; if (c) { out += c; if (out.length === size) break; } }
  }
  return out;
}

// KSUID: 4 byte detik sejak 2014-03-05 (epoch 1400000000) + 16 byte acak, base62 27 char.
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const KSUID_EPOCH = 1400000000;
export function ksuid(now: number = Date.now()): string {
  const b = randomBytes(20);
  new DataView(b.buffer).setUint32(0, Math.floor(now / 1000) - KSUID_EPOCH);
  let n = BigInt('0x' + hex(b)), s = '';
  while (n > 0n) { s = B62[Number(n % 62n)] + s; n /= 62n; }
  return s.padStart(27, '0');
}

export type IdKind = 'uuid-v1' | 'uuid-v4' | 'uuid-v7' | 'ulid' | 'nanoid' | 'ksuid';
export const ID_KINDS: { id: IdKind; label: string }[] = [
  { id: 'uuid-v4', label: 'UUID v4 (acak)' }, { id: 'uuid-v7', label: 'UUID v7 (berurut waktu)' }, { id: 'uuid-v1', label: 'UUID v1 (waktu + node)' },
  { id: 'ulid', label: 'ULID' }, { id: 'nanoid', label: 'NanoID' }, { id: 'ksuid', label: 'KSUID' },
];

export interface GenOptions { kind: IdKind; count: number; upper?: boolean; noHyphen?: boolean; nanoSize?: number; nanoAlphabet?: string }

export function generateIds(o: GenOptions): string[] {
  const count = Math.max(1, Math.min(1000, Math.floor(o.count || 1)));
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    let s: string;
    switch (o.kind) {
      case 'uuid-v1': s = uuidv1(); break;
      case 'uuid-v4': s = uuidv4(); break;
      case 'uuid-v7': s = uuidv7(); break;
      case 'ulid': s = ulid(); break;
      case 'nanoid': s = nanoid(o.nanoSize ?? 21, o.nanoAlphabet || NANO_DEFAULT); break;
      case 'ksuid': s = ksuid(); break;
    }
    if (o.kind.startsWith('uuid')) { if (o.noHyphen) s = s.replace(/-/g, ''); if (o.upper) s = s.toUpperCase(); }
    else if (o.upper && o.kind !== 'nanoid' && o.kind !== 'ulid') s = s.toUpperCase();
    out.push(s);
  }
  return out;
}

export interface Inspection { valid: boolean; type?: string; version?: number; variant?: string; time?: Date; note: string }

export function inspectId(raw: string): Inspection {
  const s = raw.trim();
  const u = s.replace(/^urn:uuid:/i, '').replace(/^\{|\}$/g, '');
  const um = /^([0-9a-f]{8})-?([0-9a-f]{4})-?([0-9a-f]{4})-?([0-9a-f]{4})-?([0-9a-f]{12})$/i.exec(u);
  if (um) {
    const [, a, b, c, d, e] = um;
    const version = parseInt(c[0], 16);
    const v = parseInt(d[0], 16);
    const variant = v < 8 ? 'NCS (0xxx)' : v < 12 ? 'RFC 9562 (10xx)' : v < 14 ? 'Microsoft (110x)' : 'Cadangan (111x)';
    if (/^0{8}-?0{4}-?0{4}-?0{4}-?0{12}$/.test(u)) return { valid: true, type: 'UUID nil', note: 'UUID nil (semua nol).' };
    if (/^f{8}-?f{4}-?f{4}-?f{4}-?f{12}$/i.test(u)) return { valid: true, type: 'UUID max', note: 'UUID max (semua f).' };
    let time: Date | undefined;
    if (version === 7) time = new Date(parseInt(a + b, 16));
    if (version === 1) {
      const t = (BigInt('0x' + c.slice(1) + b + a) / 10000n) - GREG_OFFSET_MS;
      time = new Date(Number(t));
    }
    const note = version === 7 || version === 1 ? 'Waktu pembuatan terbaca dari UUID.' : version === 4 ? 'UUID acak, tidak memuat waktu.' : `UUID versi ${version}, tidak memuat waktu yang bisa dibaca di sini.`;
    return { valid: variant.startsWith('RFC') && version >= 1 && version <= 8, type: `UUID v${version}`, version, variant, time, note: variant.startsWith('RFC') ? note : `${note} Varian bukan RFC 9562, mungkin bukan UUID standar.` };
  }
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(s)) {
    const up = s.toUpperCase();
    if (CROCK.indexOf(up[0]) > 7) return { valid: false, type: 'ULID', note: 'Karakter pertama ULID harus 0–7 (kalau lebih, melewati batas 48 bit waktu).' };
    let ms = 0;
    for (let i = 0; i < 10; i++) ms = ms * 32 + CROCK.indexOf(up[i]);
    return { valid: true, type: 'ULID', time: new Date(ms), note: 'Waktu pembuatan terbaca dari 10 karakter pertama.' };
  }
  if (/^[0-9A-Za-z]{27}$/.test(s)) {
    let n = 0n;
    for (const ch of s) n = n * 62n + BigInt(B62.indexOf(ch));
    if (n >> 160n) return { valid: false, note: 'Bukan KSUID: nilainya melebihi 160 bit.' };
    const secs = Number(n >> 128n);
    return { valid: true, type: 'KSUID', time: new Date((secs + KSUID_EPOCH) * 1000), note: '27 karakter base62; waktu (detik) dari 4 byte pertama.' };
  }
  return { valid: false, note: 'Format tidak dikenali (UUID, ULID, atau KSUID).' };
}
