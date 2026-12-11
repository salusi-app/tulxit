import type { Lang } from '@/lib/context';

export interface UrlDict {
  tabs: {
    parse: string;
    encode: string;
    query: string;
    sheet: string;
    cidr: string;
    ports: string;
  };
  parse: {
    urlLabel: string;
    urlPlaceholder: string;
    exampleBtn: string;
    scheme: string;
    username: string;
    password: string;
    hidden: string;
    host: string;
    port: string;
    defaultPort: string;
    origin: string;
    path: string;
    query: string;
    fragment: string;
    segments: string;
    colIndex: string;
    colParam: string;
    colValue: string;
    empty: string;
  };
  encode: {
    tabs: {
      encode: string;
      decode: string;
    };
    mode: string;
    plusSpace: string;
    maxLayers: string;
    maxLayersAria: string;
    input: string;
    output: string;
    decodedNote: (passes: number, bad: boolean) => string;
  };
  query: {
    pastePrompt: string;
    pasteAria: string;
    baseUrl: string;
    baseUrlAria: string;
    keyPlaceholder: string;
    valPlaceholder: string;
    enableAria: (n: number) => string;
    keyAria: (n: number) => string;
    valAria: (n: number) => string;
    delAria: (n: number) => string;
    addParam: string;
    spaceBecomes: string;
    outputLabel: string;
    footnote: string;
  };
  sheet: {
    tabs: {
      status: string;
      header: string;
      mime: string;
      method: string;
    };
    searchAria: string;
    searchPlaceholder: string;
    colCode: string;
    colName: string;
    colMeaning: string;
    tips: string;
    colHeader: string;
    colKind: string;
    colFunction: string;
    colMime: string;
    colExt: string;
    colDesc: string;
    colMethod: string;
    colSafe: string;
    colIdempotent: string;
    colBody: string;
    kindBoth: string;
    kindReq: string;
    kindRes: string;
    yes: string;
    no: string;
    copy: string;
    copied: string;
    footnote: string;
  };
}

