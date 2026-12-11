// Kalkulator developer: basis angka, bitwise, ukuran byte, chmod, IEEE-754. Murni, tanpa dependensi.

// ---------- basis angka ----------
export const BASES = [2, 8, 10, 16] as const;
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

/** Parse bilangan bulat besar. Awalan 0x/0b/0o menentukan basis; selain itu pakai `base` (default 10). Garis bawah dan spasi diabaikan. */
export function parseBig(input: string, base = 10): bigint {
  let s = input.trim().replace(/[_\s]/g, '').toLowerCase();
  if (!s) throw new Error('Masukkan angka.');
  let neg = false;
  if (s[0] === '-' || s[0] === '+') { neg = s[0] === '-'; s = s.slice(1); }
  const pre = /^0([xbo])/.exec(s);
  if (pre) { base = pre[1] === 'x' ? 16 : pre[1] === 'b' ? 2 : 8; s = s.slice(2); }
  if (!s) throw new Error('Angka tidak lengkap.');
  let n = 0n;
  const B = BigInt(base);
  for (const c of s) {
    const d = DIGITS.indexOf(c);
    if (d < 0 || d >= base) throw new Error(`Karakter "${c}" tidak valid untuk basis ${base}.`);
    n = n * B + BigInt(d);
  }
  return neg ? -n : n;
}
export function toBase(n: bigint, base: number): string {
  if (n === 0n) return '0';
  const neg = n < 0n; if (neg) n = -n;
  const B = BigInt(base); let s = '';
  while (n > 0n) { s = DIGITS[Number(n % B)] + s; n /= B; }
  return neg ? '-' + s : s;
}
export const group = (s: string, size: number, sep = ' ') => { const neg = s.startsWith('-'); const t = neg ? s.slice(1) : s; const out: string[] = []; for (let i = t.length; i > 0; i -= size) out.unshift(t.slice(Math.max(0, i - size), i)); return (neg ? '-' : '') + out.join(sep); };

export type Bits = 8 | 16 | 32 | 64;
export const BIT_WIDTHS: Bits[] = [8, 16, 32, 64];
export const mask = (bits: number) => (1n << BigInt(bits)) - 1n;
/** Nilai tanpa tanda (modulo 2^bits) — representasi two's complement. */
export const toUnsigned = (n: bigint, bits: number) => n & mask(bits);
export const toSigned = (u: bigint, bits: number) => { const m = u & mask(bits); return m >> BigInt(bits - 1) ? m - (1n << BigInt(bits)) : m; };
export const fitsBits = (n: bigint, bits: number) => n >= -(1n << BigInt(bits - 1)) && n < (1n << BigInt(bits));

export interface BaseRow { base: number; text: string }
export function allBases(n: bigint): BaseRow[] { return BASES.map((b) => ({ base: b, text: toBase(n, b) })); }

// ---------- bitwise ----------
export type BitOp = 'and' | 'or' | 'xor' | 'not' | 'shl' | 'shr' | 'ushr';
export interface BitResult { unsigned: bigint; signed: bigint; bin: string; hex: string }
export function bitwise(a: bigint, b: bigint, op: BitOp, bits: Bits): BitResult {
  const m = mask(bits), x = a & m, y = b & m;
  let r: bigint;
  switch (op) {
    case 'and': r = x & y; break;
    case 'or': r = x | y; break;
    case 'xor': r = x ^ y; break;
    case 'not': r = ~x & m; break;
    case 'shl': r = (x << BigInt(Number(b))) & m; break;
    case 'shr': r = (toSigned(x, bits) >> BigInt(Number(b))) & m; break;
    case 'ushr': r = x >> BigInt(Number(b)); break;
  }
  if ((op === 'shl' || op === 'shr' || op === 'ushr') && (b < 0n || b >= BigInt(bits))) throw new Error(`Jumlah geser harus 0–${bits - 1}.`);
  return { unsigned: r, signed: toSigned(r, bits), bin: r.toString(2).padStart(bits, '0'), hex: r.toString(16).toUpperCase().padStart(bits / 4, '0') };
}
export const popcount = (n: bigint) => { let c = 0; while (n > 0n) { c += Number(n & 1n); n >>= 1n; } return c; };

