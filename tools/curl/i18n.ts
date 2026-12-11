import type { Lang } from '@/lib/context';

export interface CurlDict {
  tabs: {
    code: string;
    form: string;
  };
  toCode: {
    langOrLib: string;
    detectedShell: (s: string) => string;
    exampleBtn: string;
    clearBtn: string;
    inputLabel: string;
    inputPlaceholder: string;
    outputLabel: string;
    copied: string;
    copyFailed: string;
    footnote: string;
  };
  fromForm: {
    method: string;
    url: string;
    headersTitle: string;
    headerNamePlaceholder: string;
    headerValPlaceholder: string;
    headerNameAria: (n: number) => string;
    headerValAria: (n: number) => string;
    delHeaderAria: (n: number) => string;
    addHeader: string;
    multipartCheckbox: string;
    bodyLabel: string;
    fieldNamePlaceholder: string;
    fieldValPlaceholder: (isFile: boolean) => string;
    fieldNameAria: (n: number) => string;
    fieldValAria: (n: number) => string;
    delFieldAria: (n: number) => string;
    fileCheckbox: string;
    addField: string;
    basicAuth: string;
    userAria: string;
    passAria: string;
    userPlaceholder: string;
    passPlaceholder: string;
    followRedirects: string;
    compressed: string;
    insecure: string;
    shell: string;
    outLabel: string;
  };
}

export const curlDict: Record<Lang, CurlDict> = {
  id: {
    tabs: {
      code: 'cURL → Kode',
      form: 'Form → cURL',
    },
    toCode: {
      langOrLib: 'Bahasa / pustaka',
      detectedShell: (s) => `Terdeteksi: ${s === 'bash' ? 'bash / sh' : 'Windows cmd'}`,
      exampleBtn: 'Contoh',
      clearBtn: 'Bersihkan',
      inputLabel: 'Perintah cURL',
      inputPlaceholder: 'Tempel hasil "Copy as cURL" dari DevTools',
      outputLabel: 'Kode hasil',
      copied: 'Disalin.',
      copyFailed: 'Gagal menyalin.',
      footnote: 'Tool ini hanya mengonversi teks. Request tidak pernah dikirim, jadi tidak ada masalah CORS dan token tidak keluar dari browser. Mendukung -X -H -d --data-raw --data-binary --data-urlencode -F -u -G -I -k -L --json --compressed, sintaks bash (termasuk $\'…\') dan Windows cmd.',
    },
    fromForm: {
      method: 'Method',
      url: 'URL',
      headersTitle: 'Header',
      headerNamePlaceholder: 'Nama',
      headerValPlaceholder: 'Nilai',
      headerNameAria: (n) => `Nama header ${n}`,
      headerValAria: (n) => `Nilai header ${n}`,
      delHeaderAria: (n) => `Hapus header ${n}`,
      addHeader: 'Tambah header',
      multipartCheckbox: 'Body multipart/form-data',
      bodyLabel: 'Body',
      fieldNamePlaceholder: 'nama',
      fieldValPlaceholder: (isFile) => (isFile ? '/path/ke/file' : 'nilai'),
      fieldNameAria: (n) => `Nama field ${n}`,
      fieldValAria: (n) => `Nilai field ${n}`,
      delFieldAria: (n) => `Hapus field ${n}`,
      fileCheckbox: 'File',
      addField: 'Tambah field',
      basicAuth: 'Basic auth',
      userAria: 'Username',
      passAria: 'Password',
      userPlaceholder: 'user',
      passPlaceholder: 'password',
      followRedirects: 'Ikuti redirect (-L)',
      compressed: '--compressed',
      insecure: 'Abaikan sertifikat (-k)',
      shell: 'Shell',
      outLabel: 'Perintah cURL',
    },
  },
  en: {
    tabs: {
      code: 'cURL → Code',
      form: 'Form → cURL',
    },
    toCode: {
      langOrLib: 'Language / library',
      detectedShell: (s) => `Detected: ${s === 'bash' ? 'bash / sh' : 'Windows cmd'}`,
      exampleBtn: 'Sample',
      clearBtn: 'Clear',
      inputLabel: 'cURL command',
      inputPlaceholder: 'Paste "Copy as cURL" from browser DevTools',
      outputLabel: 'Generated code',
      copied: 'Copied.',
      copyFailed: 'Failed to copy.',
      footnote: 'This tool performs purely local text conversion. Requests are never sent over the network, ensuring zero CORS issues and preserving confidential credentials. Supports -X -H -d --data-raw --data-binary --data-urlencode -F -u -G -I -k -L --json --compressed, bash syntax and Windows cmd.',
    },
    fromForm: {
      method: 'Method',
      url: 'URL',
      headersTitle: 'Headers',
      headerNamePlaceholder: 'Name',
      headerValPlaceholder: 'Value',
      headerNameAria: (n) => `Header name ${n}`,
      headerValAria: (n) => `Header value ${n}`,
      delHeaderAria: (n) => `Delete header ${n}`,
      addHeader: 'Add header',
      multipartCheckbox: 'Multipart/form-data body',
      bodyLabel: 'Body',
      fieldNamePlaceholder: 'name',
      fieldValPlaceholder: (isFile) => (isFile ? '/path/to/file' : 'value'),
      fieldNameAria: (n) => `Field name ${n}`,
      fieldValAria: (n) => `Field value ${n}`,
      delFieldAria: (n) => `Delete field ${n}`,
      fileCheckbox: 'File',
      addField: 'Add field',
      basicAuth: 'Basic auth',
      userAria: 'Username',
      passAria: 'Password',
      userPlaceholder: 'user',
      passPlaceholder: 'password',
      followRedirects: 'Follow redirects (-L)',
      compressed: '--compressed',
      insecure: 'Insecure (-k)',
      shell: 'Shell syntax',
      outLabel: 'Generated cURL command',
    },
  },
};