export const urlDict: Record<Lang, UrlDict> = {
  id: {
    tabs: {
      parse: 'Parse URL',
      encode: 'Encode / Decode',
      query: 'Query builder',
      sheet: 'Cheat sheet HTTP',
      cidr: 'CIDR / Subnet',
      ports: 'Port umum',
    },
    parse: {
      urlLabel: 'URL',
      urlPlaceholder: 'https://contoh.id/path?x=1#bagian',
      exampleBtn: 'Contoh',
      scheme: 'Skema',
      username: 'Username',
      password: 'Password',
      hidden: '(disembunyikan)',
      host: 'Host',
      port: 'Port',
      defaultPort: '(bawaan)',
      origin: 'Origin',
      path: 'Path',
      query: 'Query',
      fragment: 'Fragment',
      segments: 'Segmen path:',
      colIndex: '#',
      colParam: 'Parameter',
      colValue: 'Nilai (ter-decode)',
      empty: '(kosong)',
    },
    encode: {
      tabs: {
        encode: 'Encode',
        decode: 'Decode',
      },
      mode: 'Mode',
      plusSpace: '"+" berarti spasi (form)',
      maxLayers: 'Maks. lapis',
      maxLayersAria: 'Maksimum lapis decode',
      input: 'Masukan',
      output: 'Hasil',
      decodedNote: (p, bad) => `${p} lapis di-decode.${bad ? ' Ada urutan % yang rusak dan dibiarkan apa adanya.' : ''}`,
    },
    query: {
      pastePrompt: 'Tempel URL untuk diurai ke baris (opsional)',
      pasteAria: 'URL sumber',
      baseUrl: 'URL dasar',
      baseUrlAria: 'URL dasar',
      keyPlaceholder: 'kunci',
      valPlaceholder: 'nilai',
      enableAria: (n) => `Aktifkan parameter ${n}`,
      keyAria: (n) => `Kunci ${n}`,
      valAria: (n) => `Nilai ${n}`,
      delAria: (n) => `Hapus parameter ${n}`,
      addParam: 'Tambah parameter',
      spaceBecomes: 'Spasi menjadi',
      outputLabel: 'URL hasil',
      footnote: 'Kunci yang berulang (mis. tag=a&tag=b) dipertahankan. Nilai di-encode otomatis; jangan meng-encode sendiri agar tidak terjadi double-encoding.',
    },
    sheet: {
      tabs: {
        status: 'Status code',
        header: 'Header',
        mime: 'MIME type',
        method: 'Method',
      },
      searchAria: 'Cari',
      searchPlaceholder: 'Cari (mis. 404, cache, json)',
      colCode: 'Kode',
      colName: 'Nama',
      colMeaning: 'Arti',
      tips: 'Tips:',
      colHeader: 'Header',
      colKind: 'Jenis',
      colFunction: 'Fungsi',
      colMime: 'MIME type',
      colExt: 'Ekstensi',
      colDesc: 'Keterangan',
      colMethod: 'Method',
      colSafe: 'Aman',
      colIdempotent: 'Idempoten',
      colBody: 'Body',
      kindBoth: 'permintaan & respons',
      kindReq: 'permintaan',
      kindRes: 'respons',
      yes: 'ya',
      no: 'tidak',
      copy: 'Salin',
      copied: 'Disalin',
      footnote: 'Sumber: RFC 9110, RFC 9111, RFC 6585, registri IANA. "Aman" = tidak mengubah state; "idempoten" = hasil sama bila diulang.',
    },
  },
  en: {
    tabs: {
      parse: 'Parse URL',
      encode: 'Encode / Decode',
      query: 'Query builder',
      sheet: 'HTTP cheat sheet',
      cidr: 'CIDR / Subnet',
      ports: 'Common ports',
    },
    parse: {
      urlLabel: 'URL',
      urlPlaceholder: 'https://example.com/path?x=1#section',
      exampleBtn: 'Example',
      scheme: 'Scheme',
      username: 'Username',
      password: 'Password',
      hidden: '(hidden)',
      host: 'Host',
      port: 'Port',
      defaultPort: '(default)',
      origin: 'Origin',
      path: 'Path',
      query: 'Query',
      fragment: 'Fragment',
      segments: 'Path segments:',
      colIndex: '#',
      colParam: 'Parameter',
      colValue: 'Value (decoded)',
      empty: '(empty)',
    },
    encode: {
      tabs: {
        encode: 'Encode',
        decode: 'Decode',
      },
      mode: 'Mode',
      plusSpace: '"+" means space (form)',
      maxLayers: 'Max passes',
      maxLayersAria: 'Maximum decode passes',
      input: 'Input',
      output: 'Result',
      decodedNote: (p, bad) => `${p} pass${p === 1 ? '' : 'es'} decoded.${bad ? ' Malformed % sequences were left intact.' : ''}`,
    },
    query: {
      pastePrompt: 'Paste URL to parse into rows (optional)',
      pasteAria: 'Source URL',
      baseUrl: 'Base URL',
      baseUrlAria: 'Base URL',
      keyPlaceholder: 'key',
      valPlaceholder: 'value',
      enableAria: (n) => `Enable parameter ${n}`,
      keyAria: (n) => `Key ${n}`,
      valAria: (n) => `Value ${n}`,
      delAria: (n) => `Delete parameter ${n}`,
      addParam: 'Add parameter',
      spaceBecomes: 'Space encoding',
      outputLabel: 'Resulting URL',
      footnote: 'Repeated keys (e.g. tag=a&tag=b) are preserved. Values are encoded automatically; do not manually pre-encode.',
    },
    sheet: {
      tabs: {
        status: 'Status codes',
        header: 'Headers',
        mime: 'MIME types',
        method: 'Methods',
      },
      searchAria: 'Search',
      searchPlaceholder: 'Search (e.g. 404, cache, json)',
      colCode: 'Code',
      colName: 'Name',
      colMeaning: 'Meaning',
      tips: 'Tips:',
      colHeader: 'Header',
      colKind: 'Kind',
      colFunction: 'Function',
      colMime: 'MIME type',
      colExt: 'Extension',
      colDesc: 'Description',
      colMethod: 'Method',
      colSafe: 'Safe',
      colIdempotent: 'Idempotent',
      colBody: 'Body',
      kindBoth: 'request & response',
      kindReq: 'request',
      kindRes: 'response',
      yes: 'yes',
      no: 'no',
      copy: 'Copy',
      copied: 'Copied',
      footnote: 'Source: RFC 9110, RFC 9111, RFC 6585, IANA registry. "Safe" = does not modify server state; "idempotent" = repeated requests yield identical side effects.',
    },
  },
};