// ---------- ukuran byte ----------
export const DEC_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const;
export const BIN_UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'] as const;
export const ALL_UNITS = [...DEC_UNITS, ...BIN_UNITS.slice(1)] as string[];
export const unitBytes = (u: string): number => {
  const d = DEC_UNITS.indexOf(u as (typeof DEC_UNITS)[number]); if (d >= 0) return 1000 ** d;
  const b = BIN_UNITS.indexOf(u as (typeof BIN_UNITS)[number]); if (b >= 0) return 1024 ** b;
  throw new Error(`Satuan tidak dikenal: ${u}`);
};
export function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  if (n === 0) return '0';
  const a = Math.abs(n);
  if (a >= 1e15 || a < 1e-6) return n.toExponential(4);
  return String(Number(n.toPrecision(10)));
}
export interface ByteRow { unit: string; binary: boolean; value: number }
export function convertBytes(value: number, unit: string): ByteRow[] {
  const bytes = value * unitBytes(unit);
  return [...DEC_UNITS.map((u) => ({ unit: u, binary: false, value: bytes / unitBytes(u) })), ...BIN_UNITS.slice(1).map((u) => ({ unit: u, binary: true, value: bytes / unitBytes(u) }))];
}
/** Berapa ukuran sebenarnya yang tampil di OS untuk label disk desimal (mis. 500 GB → 465,66 GiB). */
export function humanBytes(bytes: number, binary: boolean): string {
  const units = binary ? BIN_UNITS : DEC_UNITS, k = binary ? 1024 : 1000;
  let i = 0, v = Math.abs(bytes);
  while (v >= k && i < units.length - 1) { v /= k; i++; }
  return `${bytes < 0 ? '-' : ''}${Number(v.toFixed(2))} ${units[i]}`;
}

// ---------- chmod ----------
export interface Perm { r: boolean; w: boolean; x: boolean }
export interface Mode { owner: Perm; group: Perm; other: Perm; setuid: boolean; setgid: boolean; sticky: boolean }
const p3 = (n: number): Perm => ({ r: !!(n & 4), w: !!(n & 2), x: !!(n & 1) });
const pn = (p: Perm) => (p.r ? 4 : 0) + (p.w ? 2 : 0) + (p.x ? 1 : 0);
export function parseOctal(s: string): Mode {
  const t = s.trim();
  if (!/^[0-7]{3,4}$/.test(t)) throw new Error('Mode oktal harus 3–4 digit 0–7 (mis. 755 atau 4755).');
  const d = t.padStart(4, '0').split('').map(Number);
  return { setuid: !!(d[0] & 4), setgid: !!(d[0] & 2), sticky: !!(d[0] & 1), owner: p3(d[1]), group: p3(d[2]), other: p3(d[3]) };
}
export function toOctal(m: Mode): string {
  const sp = (m.setuid ? 4 : 0) + (m.setgid ? 2 : 0) + (m.sticky ? 1 : 0);
  return (sp ? String(sp) : '') + pn(m.owner) + pn(m.group) + pn(m.other);
}
export function toSymbolic(m: Mode): string {
  const tri = (p: Perm, special: boolean, ch: 's' | 't') => `${p.r ? 'r' : '-'}${p.w ? 'w' : '-'}${special ? (p.x ? ch : ch.toUpperCase()) : p.x ? 'x' : '-'}`;
  return tri(m.owner, m.setuid, 's') + tri(m.group, m.setgid, 's') + tri(m.other, m.sticky, 't');
}
export function parseSymbolic(s: string): Mode {
  const t = s.trim().replace(/^[-dlcbps]/, (c) => (s.trim().length === 10 ? '' : c));
  if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(t)) throw new Error('Mode simbolik harus 9 karakter seperti rwxr-xr-x.');
  const one = (x: string): Perm => ({ r: x[0] === 'r', w: x[1] === 'w', x: /[xst]/.test(x[2]) });
  return { owner: one(t.slice(0, 3)), group: one(t.slice(3, 6)), other: one(t.slice(6, 9)), setuid: /[sS]/.test(t[2]), setgid: /[sS]/.test(t[5]), sticky: /[tT]/.test(t[8]) };
}
export function chmodClassic(m: Mode): string {
  const part = (who: string, p: Perm) => `${who}=${p.r ? 'r' : ''}${p.w ? 'w' : ''}${p.x ? 'x' : ''}`;
  return [part('u', m.owner), part('g', m.group), part('o', m.other)].join(',');
}

