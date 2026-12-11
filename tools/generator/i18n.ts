import type { Lang } from '@/lib/context';
import type { IdKind } from './lib/ids';

export interface GeneratorDict {
  tabs: {
    id: string;
    inspect: string;
    password: string;
    fake: string;
    lorem: string;
  };
  id: {
    type: string;
    count: string;
    countAria: string;
    uppercase: string;
    noHyphen: string;
    length: string;
    lengthAria: string;
    alphabet: string;
    alphabetAria: string;
    generate: string;
    downloadTxt: string;
    outLabel: string;
    statusSuccess: (count: number) => string;
    copied: string;
    copyFailed: string;
    kinds: Record<IdKind, string>;
    footnotes: Record<IdKind, string>;
  };
  inspect: {
    inputLabel: string;
    inputAria: string;
    colId: string;
    colType: string;
    colTimeUtc: string;
    colTimeLocal: string;
    colNote: string;
    invalid: string;
  };
  password: {
    tabs: {
      pw: string;
      pp: string;
    };
    count: string;
    countAria: string;
    generate: string;
    length: string;
    lengthAria: string;
    symbols: string;
    symbolsAria: string;
    noAmbiguous: string;
    words: string;
    wordsAria: string;
    separator: string;
    separatorAria: string;
    capitalize: string;
    number: string;
    copy: string;
    copied: string;
    strengthLabels: [string, string, string, string];
    entropyText: (bits: number, label: string) => string;
    footnotePw: string;
    footnotePp: (words: number) => string;
  };
  fake: {
    rows: string;
    rowsAria: string;
    seed: string;
    seedAria: string;
    format: string;
    table: string;
    tableAria: string;
    download: string;
    columnsGroup: string;
    outLabel: string;
    footnote: string;
  };
}

