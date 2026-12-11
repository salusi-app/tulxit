import { useApp, type Lang } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';

export type FormatterDict = {
  // Tabs
  tabJson: string;
  tabXml: string;
  tabYaml: string;
  tabConvert: string;
  tabCode: string;
  tabClean: string;
  tabTransform: string;
  tabStats: string;

  // Shared UI
  inputLabel: string;
  resultLabel: string;
  copyBtn: string;
  copiedBtn: string;
  exampleBtn: string;
  clearBtn: string;
  resultPlaceholder: string;
  indentLabel: string;
  indent2Spaces: string;
  indent4Spaces: string;
  indentTab: string;
  inputEmptyMsg: (format: string) => string;
  copiedMsg: string;
  copyFailedMsg: string;

  // JSON
  beautifyBtn: string;
  minifyBtn: string;
  validateBtn: string;
  escapeBtn: string;
  unescapeBtn: string;
  sortKeysLabel: string;
  jsonPlaceholder: string;
  viewText: string;
  viewTree: string;
  treeWaitingMsg: string;
  jsonValidMsg: string;
  minifiedMsg: (chars: number) => string;
  formattedSuccessMsg: string;
  escapedMsg: string;
  unescapedMsg: string;
  jsonPathSummary: string;
  jsonPathPlaceholder: string;
  jsonPathResultsCount: (count: number) => string;
  jsonPathNotValidJson: (err: string) => string;
  jsonPathSupportedNote: string;

  // XML
  xmlPlaceholder: string;
  xmlValidMsg: string;
  xpathSummary: string;
  xpathPlaceholder: string;
  xpathRunBtn: string;
  xpathNoResults: string;
  xpathResultsMsg: (count: number, kind: string) => string;
  xpathNote: string;

  // YAML
  formatBtn: string;
  yamlPlaceholder: string;
  yamlInvalidPrefix: string;
  yamlWarningPrefix: string;
  yamlValidMsg: (warn: string) => string;
  yamlFormattedMsg: (warn: string) => string;
  yamlNote: string;

  // Convert
  fromLabel: string;
  toLabel: string;
  swapDirAria: string;
  inferTypesLabel: string;
  csvDelimLabel: string;
  delimAuto: string;
  delimComma: string;
  delimSemicolon: string;
  delimTab: string;
  delimPipe: string;
  convertNote: string;

  // Code
  dialectLabel: string;
  processingBtn: string;
  codePlaceholder: (lang: string) => string;
  codeMinifiedMsg: (before: number, after: number) => string;
  codeNote: string;

  // Clean
  cleanInvisible: string;
  cleanDoubleSpaces: string;
  cleanTrimLines: string;
  cleanBlankLines: string;
  cleanDupLines: string;
  cleanDiacritics: string;
  cleanNonAscii: string;
  cleanSpecial: string;
  cleanKeepLabel: string;
  cleanKeepAria: string;
  cleanPlaceholder: string;
  cleanNote: string;

  // Transform
  operationLabel: string;
  transformTextLabel: string;
  transformTextAria: string;
  transformSepLabel: string;
  transformSepAria: string;
  applyBtn: string;
  resultToInputBtn: string;
  transformPlaceholder: string;
  transformNote: string;
  groupLineOrder: string;
  groupCase: string;
  groupNaming: string;
  groupPrefixSuffix: string;

  // Stats
  statsTextLabel: string;
  statsPlaceholder: string;
  statChars: string;
  statCharsNoSpace: string;
  statWords: string;
  statSentences: string;
  statParagraphs: string;
  statLines: string;
  statNonEmptyLines: string;
  statBytes: string;
  statReadingTime: string;
  readingMinUnit: (m: number) => string;
  thTopWords: string;
  thCount: string;
};

