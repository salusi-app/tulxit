// Password & passphrase: pengacak aman (crypto.getRandomValues) tanpa bias modulo.
import { WORDS } from './wordlist';

/** Bilangan acak seragam 0..max-1 (rejection sampling pada Uint32). */
export function randomInt(max: number): number {
  if (!Number.isInteger(max) || max < 1 || max > 2 ** 32) throw new Error('Batas acak tidak valid.');
  if (max === 1) return 0;
  const lim = Math.floor(2 ** 32 / max) * max, buf = new Uint32Array(1);
  do { globalThis.crypto.getRandomValues(buf); } while (buf[0] >= lim);
  return buf[0] % max;
}
export const pick = <T,>(a: readonly T[]): T => a[randomInt(a.length)];
export function shuffle<T>(a: T[]): T[] { for (let i = a.length - 1; i > 0; i--) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

export const SETS = { lower: 'abcdefghijklmnopqrstuvwxyz', upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{};:,.?/' } as const;
const AMBIG = /[Il1O0o|`'"]/g;

export interface PwOptions { length: number; lower: boolean; upper: boolean; digits: boolean; symbols: boolean; noAmbiguous: boolean; symbolSet?: string }
export interface PwResult { value: string; bits: number; pool: number }

export function generatePassword(o: PwOptions): PwResult {
  const sets = ([['lower', SETS.lower], ['upper', SETS.upper], ['digits', SETS.digits], ['symbols', o.symbolSet || SETS.symbols]] as const)
    .filter(([k]) => o[k]).map(([, chars]) => [...new Set((o.noAmbiguous ? chars.replace(AMBIG, '') : chars).split(''))]).filter((s) => s.length);
  if (!sets.length) throw new Error('Pilih minimal satu jenis karakter.');
  if (o.length < sets.length) throw new Error(`Panjang minimal ${sets.length} agar tiap jenis karakter muncul.`);
  if (o.length > 256) throw new Error('Panjang maksimal 256.');
  const pool = [...new Set(sets.flat())];
  const chars = sets.map((s) => pick(s)); // jaminan: minimal satu dari tiap jenis
  while (chars.length < o.length) chars.push(pick(pool));
  shuffle(chars);
  // Batas atas entropi: o.length * log2(pool). Syarat "minimal satu tiap jenis" mengurangi sedikit; dibulatkan ke bawah.
  return { value: chars.join(''), pool: pool.length, bits: Math.floor(o.length * Math.log2(pool.length) - penaltyBits(o.length, sets.map((s) => s.length), pool.length)) };
}
/** Perkiraan konservatif bit yang hilang akibat syarat "tiap jenis minimal satu" (kemungkinan kombinasi yang ditolak). */
function penaltyBits(len: number, sizes: number[], pool: number): number {
  let miss = 0; for (const s of sizes) miss += ((pool - s) / pool) ** len;
  return miss >= 1 ? 0 : -Math.log2(1 - Math.min(miss, 0.999));
}

export interface PpOptions { words: number; separator: string; capitalize: boolean; number: boolean }
export function generatePassphrase(o: PpOptions): PwResult {
  if (o.words < 3 || o.words > 20) throw new Error('Jumlah kata harus 3–20.');
  const ws = Array.from({ length: o.words }, () => pick(WORDS)).map((w) => (o.capitalize ? w[0].toUpperCase() + w.slice(1) : w));
  let bits = o.words * Math.log2(WORDS.length), value = ws.join(o.separator);
  if (o.number) { const n = randomInt(100); const at = randomInt(o.words); ws[at] += String(n); value = ws.join(o.separator); bits += Math.log2(100) + Math.log2(o.words); }
  return { value, bits: Math.floor(bits), pool: WORDS.length };
}
export const strength = (bits: number): { label: string; level: 0 | 1 | 2 | 3 } => bits < 40 ? { label: 'Lemah', level: 0 } : bits < 60 ? { label: 'Sedang', level: 1 } : bits < 80 ? { label: 'Kuat', level: 2 } : { label: 'Sangat kuat', level: 3 };