// ---------- IEEE-754 ----------
export interface Float {
  bits: string; sign: number; exponent: string; mantissa: string; hex: string;
  kind: 'zero' | 'subnormal' | 'normal' | 'infinity' | 'nan'; value: number; exact: string; expValue: number | null;
}
const FMT = { 32: { e: 8, m: 23, bias: 127 }, 64: { e: 11, m: 52, bias: 1023 } } as const;

/** Nilai persis dari mant × 2^exp sebagai string desimal. */
export function exactDecimal(mant: bigint, exp: number): string {
  if (mant === 0n) return '0';
  if (exp >= 0) return (mant << BigInt(exp)).toString();
  const k = -exp, digits = (mant * 5n ** BigInt(k)).toString().padStart(k + 1, '0');
  const int = digits.slice(0, digits.length - k), frac = digits.slice(digits.length - k).replace(/0+$/, '');
  return frac ? `${int}.${frac}` : int;
}
export function decodeBits(bits: string, size: 32 | 64): Float {
  const f = FMT[size];
  if (bits.length !== size || /[^01]/.test(bits)) throw new Error(`Butuh tepat ${size} bit biner.`);
  const sign = Number(bits[0]), e = bits.slice(1, 1 + f.e), m = bits.slice(1 + f.e);
  const eN = parseInt(e, 2), mN = BigInt('0b' + m);
  const hex = BigInt('0b' + bits).toString(16).toUpperCase().padStart(size / 4, '0');
  const dv = new DataView(new ArrayBuffer(8));
  if (size === 32) dv.setUint32(0, Number(BigInt('0b' + bits)), false); else dv.setBigUint64(0, BigInt('0b' + bits), false);
  const value = size === 32 ? dv.getFloat32(0, false) : dv.getFloat64(0, false);
  const maxE = (1 << f.e) - 1;
  let kind: Float['kind'], exact: string, expValue: number | null = null;
  const s = sign ? '-' : '';
  if (eN === maxE) { kind = mN === 0n ? 'infinity' : 'nan'; exact = kind === 'nan' ? 'NaN' : `${s}∞`; }
  else if (eN === 0) { kind = mN === 0n ? 'zero' : 'subnormal'; expValue = 1 - f.bias; exact = s + exactDecimal(mN, 1 - f.bias - f.m); }
  else { kind = 'normal'; expValue = eN - f.bias; exact = s + exactDecimal((1n << BigInt(f.m)) | mN, eN - f.bias - f.m); }
  return { bits, sign, exponent: e, mantissa: m, hex, kind, value, exact, expValue };
}
export function encodeFloat(x: number, size: 32 | 64): Float {
  const dv = new DataView(new ArrayBuffer(8));
  let bits: string;
  if (size === 32) { dv.setFloat32(0, x, false); bits = dv.getUint32(0, false).toString(2).padStart(32, '0'); }
  else { dv.setFloat64(0, x, false); bits = dv.getBigUint64(0, false).toString(2).padStart(64, '0'); }
  return decodeBits(bits, size);
}
/** Terima desimal ("0.1", "1e-3", "NaN", "inf") atau hex/biner dengan awalan 0x / 0b. */
export function parseFloatInput(s: string, size: 32 | 64): Float {
  const t = s.trim().toLowerCase();
  if (!t) throw new Error('Masukkan angka.');
  if (/^0x[0-9a-f]+$/.test(t)) { const n = BigInt(t); if (n >> BigInt(size)) throw new Error(`Hex melebihi ${size} bit.`); return decodeBits(n.toString(2).padStart(size, '0'), size); }
  if (/^0b[01]+$/.test(t)) { if (t.length - 2 !== size) throw new Error(`Butuh tepat ${size} bit biner.`); return decodeBits(t.slice(2), size); }
  if (t === 'nan') return encodeFloat(NaN, size);
  if (/^[+-]?inf(inity)?$/.test(t)) return encodeFloat(t[0] === '-' ? -Infinity : Infinity, size);
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/.test(t)) throw new Error('Format angka tidak dikenal.');
  return encodeFloat(Number(t), size);
}
