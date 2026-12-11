import type { Lang } from '@/lib/context';

export interface RegexDict {
  patternLabel: string;
  patternAria: string;
  patternPlaceholder: string;
  commonLabel: string;
  selectPrompt: string;
  flagsGroup: string;
  flags: { f: string; label: string }[];
  statusOk: (matches: number, truncated: boolean, ms: number, busy: boolean) => string;
  testText: string;
  testPlaceholder: string;
  highlight: string;
  emptyTest: string;
  matchTitle: (n: number) => string;
  highlightAria: string;
  colIndex: string;
  colPosition: string;
  colMatch: string;
  colGroups: string;
  emptyMatch: string;
  notParticipated: string;
  showingFirst: (count: number, total: number) => string;
  replaceMode: string;
  replacementLabel: (hasNamed: boolean) => string;
  replacementAria: string;
  replacementPlaceholder: string;
  replaceResult: string;
  copy: string;
  copied: string;
  explanationTitle: string;
  explanationEmpty: string;
  colToken: string;
  colMeaning: string;
  javaDiffTitle: string;
  javaDiffWarn: string;
  colTopic: string;
  defaultPattern: string;
  defaultText: string;
  defaultRepl: string;
  commonPatterns: Record<string, string>;
  javaDiffs: { topic: string; js: string; java: string }[];
}

