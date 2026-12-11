// Mesin Regex Tester. Eksekusi sebenarnya berjalan di Web Worker dengan timeout supaya
// pola yang memicu backtracking berlebihan tidak membekukan halaman.
// EXEC_SRC adalah satu-satunya sumber logika: dipakai di worker (Blob) dan di uji (new Function).

export interface RegexRequest { pattern: string; flags: string; text: string; replacement?: string; maxMatches?: number }
export interface MatchGroup { name?: string; index: number; value: string | undefined; start?: number; end?: number }
export interface MatchInfo { index: number; end: number; text: string; groups: MatchGroup[] }
export type RegexResult =
  | { ok: true; matches: MatchInfo[]; truncated: boolean; replaced?: string; ms: number }
  | { ok: false; error: string };

export const EXEC_SRC = `
function execRegex(req) {
  var t0 = Date.now();
  var flags = req.flags || '';
  var re;
  try { re = new RegExp(req.pattern, flags.indexOf('g') < 0 ? flags + 'g' : flags); }
  catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  var hasIndices = false;
  try { new RegExp('', 'd'); hasIndices = true; } catch (e) {}
  if (hasIndices && flags.indexOf('d') < 0) { try { re = new RegExp(req.pattern, re.flags + 'd'); } catch (e) {} }
  var max = req.maxMatches || 5000, matches = [], truncated = false, m;
  var names = [];
  while ((m = re.exec(req.text)) !== null) {
    if (matches.length >= max) { truncated = true; break; }
    var groups = [];
    var named = m.groups ? Object.keys(m.groups) : [];
    for (var i = 1; i < m.length; i++) {
      var g = { index: i, value: m[i] };
      if (m.indices && m.indices[i]) { g.start = m.indices[i][0]; g.end = m.indices[i][1]; }
      groups.push(g);
    }
    // nama grup: cocokkan lewat indices bila ada, jika tidak lewat nilai (kurang pasti bila nilai sama)
    for (var k = 0; k < named.length; k++) {
      var nm = named[k];
      if (m.indices && m.indices.groups && m.indices.groups[nm]) {
        var pair = m.indices.groups[nm];
        for (var j = 0; j < groups.length; j++) if (groups[j].start === pair[0] && groups[j].end === pair[1] && !groups[j].name) { groups[j].name = nm; break; }
      } else {
        for (var j2 = 0; j2 < groups.length; j2++) if (groups[j2].value === m.groups[nm] && !groups[j2].name) { groups[j2].name = nm; break; }
      }
    }
    matches.push({ index: m.index, end: m.index + m[0].length, text: m[0], groups: groups });
    if (m[0].length === 0) re.lastIndex++; // cocokan kosong: maju satu karakter agar tidak loop selamanya
    if (flags.indexOf('g') < 0) break;
  }
  var out = { ok: true, matches: matches, truncated: truncated, ms: Date.now() - t0 };
  if (typeof req.replacement === 'string') {
    try { out.replaced = req.text.replace(new RegExp(req.pattern, flags), req.replacement); }
    catch (e) { return { ok: false, error: String(e && e.message || e) }; }
  }
  return out;
}`;

// Untuk uji dan cadangan tanpa worker (tanpa timeout).
export const execRegexSync: (req: RegexRequest) => RegexResult = new Function(`${EXEC_SRC}; return execRegex;`)();

const WORKER_SRC = `${EXEC_SRC}\nself.onmessage = function (e) { self.postMessage(execRegex(e.data)); };`;

export type RegexLang = 'id' | 'en';

/** Jalankan di Web Worker. Bila melewati timeout, worker dihentikan paksa. */
export function runRegex(req: RegexRequest, timeoutMs = 1500, lang: RegexLang = 'id'): Promise<RegexResult> {
  if (typeof Worker === 'undefined') return Promise.resolve(execRegexSync(req));
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    const w = new Worker(url);
    const done = (r: RegexResult) => { clearTimeout(timer); w.terminate(); URL.revokeObjectURL(url); resolve(r); };
    const timeoutErr = lang === 'en'
      ? `Timed out (> ${timeoutMs} ms). The pattern may suffer from catastrophic backtracking, such as nested quantifiers like (a+)+. Simplify the pattern or tighten ambiguous parts.`
      : `Waktu habis (> ${timeoutMs} ms). Pola kemungkinan mengalami catastrophic backtracking, misalnya kuantifier bersarang seperti (a+)+. Sederhanakan pola atau perketat bagian yang ambigu.`;
    const workerErr = lang === 'en' ? 'Failed to run regex worker.' : 'Worker gagal dijalankan.';
    const timer = setTimeout(() => done({ ok: false, error: timeoutErr }), timeoutMs);
    w.onmessage = (e) => done(e.data as RegexResult);
    w.onerror = (e) => done({ ok: false, error: e.message || workerErr });
    w.postMessage(req);
  });
}

