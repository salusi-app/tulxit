// Pembersih, transform, dan analisis teks. Semua murni dan sinkron.

export interface CleanOptions {
  invisible: boolean; diacritics: boolean; nonAscii: boolean; special: boolean; keep: string;
  doubleSpaces: boolean; trimLines: boolean; dupLines: boolean; blankLines: boolean;
}

export const defaultClean: CleanOptions = { invisible: true, diacritics: false, nonAscii: false, special: false, keep: '.,-_', doubleSpaces: true, trimLines: true, dupLines: false, blankLines: false };

const escRe = (s: string) => s.replace(/[\\\]^-]/g, '\\$&');

export function cleanText(input: string, o: CleanOptions): string {
  let t = input.replace(/\r\n?/g, '\n');
  if (o.invisible) t = t.replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  if (o.diacritics) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  if (o.nonAscii) t = t.replace(/[^\x00-\x7F]/g, '');
  if (o.special) t = t.replace(new RegExp(`[^\\p{L}\\p{N}\\s${escRe(o.keep)}]`, 'gu'), '');
  if (o.doubleSpaces) t = t.replace(/[ \t]{2,}/g, ' ');
  let lines = t.split('\n');
  if (o.trimLines) lines = lines.map((l) => l.trim());
  if (o.dupLines) { const seen = new Set<string>(); lines = lines.filter((l) => { if (!l.trim()) return true; if (seen.has(l)) return false; seen.add(l); return true; }); }
  if (o.blankLines) lines = lines.filter((l) => l.trim() !== '');
  return lines.join('\n');
}

export type TransformOp =
  | 'sort-asc' | 'sort-desc' | 'sort-num' | 'sort-len' | 'reverse' | 'shuffle'
  | 'upper' | 'lower' | 'title' | 'sentence' | 'swap'
  | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant' | 'slug'
  | 'add-prefix' | 'add-suffix' | 'del-prefix' | 'del-suffix' | 'join' | 'split';

export const TRANSFORMS: { id: TransformOp; label: string; group: string; labelEn: string; groupEn: string }[] = [
  { id: 'sort-asc', label: 'Urutkan A-Z', group: 'Urutan baris', labelEn: 'Sort A-Z', groupEn: 'Line order' },
  { id: 'sort-desc', label: 'Urutkan Z-A', group: 'Urutan baris', labelEn: 'Sort Z-A', groupEn: 'Line order' },
  { id: 'sort-num', label: 'Urutkan angka', group: 'Urutan baris', labelEn: 'Sort numbers', groupEn: 'Line order' },
  { id: 'sort-len', label: 'Urutkan panjang baris', group: 'Urutan baris', labelEn: 'Sort by line length', groupEn: 'Line order' },
  { id: 'reverse', label: 'Balik urutan', group: 'Urutan baris', labelEn: 'Reverse line order', groupEn: 'Line order' },
  { id: 'shuffle', label: 'Acak urutan', group: 'Urutan baris', labelEn: 'Shuffle line order', groupEn: 'Line order' },
  { id: 'upper', label: 'HURUF BESAR', group: 'Huruf', labelEn: 'UPPERCASE', groupEn: 'Letter case' },
  { id: 'lower', label: 'huruf kecil', group: 'Huruf', labelEn: 'lowercase', groupEn: 'Letter case' },
  { id: 'title', label: 'Huruf Awal Kata Besar', group: 'Huruf', labelEn: 'Title Case', groupEn: 'Letter case' },
  { id: 'sentence', label: 'Huruf awal kalimat besar', group: 'Huruf', labelEn: 'Sentence case', groupEn: 'Letter case' },
  { id: 'swap', label: 'tUkAr bEsAr/kEcIl', group: 'Huruf', labelEn: 'tOgGlE cAsE', groupEn: 'Letter case' },
  { id: 'camel', label: 'camelCase', group: 'Penamaan (per baris)', labelEn: 'camelCase', groupEn: 'Naming (per line)' },
  { id: 'pascal', label: 'PascalCase', group: 'Penamaan (per baris)', labelEn: 'PascalCase', groupEn: 'Naming (per line)' },
  { id: 'snake', label: 'snake_case', group: 'Penamaan (per baris)', labelEn: 'snake_case', groupEn: 'Naming (per line)' },
  { id: 'kebab', label: 'kebab-case', group: 'Penamaan (per baris)', labelEn: 'kebab-case', groupEn: 'Naming (per line)' },
  { id: 'constant', label: 'CONSTANT_CASE', group: 'Penamaan (per baris)', labelEn: 'CONSTANT_CASE', groupEn: 'Naming (per line)' },
  { id: 'slug', label: 'slugify', group: 'Penamaan (per baris)', labelEn: 'slugify', groupEn: 'Naming (per line)' },
  { id: 'add-prefix', label: 'Tambah awalan', group: 'Awalan, akhiran, gabung', labelEn: 'Add prefix', groupEn: 'Prefix, suffix, join' },
  { id: 'add-suffix', label: 'Tambah akhiran', group: 'Awalan, akhiran, gabung', labelEn: 'Add suffix', groupEn: 'Prefix, suffix, join' },
  { id: 'del-prefix', label: 'Hapus awalan', group: 'Awalan, akhiran, gabung', labelEn: 'Remove prefix', groupEn: 'Prefix, suffix, join' },
  { id: 'del-suffix', label: 'Hapus akhiran', group: 'Awalan, akhiran, gabung', labelEn: 'Remove suffix', groupEn: 'Prefix, suffix, join' },
  { id: 'join', label: 'Gabung baris jadi satu', group: 'Awalan, akhiran, gabung', labelEn: 'Join lines into one', groupEn: 'Prefix, suffix, join' },
  { id: 'split', label: 'Pecah jadi baris', group: 'Awalan, akhiran, gabung', labelEn: 'Split into lines', groupEn: 'Prefix, suffix, join' },
];