export const regexDict: Record<Lang, RegexDict> = {
  id: {
    patternLabel: 'Pola regex (JavaScript)',
    patternAria: 'Pola regex',
    patternPlaceholder: 'Masukkan pola regex, mis. (?<tahun>\\d{4})-\\d{2}-\\d{2}',
    commonLabel: 'Pola umum',
    selectPrompt: 'Pilih…',
    flagsGroup: 'Flag',
    flags: [
      { f: 'g', label: 'g global' },
      { f: 'i', label: 'i abaikan huruf besar/kecil' },
      { f: 'm', label: 'm multiline' },
      { f: 's', label: 's dotAll' },
      { f: 'u', label: 'u unicode' },
      { f: 'y', label: 'y sticky' },
    ],
    statusOk: (m, trunc, ms, busy) => `${m} kecocokan${trunc ? ' (dibatasi 5.000)' : ''} · ${ms} ms${busy ? ' · menghitung…' : ''}`,
    testText: 'Teks uji',
    testPlaceholder: 'Masukkan teks yang ingin diuji terhadap pola regex…',
    highlight: 'Sorotan',
    emptyTest: 'Teks uji kosong.',
    matchTitle: (n) => `Cocok #${n}`,
    highlightAria: 'Teks dengan sorotan kecocokan',
    colIndex: '#',
    colPosition: 'Posisi',
    colMatch: 'Cocok',
    colGroups: 'Grup tangkap',
    emptyMatch: '(kosong)',
    notParticipated: 'tidak ikut',
    showingFirst: (count, total) => `Menampilkan ${count} pertama dari ${total}.`,
    replaceMode: 'Mode replace',
    replacementLabel: (hasNamed) => `Pengganti ($1, $&${hasNamed ? ', $<nama>' : ''})`,
    replacementAria: 'Teks pengganti',
    replacementPlaceholder: 'Teks pengganti, mis. $<hari>/$<bulan>/$<tahun>',
    replaceResult: 'Hasil replace',
    copy: 'Salin',
    copied: 'Disalin',
    explanationTitle: 'Penjelasan pola',
    explanationEmpty: 'Isi pola untuk melihat penjelasan per token.',
    colToken: 'Token',
    colMeaning: 'Arti',
    javaDiffTitle: 'Beda JavaScript vs java.util.regex',
    javaDiffWarn: 'Yang dieksekusi di sini adalah regex JavaScript. Pola yang cocok di sini belum tentu sama persis di Java.',
    colTopic: 'Topik',
    defaultPattern: '(?<tahun>\\d{4})-(?<bulan>\\d{2})-(?<hari>\\d{2})',
    defaultText: 'Rilis 2026-11-20 oleh budi@contoh.co.id\nTenggat 2027-01-05, kontak ani.w@mail.example.com',
    defaultRepl: '$<hari>/$<bulan>/$<tahun>',
    commonPatterns: {
      'Email': 'Email',
      'URL (http/https)': 'URL (http/https)',
      'IPv4': 'IPv4',
      'Tanggal ISO (YYYY-MM-DD)': 'Tanggal ISO (YYYY-MM-DD)',
      'Nomor telepon Indonesia': 'Nomor telepon Indonesia',
      'UUID': 'UUID',
      'Warna HEX': 'Warna HEX',
      'Angka (desimal)': 'Angka (desimal)',
      'Spasi berlebih': 'Spasi berlebih',
      'Tag HTML': 'Tag HTML',
    },
    javaDiffs: [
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
    ],
  },
  en: {
    patternLabel: 'Regex pattern (JavaScript)',
    patternAria: 'Regex pattern',
    patternPlaceholder: 'Enter regex pattern, e.g. (?<year>\\d{4})-\\d{2}-\\d{2}',
    commonLabel: 'Common patterns',
    selectPrompt: 'Select…',
    flagsGroup: 'Flags',
    flags: [
      { f: 'g', label: 'g global' },
      { f: 'i', label: 'i case-insensitive' },
      { f: 'm', label: 'm multiline' },
      { f: 's', label: 's dotAll' },
      { f: 'u', label: 'u unicode' },
      { f: 'y', label: 'y sticky' },
    ],
    statusOk: (m, trunc, ms, busy) => `${m} match${m === 1 ? '' : 'es'}${trunc ? ' (capped at 5,000)' : ''} · ${ms} ms${busy ? ' · calculating…' : ''}`,
    testText: 'Test string',
    testPlaceholder: 'Enter text to test against the regex pattern…',
    highlight: 'Highlight',
    emptyTest: 'Test string is empty.',
    matchTitle: (n) => `Match #${n}`,
    highlightAria: 'Text with match highlights',
    colIndex: '#',
    colPosition: 'Position',
    colMatch: 'Match',
    colGroups: 'Capture groups',
    emptyMatch: '(empty)',
    notParticipated: 'not participated',
    showingFirst: (count, total) => `Showing first ${count} of ${total}.`,
    replaceMode: 'Replace mode',
    replacementLabel: (hasNamed) => `Replacement ($1, $&${hasNamed ? ', $<name>' : ''})`,
    replacementAria: 'Replacement string',
    replacementPlaceholder: 'Replacement string, e.g. $<day>/$<month>/$<year>',
    replaceResult: 'Replacement result',
    copy: 'Copy',
    copied: 'Copied',
    explanationTitle: 'Pattern explanation',
    explanationEmpty: 'Enter a pattern to see token explanation.',
    colToken: 'Token',
    colMeaning: 'Meaning',
    javaDiffTitle: 'JavaScript vs java.util.regex differences',
    javaDiffWarn: 'This tester executes JavaScript regex. Patterns matching here may not behave identically in Java.',
    colTopic: 'Topic',
    defaultPattern: '(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})',
    defaultText: 'Release 2026-11-20 by john@example.com\nDeadline 2027-01-05, contact jane.d@mail.example.com',
    defaultRepl: '$<day>/$<month>/$<year>',
    commonPatterns: {
      'Email': 'Email address',
      'URL (http/https)': 'URL (http/https)',
      'IPv4': 'IPv4 address',
      'Tanggal ISO (YYYY-MM-DD)': 'ISO Date (YYYY-MM-DD)',
      'Nomor telepon Indonesia': 'Indonesian phone number',
      'UUID': 'UUID',
      'Warna HEX': 'HEX Color',
      'Angka (desimal)': 'Number (decimal)',
      'Spasi berlebih': 'Excess whitespace',
      'Tag HTML': 'HTML Tag',
    },
    javaDiffs: [
      { topic: 'Possessive quantifier & atomic group', js: 'None: `a++`, `(?>…)` throw error', java: 'Supported: `a*+`, `a++`, `(?>…)`' },
      { topic: 'Lookbehind', js: 'Supported (ES2018), variable length', java: 'Supported but must have bound length (no `*` or `+`)' },
      { topic: 'Named group', js: '`(?<name>…)`, ref `\\k<name>`, `$<name>`', java: '`(?<name>…)` (alphanumeric only), ref `\\k<name>`, `${name}`' },
      { topic: 'Unicode properties', js: '`\\p{L}` only with `u` flag', java: '`\\p{L}` always; also `\\p{IsAlphabetic}`, `\\p{javaLowerCase}`, `\\p{Lower}`' },
      { topic: 'Inline flags', js: 'None (ES2025 `(?i:…)` only in very recent engines)', java: '`(?i)`, `(?s)`, `(?m)`, `(?x)` anywhere in pattern' },
      { topic: 'DotAll flag (s) / DOTALL', js: '`s` flag', java: '`Pattern.DOTALL` or `(?s)`' },
      { topic: 'Comments mode / extended', js: 'None', java: '`Pattern.COMMENTS` or `(?x)` ignores whitespace and `#comment`' },
      { topic: 'String escape', js: 'Literal `/\\d+/` or `new RegExp("\\\\d+")`', java: 'In Java string literals must be double escaped: `"\\\\d+"`' },
      { topic: 'Advanced character classes', js: '`v` flag (set notation) in modern runtimes', java: 'Union `[a-z[A-Z]]`, intersection `[a-z&&[^aeiou]]`' },
      { topic: 'End anchor', js: '`$` matches end of string (or before newline with `m`)', java: '`$` also matches before final line terminator; `\\z` absolute end, `\\A` absolute start' },
      { topic: 'Full string matching', js: 'Manually use `^…$`', java: '`matches()` matches entire string; `find()` matches substring' },
      { topic: 'Backreference > 9', js: '`\\10` is group 10 only if ≥ 10 groups exist', java: '`\\10` = group 1 followed by literal 0 if group 10 does not exist' },
      { topic: 'Quantifier `{,n}`', js: 'Treated as literal characters (without u flag)', java: 'Syntax error' },
      { topic: 'Case-insensitive Unicode', js: '`i` + `u` flags for full Unicode', java: '`CASE_INSENSITIVE` is ASCII only; add `UNICODE_CASE` for full Unicode' },
    ],
  },
};