// ---------- Penjelasan pola per token ----------
export interface Explained { token: string; desc: string; depth: number }

const ESC_ID: Record<string, string> = {
  d: 'digit 0–9', D: 'bukan digit', w: 'huruf, angka, atau underscore', W: 'bukan huruf/angka/underscore', s: 'spasi, tab, atau baris baru', S: 'bukan whitespace',
  b: 'batas kata', B: 'bukan batas kata', n: 'baris baru (LF)', r: 'carriage return (CR)', t: 'tab', f: 'form feed', v: 'vertical tab', '0': 'karakter NUL',
};

const ESC_EN: Record<string, string> = {
  d: 'digit 0–9', D: 'non-digit', w: 'letter, digit, or underscore', W: 'non-word character', s: 'space, tab, or newline', S: 'non-whitespace',
  b: 'word boundary', B: 'non-word boundary', n: 'newline (LF)', r: 'carriage return (CR)', t: 'tab', f: 'form feed', v: 'vertical tab', '0': 'NUL character',
};

function explainClass(body: string, lang: RegexLang): string {
  const escMap = lang === 'en' ? ESC_EN : ESC_ID;
  const neg = body.startsWith('^');
  const parts: string[] = [];
  const b = neg ? body.slice(1) : body;
  for (let i = 0; i < b.length; i++) {
    let c = b[i];
    if (c === '\\' && i + 1 < b.length) { const e = b[++i]; parts.push(escMap[e] && 'dDwWsS'.includes(e) ? escMap[e] : `"${e}"`); continue; }
    if (b[i + 1] === '-' && i + 2 < b.length) { parts.push(`${c}–${b[i + 2]}`); i += 2; continue; }
    parts.push(`"${c}"`);
  }
  if (lang === 'en') return `${neg ? 'any single character EXCEPT' : 'any single character from'}: ${parts.join(', ')}`;
  return `${neg ? 'satu karakter APA SAJA KECUALI' : 'satu karakter dari'}: ${parts.join(', ')}`;
}

function quantDesc(q: string, lang: RegexLang): string {
  const en = lang === 'en';
  const lazy = q.endsWith('?') && q.length > 1
    ? (en ? ' (lazy: as few as possible)' : ' (lazy: sesedikit mungkin)')
    : q.endsWith('+') && q.length > 1 ? ' (possessive)' : '';
  const base = q.replace(/[?+]$/, (m) => (q.length > 1 ? '' : m));
  if (base === '*') return (en ? 'zero or more times' : 'nol kali atau lebih') + lazy;
  if (base === '+') return (en ? 'one or more times' : 'satu kali atau lebih') + lazy;
  if (base === '?') return en ? 'optional (zero or one time)' : 'opsional (nol atau satu kali)';
  const m = /^\{(\d+)(,(\d*))?\}/.exec(base);
  if (m) {
    if (m[2] === undefined) return (en ? `exactly ${m[1]} time${m[1] === '1' ? '' : 's'}` : `tepat ${m[1]} kali`) + lazy;
    if (m[3] === '') return (en ? `at least ${m[1]} time${m[1] === '1' ? '' : 's'}` : `minimal ${m[1]} kali`) + lazy;
    return (en ? `${m[1]} to ${m[3]} times` : `${m[1]} sampai ${m[3]} kali`) + lazy;
  }
  return q;
}

