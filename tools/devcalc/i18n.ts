import type { Lang } from '@/lib/context';

const id = {
  tabs: { base: 'Basis angka', bitwise: 'Bitwise', bytes: 'Ukuran byte', chmod: 'chmod', float: 'IEEE-754' },
  copy: 'Salin', copied: 'Disalin',
  base: {
    input: 'Angka', inputHint: 'Boleh berawalan 0x, 0b, 0o; garis bawah dan spasi diabaikan', inBase: 'Basis input', auto: 'Otomatis (awalan)', bin: 'Biner (2)', oct: 'Oktal (8)', dec: 'Desimal (10)', hex: 'Heksadesimal (16)',
    rows: 'Representasi', width: 'Lebar', unsignedCol: 'Tanpa tanda', signedCol: 'Bertanda', hexCol: 'Heks (two\'s complement)', outOfRange: 'di luar jangkauan', char: 'Karakter Unicode', bitsUsed: (n: number) => `${n} bit dipakai`, sample: 'Contoh',
  },
  bit: {
    a: 'Nilai A', b: 'Nilai B', shift: 'Jumlah geser (B)', width: 'Lebar bit', op: 'Operasi', ops: { and: 'AND  &', or: 'OR  |', xor: 'XOR  ^', not: 'NOT  ~A', shl: 'Geser kiri  <<', shr: 'Geser kanan  >>', ushr: 'Geser kanan tanpa tanda  >>>' },
    result: 'Hasil', unsigned: 'Tanpa tanda', signed: 'Bertanda', binary: 'Biner', hex: 'Heks', ones: 'Jumlah bit 1', clickBits: 'Klik bit untuk membalik', bitLabel: (i: number, v: number) => `bit ${i} = ${v}`, bitsHint: 'Angka boleh desimal, 0x…, 0b…',
  },
  bytes: { value: 'Nilai', unit: 'Satuan', decimal: 'Desimal (SI, 1000)', binary: 'Biner (IEC, 1024)', note: 'Label disk memakai satuan desimal, sedangkan sistem operasi sering menampilkan satuan biner. Karena itu 500 GB tampil sekitar 465,66 GiB.', total: 'Total byte', human: 'Ringkas' },
  chmod: {
    owner: 'Pemilik (u)', group: 'Grup (g)', other: 'Lainnya (o)', read: 'Baca (r)', write: 'Tulis (w)', exec: 'Eksekusi (x)', special: 'Bit khusus', setuid: 'setuid (4)', setgid: 'setgid (2)', sticky: 'sticky (1)',
    octal: 'Oktal', symbolic: 'Simbolik', commands: 'Perintah', presets: 'Preset', explain: 'Artinya',
    who: { owner: 'Pemilik', group: 'Grup', other: 'Pengguna lain' }, can: (who: string, p: string) => `${who}: ${p}`, nothing: 'tidak ada akses', perms: { r: 'membaca', w: 'menulis', x: 'mengeksekusi' } as Record<string, string>, join: ', ',
    suid: 'setuid: program berjalan dengan hak pemilik file.', sgid: 'setgid: program berjalan dengan hak grup file (pada direktori, isi baru mewarisi grup).', stk: 'sticky: hanya pemilik yang boleh menghapus/mengganti nama file di direktori ini.',
  },
  float: { input: 'Angka atau pola bit', hint: 'Desimal (0.1, 1e-3, NaN, inf) atau heks/biner berawalan 0x / 0b', size: 'Presisi', f32: 'float32 (single)', f64: 'float64 (double)', sign: 'Tanda', exponent: 'Eksponen', mantissa: 'Mantisa', hex: 'Heks', kind: 'Jenis', exact: 'Nilai tersimpan persis', expValue: 'Eksponen sebenarnya', approx: 'Selisih dari input', kinds: { zero: 'nol', subnormal: 'subnormal', normal: 'normal', infinity: 'tak hingga', nan: 'NaN' } as Record<string, string>, note: 'JavaScript memakai float64. Angka seperti 0,1 tidak bisa disimpan persis dalam biner, sehingga nilai tersimpan sedikit berbeda.' },
  note: 'Semua hitungan memakai BigInt dan berjalan di browser.',
};
export type DevCalcDict = typeof id;
const en: DevCalcDict = {
  tabs: { base: 'Number bases', bitwise: 'Bitwise', bytes: 'Byte sizes', chmod: 'chmod', float: 'IEEE-754' },
  copy: 'Copy', copied: 'Copied',
  base: {
    input: 'Number', inputHint: 'May start with 0x, 0b, 0o; underscores and spaces are ignored', inBase: 'Input base', auto: 'Auto (prefix)', bin: 'Binary (2)', oct: 'Octal (8)', dec: 'Decimal (10)', hex: 'Hexadecimal (16)',
    rows: 'Representations', width: 'Width', unsignedCol: 'Unsigned', signedCol: 'Signed', hexCol: "Hex (two's complement)", outOfRange: 'out of range', char: 'Unicode character', bitsUsed: (n: number) => `${n} bits used`, sample: 'Example',
  },
  bit: {
    a: 'Value A', b: 'Value B', shift: 'Shift amount (B)', width: 'Bit width', op: 'Operation', ops: { and: 'AND  &', or: 'OR  |', xor: 'XOR  ^', not: 'NOT  ~A', shl: 'Shift left  <<', shr: 'Shift right  >>', ushr: 'Unsigned shift right  >>>' },
    result: 'Result', unsigned: 'Unsigned', signed: 'Signed', binary: 'Binary', hex: 'Hex', ones: 'Set bits', clickBits: 'Click a bit to flip it', bitLabel: (i: number, v: number) => `bit ${i} = ${v}`, bitsHint: 'Decimal, 0x… or 0b… accepted',
  },
  bytes: { value: 'Value', unit: 'Unit', decimal: 'Decimal (SI, 1000)', binary: 'Binary (IEC, 1024)', note: 'Disk labels use decimal units while operating systems often show binary units, so 500 GB appears as about 465.66 GiB.', total: 'Total bytes', human: 'Human readable' },
  chmod: {
    owner: 'Owner (u)', group: 'Group (g)', other: 'Others (o)', read: 'Read (r)', write: 'Write (w)', exec: 'Execute (x)', special: 'Special bits', setuid: 'setuid (4)', setgid: 'setgid (2)', sticky: 'sticky (1)',
    octal: 'Octal', symbolic: 'Symbolic', commands: 'Commands', presets: 'Presets', explain: 'Meaning',
    who: { owner: 'Owner', group: 'Group', other: 'Others' }, can: (who: string, p: string) => `${who}: ${p}`, nothing: 'no access', perms: { r: 'read', w: 'write', x: 'execute' } as Record<string, string>, join: ', ',
    suid: 'setuid: the program runs with the file owner’s privileges.', sgid: 'setgid: the program runs with the file group’s privileges (on directories, new files inherit the group).', stk: 'sticky: only the owner may delete or rename files in this directory.',
  },
  float: { input: 'Number or bit pattern', hint: 'Decimal (0.1, 1e-3, NaN, inf) or hex/binary prefixed with 0x / 0b', size: 'Precision', f32: 'float32 (single)', f64: 'float64 (double)', sign: 'Sign', exponent: 'Exponent', mantissa: 'Mantissa', hex: 'Hex', kind: 'Class', exact: 'Exact stored value', expValue: 'Actual exponent', approx: 'Difference from input', kinds: { zero: 'zero', subnormal: 'subnormal', normal: 'normal', infinity: 'infinity', nan: 'NaN' } as Record<string, string>, note: 'JavaScript uses float64. Numbers such as 0.1 cannot be stored exactly in binary, so the stored value differs slightly.' },
  note: 'All math uses BigInt and runs in your browser.',
};
export const devcalcDict: Record<Lang, DevCalcDict> = { id, en };