export const splitWords = (s: string): string[] =>
  s.replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const stripMarks = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const identCase = {
  camel: (s: string) => splitWords(s).map((w, i) => (i ? cap(w) : w.toLowerCase())).join(''),
  pascal: (s: string) => splitWords(s).map(cap).join(''),
  snake: (s: string) => splitWords(s).map((w) => w.toLowerCase()).join('_'),
  kebab: (s: string) => splitWords(s).map((w) => w.toLowerCase()).join('-'),
  constant: (s: string) => splitWords(s).map((w) => w.toUpperCase()).join('_'),
  slug: (s: string) => splitWords(stripMarks(s)).map((w) => w.toLowerCase()).join('-'),
};

export interface TransformParams { text?: string; sep?: string }

export function transform(input: string, op: TransformOp, p: TransformParams = {}): string {
  const lines = input.replace(/\r\n?/g, '\n').split('\n');
  const perLine = (f: (l: string) => string) => lines.map(f).join('\n');
  const t = p.text ?? '';
  switch (op) {
    case 'sort-asc': return [...lines].sort((a, b) => a.localeCompare(b, 'id')).join('\n');
    case 'sort-desc': return [...lines].sort((a, b) => b.localeCompare(a, 'id')).join('\n');
    case 'sort-num': return [...lines].sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) || a.localeCompare(b, 'id')).join('\n');
    case 'sort-len': return [...lines].sort((a, b) => a.length - b.length || a.localeCompare(b, 'id')).join('\n');
    case 'reverse': return [...lines].reverse().join('\n');
    case 'shuffle': { const a = [...lines]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.join('\n'); }
    case 'upper': return input.toUpperCase();
    case 'lower': return input.toLowerCase();
    case 'title': return input.toLowerCase().replace(/(^|[^\p{L}\p{N}'’])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
    case 'sentence': return input.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
    case 'swap': return [...input].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
    case 'camel': case 'pascal': case 'snake': case 'kebab': case 'constant': case 'slug': return perLine(identCase[op]);
    case 'add-prefix': return perLine((l) => t + l);
    case 'add-suffix': return perLine((l) => l + t);
    case 'del-prefix': return perLine((l) => (t && l.startsWith(t) ? l.slice(t.length) : l));
    case 'del-suffix': return perLine((l) => (t && l.endsWith(t) ? l.slice(0, -t.length) : l));
    case 'join': return lines.join((p.sep ?? '').replace(/\\n/g, '\n').replace(/\\t/g, '\t'));
    case 'split': { const sep = (p.sep ?? ',').replace(/\\n/g, '\n').replace(/\\t/g, '\t'); return sep ? input.split(sep).map((x) => x.trim()).join('\n') : input; }
  }
}

export interface TextStats {
  chars: number; charsNoSpace: number; words: number; lines: number; nonEmptyLines: number; paragraphs: number; sentences: number; bytes: number; readingMinutes: number;
  top: [string, number][];
}

export function analyze(text: string): TextStats {
  const words = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
  const freq = new Map<string, number>();
  for (const w of words) { const k = w.toLowerCase(); if (k.length >= 3) freq.set(k, (freq.get(k) ?? 0) + 1); }
  const top = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  const lines = text ? text.split(/\r\n?|\n/) : [];
  return {
    chars: [...text].length,
    charsNoSpace: [...text.replace(/\s/g, '')].length,
    words: words.length,
    lines: lines.length,
    nonEmptyLines: lines.filter((l) => l.trim()).length,
    paragraphs: text.trim() ? text.trim().split(/\n\s*\n/).length : 0,
    sentences: (text.match(/[^.!?\n]+[.!?]+(?=\s|$)|[^.!?\n]+$/gm) ?? []).filter((s) => /[\p{L}\p{N}]/u.test(s)).length,
    bytes: new TextEncoder().encode(text).length,
    readingMinutes: words.length ? Math.max(1, Math.ceil(words.length / 200)) : 0,
    top,
  };
}