export const generatorDict: Record<Lang, GeneratorDict> = {
  id: {
    tabs: {
      id: 'UUID / ULID / NanoID / KSUID',
      inspect: 'Validasi & ekstrak waktu',
      password: 'Password',
      fake: 'Data palsu',
      lorem: 'Lorem ipsum',
    },
    id: {
      type: 'Jenis',
      count: 'Jumlah',
      countAria: 'Jumlah ID (maks 1.000)',
      uppercase: 'Huruf besar',
      noHyphen: 'Tanpa tanda hubung',
      length: 'Panjang',
      lengthAria: 'Panjang NanoID',
      alphabet: 'Alfabet',
      alphabetAria: 'Alfabet NanoID',
      generate: 'Buat',
      downloadTxt: 'Unduh .txt',
      outLabel: 'Hasil (satu per baris)',
      statusSuccess: (n) => `${n} ID dibuat di browser Anda dengan crypto.getRandomValues.`,
      copied: 'Disalin.',
      copyFailed: 'Gagal menyalin.',
      kinds: {
        'uuid-v4': 'UUID v4 (acak)',
        'uuid-v7': 'UUID v7 (berurut waktu)',
        'uuid-v1': 'UUID v1 (waktu + node)',
        'ulid': 'ULID',
        'nanoid': 'NanoID',
        'ksuid': 'KSUID',
      },
      footnotes: {
        'uuid-v7': 'UUID v7 berurut waktu (RFC 9562): cocok untuk primary key karena indeks B-tree tetap rapat. Dalam satu milidetik, urutan dijaga lewat counter.',
        'uuid-v4': 'UUID v4 sepenuhnya acak (122 bit).',
        'uuid-v1': 'UUID v1 memuat waktu dan node acak (bit multicast diset, bukan MAC asli, sehingga tidak membocorkan perangkat).',
        'ulid': 'ULID: 48 bit waktu + 80 bit acak, 26 karakter Crockford base32, berurut leksikografis dan monoton dalam milidetik yang sama.',
        'nanoid': 'NanoID memakai rejection sampling sehingga distribusi karakter tidak bias untuk alfabet apa pun.',
        'ksuid': 'KSUID: 4 byte detik (sejak 2014-03-05) + 16 byte acak, 27 karakter base62.',
      },
    },
    inspect: {
      inputLabel: 'Tempel UUID, ULID, atau KSUID (satu per baris)',
      inputAria: 'ID yang diperiksa',
      colId: 'ID',
      colType: 'Jenis',
      colTimeUtc: 'Waktu dibuat (UTC)',
      colTimeLocal: 'Waktu lokal',
      colNote: 'Keterangan',
      invalid: 'tidak valid',
    },
    password: {
      tabs: {
        pw: 'Password acak',
        pp: 'Passphrase (kata)',
      },
      count: 'Jumlah',
      countAria: 'Jumlah hasil',
      generate: 'Buat',
      length: 'Panjang',
      lengthAria: 'Panjang password',
      symbols: 'Simbol',
      symbolsAria: 'Himpunan simbol',
      noAmbiguous: 'Hindari mirip (I l 1 O 0)',
      words: 'Kata',
      wordsAria: 'Jumlah kata',
      separator: 'Pemisah',
      separatorAria: 'Pemisah',
      capitalize: 'Huruf kapital',
      number: 'Sisipkan angka',
      copy: 'Salin',
      copied: 'Disalin',
      strengthLabels: ['Lemah', 'Sedang', 'Kuat', 'Sangat kuat'],
      entropyText: (bits, label) => `${label} · ±${bits} bit entropi`,
      footnotePw: 'Dibuat di browser dengan crypto.getRandomValues (tanpa bias). Tidak disimpan atau dikirim. Gunakan password manager; 16+ karakter acak sudah sangat kuat. Entropi adalah perkiraan konservatif, bukan jaminan.',
      footnotePp: (words) => `Dibuat di browser dengan crypto.getRandomValues (tanpa bias). Tidak disimpan atau dikirim. Daftar kata berisi ${words} kata (±8,6 bit/kata); pakai minimal 6 kata untuk akun penting. Entropi adalah perkiraan konservatif, bukan jaminan.`,
    },
    fake: {
      rows: 'Baris',
      rowsAria: 'Jumlah baris',
      seed: 'Seed',
      seedAria: 'Seed',
      format: 'Format',
      table: 'Tabel',
      tableAria: 'Nama tabel',
      download: 'Unduh',
      columnsGroup: 'Kolom',
      outLabel: 'Hasil',
      footnote: 'Seed yang sama menghasilkan data yang sama persis (berguna untuk fixture tes). Email memakai domain cadangan example.com/.org. Nomor telepon dibuat acak dan bisa kebetulan sama dengan nomor asli; jangan dipakai untuk menelepon atau SMS. Sengaja tidak ada NIK, NPWP, atau nomor rekening.',
    },
  },
  en: {
    tabs: {
      id: 'UUID / ULID / NanoID / KSUID',
      inspect: 'Validate & extract timestamp',
      password: 'Password',
      fake: 'Mock data',
      lorem: 'Lorem ipsum',
    },
    id: {
      type: 'Type',
      count: 'Count',
      countAria: 'ID count (max 1,000)',
      uppercase: 'Uppercase',
      noHyphen: 'No hyphens',
      length: 'Length',
      lengthAria: 'NanoID length',
      alphabet: 'Alphabet',
      alphabetAria: 'NanoID alphabet',
      generate: 'Generate',
      downloadTxt: 'Download .txt',
      outLabel: 'Result (one per line)',
      statusSuccess: (n) => `${n} ID${n === 1 ? '' : 's'} generated in browser with crypto.getRandomValues.`,
      copied: 'Copied.',
      copyFailed: 'Failed to copy.',
      kinds: {
        'uuid-v4': 'UUID v4 (random)',
        'uuid-v7': 'UUID v7 (time-ordered)',
        'uuid-v1': 'UUID v1 (time + node)',
        'ulid': 'ULID',
        'nanoid': 'NanoID',
        'ksuid': 'KSUID',
      },
      footnotes: {
        'uuid-v7': 'Time-ordered UUID v7 (RFC 9562): ideal for database primary keys because B-tree indexes remain dense. Monotonic counter protects millisecond collisions.',
        'uuid-v4': 'UUID v4 is fully cryptographically random (122 bits of entropy).',
        'uuid-v1': 'UUID v1 includes timestamp and randomized node bits (multicast bit set, no MAC leak).',
        'ulid': 'ULID: 48-bit timestamp + 80-bit randomness, 26 Crockford base32 characters, lexicographically sortable and monotonic within the same millisecond.',
        'nanoid': 'NanoID uses rejection sampling to guarantee uniform, non-biased distribution across any custom alphabet.',
        'ksuid': 'KSUID: 4-byte second timestamp (since 2014-03-05) + 16 random bytes, 27 base62 characters.',
      },
    },
    inspect: {
      inputLabel: 'Paste UUID, ULID, or KSUID (one per line)',
      inputAria: 'IDs to inspect',
      colId: 'ID',
      colType: 'Type',
      colTimeUtc: 'Created time (UTC)',
      colTimeLocal: 'Local time',
      colNote: 'Note',
      invalid: 'invalid',
    },
    password: {
      tabs: {
        pw: 'Random password',
        pp: 'Passphrase (words)',
      },
      count: 'Count',
      countAria: 'Number of results',
      generate: 'Generate',
      length: 'Length',
      lengthAria: 'Password length',
      symbols: 'Symbols',
      symbolsAria: 'Custom symbols set',
      noAmbiguous: 'Avoid similar (I l 1 O 0)',
      words: 'Words',
      wordsAria: 'Number of words',
      separator: 'Separator',
      separatorAria: 'Word separator',
      capitalize: 'Capitalize',
      number: 'Insert number',
      copy: 'Copy',
      copied: 'Copied',
      strengthLabels: ['Weak', 'Medium', 'Strong', 'Very strong'],
      entropyText: (bits, label) => `${label} · ±${bits} bits entropy`,
      footnotePw: 'Generated in browser using crypto.getRandomValues (unbiased). Never sent or stored. Use a password manager; 16+ random characters is robust. Entropy is a conservative estimate.',
      footnotePp: (words) => `Generated in browser using crypto.getRandomValues (unbiased). Never sent or stored. Wordlist contains ${words} words (±8.6 bits/word); use at least 6 words for sensitive accounts. Entropy is a conservative estimate.`,
    },
    fake: {
      rows: 'Rows',
      rowsAria: 'Number of rows',
      seed: 'Seed',
      seedAria: 'Random seed',
      format: 'Format',
      table: 'Table',
      tableAria: 'Table name',
      download: 'Download',
      columnsGroup: 'Columns',
      outLabel: 'Result',
      footnote: 'The same seed deterministically yields identical data (ideal for tests & fixtures). Emails use reserved example.com/.org domains. Phone numbers are randomly generated. Sensitive PII such as national IDs and bank account numbers are deliberately omitted.',
    },
  },
};