export const dict: Record<Lang, FormatterDict> = {
  id: {
    tabJson: 'JSON',
    tabXml: 'XML',
    tabYaml: 'YAML',
    tabConvert: 'Konversi',
    tabCode: 'SQL & Kode',
    tabClean: 'Bersihkan teks',
    tabTransform: 'Transform teks',
    tabStats: 'Hitung teks',

    inputLabel: 'Input',
    resultLabel: 'Hasil',
    copyBtn: 'Salin',
    copiedBtn: 'Disalin',
    exampleBtn: 'Contoh',
    clearBtn: 'Bersihkan',
    resultPlaceholder: 'Hasil muncul di sini',
    indentLabel: 'Indent',
    indent2Spaces: '2 spasi',
    indent4Spaces: '4 spasi',
    indentTab: 'Tab',
    inputEmptyMsg: (fmt) => `Input kosong. Tempel ${fmt} atau klik Contoh.`,
    copiedMsg: 'Hasil disalin.',
    copyFailedMsg: 'Gagal menyalin. Salin manual dari kotak hasil.',

    beautifyBtn: 'Beautify',
    minifyBtn: 'Minify',
    validateBtn: 'Validasi',
    escapeBtn: 'Escape',
    unescapeBtn: 'Unescape',
    sortKeysLabel: 'Urutkan key',
    jsonPlaceholder: 'Tempel JSON di sini',
    viewText: 'Teks',
    viewTree: 'Pohon',
    treeWaitingMsg: 'Pohon muncul setelah ada JSON valid.',
    jsonValidMsg: 'JSON valid.',
    minifiedMsg: (chars) => `Di-minify: ${chars} karakter.`,
    formattedSuccessMsg: 'Berhasil diformat.',
    escapedMsg: 'String di-escape (tanpa tanda kutip luar).',
    unescapedMsg: 'Escape dibuka.',
    jsonPathSummary: 'JSONPath (cari di dalam JSON)',
    jsonPathPlaceholder: '$.store.book[?(@.price < 10)].title',
    jsonPathResultsCount: (c) => `${c} hasil`,
    jsonPathNotValidJson: (err) => `Input belum JSON valid: ${err}`,
    jsonPathSupportedNote: "Didukung: $, .nama, ['nama'], [0], [-1], [*], .., [0,2], [1:3], dan filter [?(@.harga < 10 && @.kat == 'x')]. Tanpa eval.",

    xmlPlaceholder: 'Tempel XML di sini',
    xmlValidMsg: 'XML well-formed.',
    xpathSummary: 'XPath (cari di dalam XML)',
    xpathPlaceholder: '//buku[@id="2"]/judul',
    xpathRunBtn: 'Jalankan',
    xpathNoResults: '(tidak ada hasil)',
    xpathResultsMsg: (c, kind) => `XPath: ${c} hasil (${kind}).`,
    xpathNote: 'Memakai mesin XPath 1.0 bawaan browser. Untuk XML dengan xmlns bawaan, gunakan local-name().',

    formatBtn: 'Format',
    yamlPlaceholder: 'Tempel YAML di sini',
    yamlInvalidPrefix: 'YAML tidak valid: ',
    yamlWarningPrefix: ' Peringatan: ',
    yamlValidMsg: (w) => `YAML valid.${w}`,
    yamlFormattedMsg: (w) => `Berhasil diformat (komentar dipertahankan).${w}`,
    yamlNote: 'Indentasi YAML tidak boleh memakai tab. Untuk mengubah YAML ke JSON/XML/CSV, pakai tab Konversi.',

    fromLabel: 'Dari',
    toLabel: 'Ke',
    swapDirAria: 'Tukar arah',
    inferTypesLabel: 'Tebak tipe (angka/boolean)',
    csvDelimLabel: 'Pemisah CSV',
    delimAuto: 'Otomatis',
    delimComma: 'Koma',
    delimSemicolon: 'Titik koma',
    delimTab: 'Tab',
    delimPipe: 'Pipa',
    convertNote: 'XML: atribut jadi kunci @nama, teks campuran jadi #text, elemen berulang jadi array. CSV: objek bersarang diratakan dengan titik (a.b). Properties: a.b=1 menjadi objek bersarang, a[0] menjadi array. .env: KEY__SUB=1 menjadi objek bersarang; ke .env, kunci ditulis HURUF_BESAR dengan pemisah _ (server.port jadi SERVER_PORT). TOML: tanggal dibaca sebagai teks, null ditulis sebagai komentar.',

    dialectLabel: 'Dialek',
    processingBtn: 'Memproses…',
    codePlaceholder: (l) => `Tempel ${l} di sini`,
    codeMinifiedMsg: (b, a) => `Di-minify: ${b} → ${a} karakter.`,
    codeNote: 'Beautify memakai Prettier (HTML/CSS/JS/TS) dan sql-formatter. Minify HTML bersifat konservatif: spasi antarkata tetap dijaga. Minify TypeScript belum tersedia.',

    cleanInvisible: 'Hapus karakter tak terlihat (zero-width, BOM, kontrol)',
    cleanDoubleSpaces: 'Spasi ganda → satu',
    cleanTrimLines: 'Pangkas tiap baris',
    cleanBlankLines: 'Hapus baris kosong',
    cleanDupLines: 'Hapus baris duplikat',
    cleanDiacritics: 'Hapus aksen (é → e)',
    cleanNonAscii: 'Hapus karakter non-ASCII',
    cleanSpecial: 'Hapus karakter spesial',
    cleanKeepLabel: 'Pertahankan',
    cleanKeepAria: 'Karakter yang dipertahankan',
    cleanPlaceholder: 'Tempel teks yang mau dibersihkan',
    cleanNote: 'Karakter spesial = semua selain huruf, angka, dan spasi (kecuali yang dipertahankan). Urutan proses: tak terlihat → aksen → non-ASCII → spesial → spasi → pangkas → duplikat → baris kosong.',

    operationLabel: 'Operasi',
    transformTextLabel: 'Teks',
    transformTextAria: 'Teks awalan atau akhiran',
    transformSepLabel: 'Pemisah',
    transformSepAria: 'Pemisah',
    applyBtn: 'Terapkan',
    resultToInputBtn: 'Hasil → input',
    transformPlaceholder: 'Satu item per baris',
    transformNote: 'Operasi penamaan (camelCase, snake_case, dst.) berlaku per baris. Di pemisah, \\n dan \\t dibaca sebagai baris baru dan tab.',
    groupLineOrder: 'Urutan baris',
    groupCase: 'Huruf',
    groupNaming: 'Penamaan (per baris)',
    groupPrefixSuffix: 'Awalan, akhiran, gabung',

    statsTextLabel: 'Teks',
    statsPlaceholder: 'Tempel atau ketik teks untuk dihitung',
    statChars: 'Karakter',
    statCharsNoSpace: 'Karakter tanpa spasi',
    statWords: 'Kata',
    statSentences: 'Kalimat',
    statParagraphs: 'Paragraf',
    statLines: 'Baris',
    statNonEmptyLines: 'Baris tidak kosong',
    statBytes: 'Ukuran UTF-8 (byte)',
    statReadingTime: 'Waktu baca (200 kata/menit)',
    readingMinUnit: (m) => `${m} menit`,
    thTopWords: 'Kata terbanyak (min. 3 huruf)',
    thCount: 'Jumlah',
  },
  en: {
    tabJson: 'JSON',
    tabXml: 'XML',
    tabYaml: 'YAML',
    tabConvert: 'Conversion',
    tabCode: 'SQL & Code',
    tabClean: 'Clean text',
    tabTransform: 'Transform text',
    tabStats: 'Text statistics',

    inputLabel: 'Input',
    resultLabel: 'Result',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    exampleBtn: 'Sample',
    clearBtn: 'Clear',
    resultPlaceholder: 'Result will appear here',
    indentLabel: 'Indent',
    indent2Spaces: '2 spaces',
    indent4Spaces: '4 spaces',
    indentTab: 'Tab',
    inputEmptyMsg: (fmt) => `Input is empty. Paste ${fmt} or click Sample.`,
    copiedMsg: 'Result copied.',
    copyFailedMsg: 'Failed to copy. Please copy manually from the result box.',

    beautifyBtn: 'Beautify',
    minifyBtn: 'Minify',
    validateBtn: 'Validate',
    escapeBtn: 'Escape',
    unescapeBtn: 'Unescape',
    sortKeysLabel: 'Sort keys',
    jsonPlaceholder: 'Paste JSON here',
    viewText: 'Text',
    viewTree: 'Tree',
    treeWaitingMsg: 'Tree will appear after valid JSON is provided.',
    jsonValidMsg: 'Valid JSON.',
    minifiedMsg: (chars) => `Minified: ${chars} characters.`,
    formattedSuccessMsg: 'Formatted successfully.',
    escapedMsg: 'String escaped (without outer quotes).',
    unescapedMsg: 'Unescaped.',
    jsonPathSummary: 'JSONPath (search inside JSON)',
    jsonPathPlaceholder: '$.store.book[?(@.price < 10)].title',
    jsonPathResultsCount: (c) => `${c} results`,
    jsonPathNotValidJson: (err) => `Input is not valid JSON yet: ${err}`,
    jsonPathSupportedNote: "Supported: $, .name, ['name'], [0], [-1], [*], .., [0,2], [1:3], and filter [?(@.price < 10 && @.cat == 'x')]. No eval.",

    xmlPlaceholder: 'Paste XML here',
    xmlValidMsg: 'XML well-formed.',
    xpathSummary: 'XPath (search inside XML)',
    xpathPlaceholder: '//book[@id="2"]/title',
    xpathRunBtn: 'Run',
    xpathNoResults: '(no results)',
    xpathResultsMsg: (c, kind) => `XPath: ${c} results (${kind}).`,
    xpathNote: 'Uses browser built-in XPath 1.0 engine. For XML with default xmlns, use local-name().',

    formatBtn: 'Format',
    yamlPlaceholder: 'Paste YAML here',
    yamlInvalidPrefix: 'Invalid YAML: ',
    yamlWarningPrefix: ' Warning: ',
    yamlValidMsg: (w) => `Valid YAML.${w}`,
    yamlFormattedMsg: (w) => `Formatted successfully (comments preserved).${w}`,
    yamlNote: 'YAML indentation cannot use tabs. To convert YAML to JSON/XML/CSV, use the Conversion tab.',

    fromLabel: 'From',
    toLabel: 'To',
    swapDirAria: 'Swap direction',
    inferTypesLabel: 'Infer types (number/boolean)',
    csvDelimLabel: 'CSV delimiter',
    delimAuto: 'Auto',
    delimComma: 'Comma',
    delimSemicolon: 'Semicolon',
    delimTab: 'Tab',
    delimPipe: 'Pipe',
    convertNote: 'XML: attributes become @name keys, mixed text becomes #text, repeated elements become arrays. CSV: nested objects are flattened with dots (a.b). Properties: a.b=1 becomes nested object, a[0] becomes array. .env: KEY__SUB=1 becomes a nested object; when writing .env, keys are UPPER_CASE joined with _ (server.port becomes SERVER_PORT). TOML: dates are read as text, null is written as a comment.',

    dialectLabel: 'Dialect',
    processingBtn: 'Processing…',
    codePlaceholder: (l) => `Paste ${l} here`,
    codeMinifiedMsg: (b, a) => `Minified: ${b} → ${a} characters.`,
    codeNote: 'Beautify uses Prettier (HTML/CSS/JS/TS) and sql-formatter. HTML minification is conservative: inter-word spaces are preserved. TypeScript minification is not yet available.',

    cleanInvisible: 'Remove invisible characters (zero-width, BOM, control)',
    cleanDoubleSpaces: 'Double spaces → single',
    cleanTrimLines: 'Trim each line',
    cleanBlankLines: 'Remove blank lines',
    cleanDupLines: 'Remove duplicate lines',
    cleanDiacritics: 'Remove accents (é → e)',
    cleanNonAscii: 'Remove non-ASCII characters',
    cleanSpecial: 'Remove special characters',
    cleanKeepLabel: 'Keep',
    cleanKeepAria: 'Characters to keep',
    cleanPlaceholder: 'Paste text to clean',
    cleanNote: 'Special characters = all except letters, numbers, and spaces (unless kept). Processing order: invisible → accents → non-ASCII → special → spaces → trim → duplicates → blank lines.',

    operationLabel: 'Operation',
    transformTextLabel: 'Text',
    transformTextAria: 'Prefix or suffix text',
    transformSepLabel: 'Delimiter',
    transformSepAria: 'Delimiter',
    applyBtn: 'Apply',
    resultToInputBtn: 'Result → input',
    transformPlaceholder: 'One item per line',
    transformNote: 'Case conversion operations (camelCase, snake_case, etc.) apply per line. In delimiter, \\n and \\t represent newlines and tabs.',
    groupLineOrder: 'Line order',
    groupCase: 'Letter case',
    groupNaming: 'Naming (per line)',
    groupPrefixSuffix: 'Prefix, suffix, join',

    statsTextLabel: 'Text',
    statsPlaceholder: 'Paste or type text to analyze',
    statChars: 'Characters',
    statCharsNoSpace: 'Characters without spaces',
    statWords: 'Words',
    statSentences: 'Sentences',
    statParagraphs: 'Paragraphs',
    statLines: 'Lines',
    statNonEmptyLines: 'Non-empty lines',
    statBytes: 'UTF-8 size (bytes)',
    statReadingTime: 'Reading time (200 wpm)',
    readingMinUnit: (m) => `${m} min`,
    thTopWords: 'Top words (min. 3 letters)',
    thCount: 'Count',
  },
};

export function useFormatterLang(): { lang: Lang; t: FormatterDict } {
  const { lang } = useApp();
  const hydrated = useHydrated();
  const l: Lang = hydrated ? lang : 'en';
  return { lang: l, t: dict[l] };
}

export const useFormatterI18n = useFormatterLang;
