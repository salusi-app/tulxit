// Perapian teks hasil OCR dan statistik sederhana (fungsi murni).
export interface CleanOpts { joinLines: boolean; cleanSpaces: boolean }

/** Tesseract menutup keluaran dengan "\n\f"; CRLF dinormalkan. `joinLines` menyambung baris dalam satu paragraf dan menyatukan kata yang terpotong tanda hubung. */
export function cleanText(raw: string, o: CleanOpts): string {
  let t = raw.replace(/\r\n?/g, '\n').replace(/\f/g, '');
  if (o.cleanSpaces || o.joinLines) t = t.split('\n').map((l) => (o.cleanSpaces ? l.replace(/[ \t]+/g, ' ') : l).trim()).join('\n');
  if (o.joinLines) {
    t = t.split(/\n{2,}/).map((p) => p.split('\n').filter(Boolean).reduce((acc, line) => {
      if (!acc) return line;
      return /\p{L}-$/u.test(acc) && /^\p{Ll}/u.test(line) ? acc.slice(0, -1) + line : `${acc} ${line}`;
    }, '')).filter(Boolean).join('\n\n');
  }
  if (o.cleanSpaces || o.joinLines) t = t.replace(/\n{3,}/g, '\n\n');
  return t.replace(/\s+$/, '').replace(/^\n+/, '');
}

export interface TextStats { chars: number; words: number; lines: number }
export function textStats(t: string): TextStats {
  const s = t.trim();
  return { chars: [...s.replace(/\s/g, '')].length, words: s ? s.split(/\s+/).length : 0, lines: s ? s.split('\n').filter((l) => l.trim()).length : 0 };
}
