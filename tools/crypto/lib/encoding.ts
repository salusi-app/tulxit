// Encoding teks <-> teks. Semua berbasis UTF-8; tidak ada yang dikirim ke server.
import { fromBase64, toBase64, utf8, text, toHex, fromHex } from './bytes';

export interface Encoding {
  id: string;
  label: string;
  encode: (s: string) => string;
  decode: (s: string) => string;
}

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Encode(b: Uint8Array): string {
  let bits = 0, val = 0, out = '';
  for (const byte of b) {
    val = (val << 8) | byte; bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  while (out.length % 8) out += '=';
  return out;
}

export function base32Decode(s: string): Uint8Array {
  const clean = s.replace(/[\s=]/g, '').toUpperCase();
  let bits = 0, val = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new Error(`Base32 tidak valid: karakter "${ch}" tidak dikenal (alfabet A-Z dan 2-7).`);
    val = (val << 5) | i; bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

export function htmlEncode(s: string): string {
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (ch === '&') out += '&amp;';
    else if (ch === '<') out += '&lt;';
    else if (ch === '>') out += '&gt;';
    else if (ch === '"') out += '&quot;';
    else if (ch === "'") out += '&#39;';
    else if (cp > 126) out += `&#x${cp.toString(16).toUpperCase()};`;
    else out += ch;
  }
  return out;
}

export function htmlDecode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, g: string) => {
    if (g[0] === '#') {
      const cp = g[1].toLowerCase() === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    return NAMED[g.toLowerCase()] ?? m;
  });
}

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...',
  ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.',
};
const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

export function morseEncode(s: string): string {
  return s.toUpperCase().split(/\s+/).filter(Boolean).map((w) =>
    [...w].map((c) => {
      const m = MORSE[c];
      if (!m) throw new Error(`Karakter "${c}" tidak didukung Morse.`);
      return m;
    }).join(' '),
  ).join(' / ');
}

export function morseDecode(s: string): string {
  return s.trim().split(/\s*\/\s*|\s{3,}/).map((w) =>
    w.trim().split(/\s+/).filter(Boolean).map((c) => {
      const ch = MORSE_REV[c];
      if (!ch) throw new Error(`Kode Morse "${c}" tidak dikenal. Pisahkan huruf dengan spasi dan kata dengan "/".`);
      return ch;
    }).join(''),
  ).join(' ');
}

export function rot13(s: string): string {
  return s.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

export const encodings: Encoding[] = [
  { id: 'base64', label: 'Base64', encode: (s) => toBase64(utf8(s)), decode: (s) => text(fromBase64(s)) },
  { id: 'base64url', label: 'Base64URL', encode: (s) => toBase64(utf8(s), true, false), decode: (s) => text(fromBase64(s)) },
  { id: 'base32', label: 'Base32', encode: (s) => base32Encode(utf8(s)), decode: (s) => text(base32Decode(s)) },
  { id: 'hex', label: 'Hex', encode: (s) => toHex(utf8(s)), decode: (s) => text(fromHex(s)) },
  {
    id: 'url', label: 'URL (komponen)',
    encode: (s) => encodeURIComponent(s),
    decode: (s) => { try { return decodeURIComponent(s); } catch { throw new Error('URL encoding tidak valid (ada % yang tidak lengkap).'); } },
  },
  { id: 'html', label: 'HTML entity', encode: htmlEncode, decode: htmlDecode },
  {
    id: 'binary', label: 'Binary',
    encode: (s) => [...utf8(s)].map((b) => b.toString(2).padStart(8, '0')).join(' '),
    decode: (s) => {
      const bits = s.replace(/\s+/g, '');
      if (/[^01]/.test(bits) || bits.length % 8) throw new Error('Binary tidak valid: harus berisi 0/1 dalam kelipatan 8 bit.');
      return text(new Uint8Array(bits.match(/.{8}/g)?.map((x) => parseInt(x, 2)) ?? []));
    },
  },
  { id: 'rot13', label: 'ROT13', encode: rot13, decode: rot13 },
  { id: 'morse', label: 'Morse', encode: morseEncode, decode: morseDecode },
];