export function explainRegex(p: string, lang: RegexLang = 'id'): Explained[] {
  const en = lang === 'en';
  const escMap = en ? ESC_EN : ESC_ID;
  const out: Explained[] = [];
  let depth = 0;
  const push = (token: string, desc: string, d = depth) => out.push({ token, desc, depth: d });
  const stack: string[] = [];
  for (let i = 0; i < p.length;) {
    const c = p[i];
    if (c === '\\') {
      const n = p[i + 1];
      if (n === undefined) { push('\\', en ? 'trailing backslash (invalid)' : 'backslash di akhir pola (tidak valid)'); i++; continue; }
      if (n === 'u' && /^[0-9a-fA-F]{4}/.test(p.slice(i + 2))) { push(p.slice(i, i + 6), `${en ? 'Unicode character' : 'karakter Unicode'} U+${p.slice(i + 2, i + 6).toUpperCase()}`); i += 6; continue; }
      if (n === 'u' && p[i + 2] === '{') { const e = p.indexOf('}', i); if (e > 0) { push(p.slice(i, e + 1), `${en ? 'Unicode character' : 'karakter Unicode'} U+${p.slice(i + 3, e).toUpperCase()} (${en ? 'u flag' : 'flag u'})`); i = e + 1; continue; } }
      if (n === 'x' && /^[0-9a-fA-F]{2}/.test(p.slice(i + 2))) { push(p.slice(i, i + 4), `${en ? 'hex character' : 'karakter hex'} 0x${p.slice(i + 2, i + 4).toUpperCase()}`); i += 4; continue; }
      if ((n === 'p' || n === 'P') && p[i + 2] === '{') { const e = p.indexOf('}', i); if (e > 0) { push(p.slice(i, e + 1), en ? `Unicode property ${n === 'P' ? '(negated) ' : ''}${p.slice(i + 3, e)} (requires u flag)` : `properti Unicode ${n === 'P' ? '(negasi) ' : ''}${p.slice(i + 3, e)} (butuh flag u)`); i = e + 1; continue; } }
      if (n === 'k' && p[i + 2] === '<') { const e = p.indexOf('>', i); if (e > 0) { push(p.slice(i, e + 1), en ? `backreference to named group "${p.slice(i + 3, e)}"` : `backreference ke grup bernama "${p.slice(i + 3, e)}"`); i = e + 1; continue; } }
      if (/[1-9]/.test(n)) { let j = i + 1; while (/\d/.test(p[j] ?? '')) j++; push(p.slice(i, j), en ? `backreference to group ${p.slice(i + 1, j)}` : `backreference ke grup ${p.slice(i + 1, j)}`); i = j; continue; }
      if (n === 'c' && /[a-zA-Z]/.test(p[i + 2] ?? '')) { push(p.slice(i, i + 3), `${en ? 'control character' : 'karakter kontrol'} Ctrl+${p[i + 2].toUpperCase()}`); i += 3; continue; }
      push(`\\${n}`, escMap[n] ?? (en ? `literal character "${n}"` : `karakter "${n}" secara harfiah`));
      i += 2; continue;
    }
    if (c === '[') {
      let j = i + 1;
      if (p[j] === '^') j++;
      if (p[j] === ']') j++;
      while (j < p.length && p[j] !== ']') j += p[j] === '\\' ? 2 : 1;
      if (j >= p.length) { push(p.slice(i), en ? 'unterminated character class (invalid)' : 'kelas karakter tidak ditutup (tidak valid)'); break; }
      push(p.slice(i, j + 1), explainClass(p.slice(i + 1, j), lang));
      i = j + 1; continue;
    }
    if (c === '(') {
      let tok = '(', desc = en ? 'capturing group (next number)' : 'grup penangkap (nomor berikutnya)';
      const rest = p.slice(i);
      let m: RegExpExecArray | null;
      if ((m = /^\(\?<([A-Za-z_$][\w$]*)>/.exec(rest))) { tok = m[0]; desc = en ? `named capturing group "${m[1]}"` : `grup penangkap bernama "${m[1]}"`; }
      else if (rest.startsWith('(?:')) { tok = '(?:'; desc = en ? 'non-capturing group' : 'grup tidak menangkap'; }
      else if (rest.startsWith('(?=')) { tok = '(?='; desc = en ? 'positive lookahead: must be followed by…' : 'lookahead positif: harus diikuti oleh…'; }
      else if (rest.startsWith('(?!')) { tok = '(?!'; desc = en ? 'negative lookahead: must not be followed by…' : 'lookahead negatif: tidak boleh diikuti oleh…'; }
      else if (rest.startsWith('(?<=')) { tok = '(?<='; desc = en ? 'positive lookbehind: must be preceded by…' : 'lookbehind positif: harus didahului oleh…'; }
      else if (rest.startsWith('(?<!')) { tok = '(?<!'; desc = en ? 'negative lookbehind: must not be preceded by…' : 'lookbehind negatif: tidak boleh didahului oleh…'; }
      push(tok, desc);
      stack.push(tok); depth++; i += tok.length; continue;
    }
    if (c === ')') { depth = Math.max(0, depth - 1); push(')', stack.pop() ? (en ? 'end of group' : 'akhir grup') : (en ? 'unmatched closing parenthesis (invalid)' : 'kurung tutup tanpa pasangan (tidak valid)')); i++; continue; }
    if (c === '|') { push('|', en ? 'OR (match either side)' : 'ATAU (pilih salah satu sisi)'); i++; continue; }
    if (c === '^') { push('^', en ? 'start of string (or start of line with m flag)' : 'awal teks (atau awal baris dengan flag m)'); i++; continue; }
    if (c === '$') { push('$', en ? 'end of string (or end of line with m flag)' : 'akhir teks (atau akhir baris dengan flag m)'); i++; continue; }
    if (c === '.') { push('.', en ? 'any character except newline (any char with s flag)' : 'karakter apa saja kecuali baris baru (semua dengan flag s)'); i++; continue; }
    if (c === '*' || c === '+' || c === '?' || c === '{') {
      const m = c === '{' ? /^\{\d+(,\d*)?\}[?+]?/.exec(p.slice(i)) : /^[*+?][?+]?/.exec(p.slice(i));
      if (m) { push(m[0], quantDesc(m[0], lang)); i += m[0].length; continue; }
    }
    push(c, en ? `literal character "${c}"` : `karakter "${c}" secara harfiah`); i++;
  }
  // gabungkan karakter literal berurutan agar daftar tidak terlalu panjang
  const litCharStart = en ? 'literal character "' : 'karakter "';
  const litCharEnd = en ? '"' : '" secara harfiah';
  const litTextStart = en ? 'literal text "' : 'teks "';
  const fmtLitText = (t: string) => (en ? `literal text "${t}"` : `teks "${t}" secara harfiah`);
  const merged: Explained[] = [];
  for (const e of out) {
    const prev = merged[merged.length - 1];
    if (prev && e.desc.startsWith(litCharStart) && e.desc.endsWith(litCharEnd) && e.token.length === 1 && prev.depth === e.depth &&
      prev.desc.endsWith(litCharEnd) && prev.desc.startsWith(litTextStart)) { prev.token += e.token; prev.desc = fmtLitText(prev.token); continue; }
    if (prev && e.desc.startsWith(litCharStart) && e.desc.endsWith(litCharEnd) && e.token.length === 1 && prev.depth === e.depth &&
      prev.desc.startsWith(litCharStart) && prev.desc.endsWith(litCharEnd) && prev.token.length === 1) { prev.token += e.token; prev.desc = fmtLitText(prev.token); continue; }
    merged.push({ ...e });
  }
  return merged;
}

// ---------- Perbedaan JavaScript vs java.util.regex ----------
export const JAVA_DIFFS: { topic: string; js: string; java: string }[] = [
  { topic: 'Possessive quantifier & atomic group', js: 'Tidak ada: `a++`, `(?>…)` error', java: 'Didukung: `a*+`, `a++`, `(?>…)`' },
  { topic: 'Lookbehind', js: 'Didukung (ES2018), panjang bebas', java: 'Didukung tetapi panjangnya harus terbatas (tanpa `*` atau `+`)' },
  { topic: 'Grup bernama', js: '`(?<nama>…)`, rujuk `\\k<nama>`, `$<nama>`', java: '`(?<nama>…)` (nama hanya huruf/angka), rujuk `\\k<nama>`, `${nama}`' },
  { topic: 'Properti Unicode', js: '`\\p{L}` hanya dengan flag `u`', java: '`\\p{L}` selalu; juga `\\p{IsAlphabetic}`, `\\p{javaLowerCase}`, `\\p{Lower}` (POSIX)' },
  { topic: 'Flag inline', js: 'Tidak ada (flag ES2025 `(?i:…)` baru di runtime terbaru)', java: '`(?i)`, `(?s)`, `(?m)`, `(?x)` di mana saja dalam pola' },
  { topic: 'Flag s (dotAll) / DOTALL', js: 'Flag `s`', java: '`Pattern.DOTALL` atau `(?s)`' },
  { topic: 'Mode komentar / extended', js: 'Tidak ada', java: '`Pattern.COMMENTS` atau `(?x)` mengabaikan spasi dan `#komentar`' },
  { topic: 'Escape di string', js: 'Literal `/\\d+/` atau `new RegExp("\\\\d+")`', java: 'Di string Java wajib digandakan: `"\\\\d+"`' },
  { topic: 'Kelas karakter lanjutan', js: 'Flag `v` (set notation) di runtime baru', java: 'Union `[a-z[A-Z]]`, irisan `[a-z&&[^aeiou]]`' },
  { topic: 'Anchor akhir', js: '`$` cocok di akhir teks (atau sebelum baris baru dengan `m`)', java: '`$` juga cocok sebelum terminator baris di akhir; `\\z` akhir mutlak, `\\Z`, `\\A` awal mutlak' },
  { topic: 'Matching seluruh string', js: 'Pakai `^…$` sendiri', java: '`matches()` otomatis mencocokkan seluruh string; `find()` mencari sebagian' },
  { topic: 'Backreference > 9', js: '`\\10` jadi grup 10 hanya bila ada ≥ 10 grup', java: '`\\10` = grup 1 diikuti angka 0 bila grup 10 tidak ada' },
  { topic: 'Quantifier `{,n}`', js: 'Dianggap teks literal (tanpa flag u)', java: 'Error sintaks' },
  { topic: 'Case-insensitive Unicode', js: 'Flag `i` + `u` untuk Unicode penuh', java: '`CASE_INSENSITIVE` hanya ASCII; tambah `UNICODE_CASE` untuk Unicode' },
];

// ---------- Pustaka pola umum ----------
export interface CommonPattern { name: string; pattern: string; flags: string; sample: string }

export const COMMON_PATTERNS: CommonPattern[] = [
  { name: 'Email', pattern: '[\\w.+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+', flags: 'g', sample: 'Hubungi budi@contoh.co.id atau ani.w+tag@mail.example.com hari ini.' },
  { name: 'URL (http/https)', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', flags: 'gi', sample: 'Buka https://example.com/tools?x=1 dan http://localhost:3000/api.' },
  { name: 'IPv4', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b', flags: 'g', sample: 'server 192.168.1.10, gateway 10.0.0.1, salah 300.1.1.1' },
  { name: 'Tanggal ISO (YYYY-MM-DD)', pattern: '\\b(?<tahun>\\d{4})-(?<bulan>0[1-9]|1[0-2])-(?<hari>0[1-9]|[12]\\d|3[01])\\b', flags: 'g', sample: 'Rilis 2026-11-20, tenggat 2027-01-05.' },
  { name: 'Nomor telepon Indonesia', pattern: '(?:\\+62|62|0)8[1-9]\\d{6,10}', flags: 'g', sample: 'WA 081234567890 atau +6281298765432.' },
  { name: 'UUID', pattern: '\\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b', flags: 'gi', sample: 'id=550e8400-e29b-41d4-a716-446655440000' },
  { name: 'Warna HEX', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', flags: 'g', sample: 'warna #fff, #1a2b3c, dan #zzz' },
  { name: 'Angka (desimal)', pattern: '-?\\d+(?:\\.\\d+)?', flags: 'g', sample: 'suhu -3.5, harga 12000, versi 1.2' },
  { name: 'Spasi berlebih', pattern: '\\s{2,}', flags: 'g', sample: 'teks   dengan    spasi  ganda' },
  { name: 'Tag HTML', pattern: '<\\/?([a-zA-Z][\\w-]*)\\b[^>]*>', flags: 'g', sample: '<div class="a"><p>Halo</p></div>' },
];

const COMMON_PATTERNS_EN: CommonPattern[] = [
  { name: 'Email', pattern: '[\\w.+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+', flags: 'g', sample: 'Contact john@example.com or jane.d+tag@mail.example.com today.' },
  { name: 'URL (http/https)', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', flags: 'gi', sample: 'Open https://example.com/tools?x=1 and http://localhost:3000/api.' },
  { name: 'IPv4', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b', flags: 'g', sample: 'server 192.168.1.10, gateway 10.0.0.1, invalid 300.1.1.1' },
  { name: 'Tanggal ISO (YYYY-MM-DD)', pattern: '\\b(?<year>\\d{4})-(?<month>0[1-9]|1[0-2])-(?<day>0[1-9]|[12]\\d|3[01])\\b', flags: 'g', sample: 'Release 2026-11-20, deadline 2027-01-05.' },
  { name: 'Nomor telepon Indonesia', pattern: '(?:\\+62|62|0)8[1-9]\\d{6,10}', flags: 'g', sample: 'WhatsApp 081234567890 or +6281298765432.' },
  { name: 'UUID', pattern: '\\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b', flags: 'gi', sample: 'id=550e8400-e29b-41d4-a716-446655440000' },
  { name: 'Warna HEX', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', flags: 'g', sample: 'colors #fff, #1a2b3c, and #zzz' },
  { name: 'Angka (desimal)', pattern: '-?\\d+(?:\\.\\d+)?', flags: 'g', sample: 'temp -3.5, price 12000, version 1.2' },
  { name: 'Spasi berlebih', pattern: '\\s{2,}', flags: 'g', sample: 'text   with    extra  spaces' },
  { name: 'Tag HTML', pattern: '<\\/?([a-zA-Z][\\w-]*)\\b[^>]*>', flags: 'g', sample: '<div class="a"><p>Hello</p></div>' },
];

export const getCommonPatterns = (lang: RegexLang): CommonPattern[] => (lang === 'en' ? COMMON_PATTERNS_EN : COMMON_PATTERNS);
