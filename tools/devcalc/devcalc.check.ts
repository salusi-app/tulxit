// Uji Kalkulator developer. Jalankan: npm run check:devcalc
import { eq, throws, finish } from '../formatter/check-util';
import * as D from './lib/devcalc';

// basis angka
eq('parse awalan', [D.parseBig('0xFF'), D.parseBig('0b1010'), D.parseBig('0o17'), D.parseBig('1_000'), D.parseBig('-42')], [255n, 10n, 15n, 1000n, -42n]);
eq('parse basis eksplisit', [D.parseBig('ff', 16), D.parseBig('777', 8), D.parseBig('101', 2)], [255n, 511n, 5n]);
eq('parse sangat besar', D.parseBig('18446744073709551615').toString(16), 'ffffffffffffffff');
throws('digit salah', () => D.parseBig('12', 2), /tidak valid untuk basis 2/);
throws('kosong', () => D.parseBig(' '), /Masukkan/);
eq('toBase', [D.toBase(255n, 2), D.toBase(255n, 16), D.toBase(-255n, 8), D.toBase(0n, 2), D.toBase(35n, 36)], ['11111111', 'ff', '-377', '0', 'z']);
eq('group', [D.group('11111111', 4), D.group('1234567', 3, ','), D.group('-1234', 3, ',')], ['1111 1111', '1,234,567', '-1,234']);
eq('two complement', [D.toUnsigned(-1n, 8), D.toUnsigned(-1n, 32), D.toSigned(0xffn, 8), D.toSigned(0x7fn, 8), D.toSigned(0x8000n, 16)], [255n, 4294967295n, -1n, 127n, -32768n]);
eq('fitsBits', [D.fitsBits(255n, 8), D.fitsBits(256n, 8), D.fitsBits(-128n, 8), D.fitsBits(-129n, 8)], [true, false, true, false]);
// bitwise
const r = (a: bigint, b: bigint, op: D.BitOp, bits: D.Bits = 8) => D.bitwise(a, b, op, bits);
eq('and/or/xor', [r(0b1100n, 0b1010n, 'and').unsigned, r(0b1100n, 0b1010n, 'or').unsigned, r(0b1100n, 0b1010n, 'xor').unsigned], [8n, 14n, 6n]);
eq('not 8-bit', [r(0n, 0n, 'not').unsigned, r(5n, 0n, 'not').signed, r(5n, 0n, 'not').bin], [255n, -6n, '11111010']);
eq('shl terpotong', r(0b11000001n, 1n, 'shl').bin, '10000010');
eq('shr aritmetika vs logika', [r(0b10000000n, 1n, 'shr').bin, r(0b10000000n, 1n, 'ushr').bin], ['11000000', '01000000']);
eq('64-bit', r(-1n, 0n, 'not', 64).unsigned, 0n);
eq('hex hasil', r(0xABn, 0xF0n, 'and').hex, 'A0');
throws('geser terlalu jauh', () => r(1n, 8n, 'shl'), /0–7/);
eq('popcount', [D.popcount(0n), D.popcount(255n), D.popcount(0b1010n)], [0, 8, 2]);
// ukuran byte
eq('satuan', [D.unitBytes('KB'), D.unitBytes('KiB'), D.unitBytes('GiB')], [1000, 1024, 1073741824]);
const g500 = D.convertBytes(500, 'GB');
eq('500 GB = 465,66 GiB', D.fmtNum(g500.find((x) => x.unit === 'GiB')!.value), '465.6612873');
eq('1 KiB dalam KB', D.fmtNum(D.convertBytes(1, 'KiB').find((x) => x.unit === 'KB')!.value), '1.024');
eq('humanBytes', [D.humanBytes(1536, true), D.humanBytes(1536, false), D.humanBytes(0, true)], ['1.5 KiB', '1.54 KB', '0 B']);
eq('fmtNum', [D.fmtNum(0), D.fmtNum(1e20), D.fmtNum(0.1 + 0.2)], ['0', '1.0000e+20', '0.3']);
throws('satuan salah', () => D.unitBytes('XB'), /tidak dikenal/);
// chmod
const m755 = D.parseOctal('755');
eq('755 simbolik', D.toSymbolic(m755), 'rwxr-xr-x');
eq('oktal bolak-balik', ['644', '600', '777', '4755', '1777', '2755', '000'].map((o) => D.toOctal(D.parseOctal(o))), ['644', '600', '777', '4755', '1777', '2755', '000']);
eq('setuid tanpa x = S', D.toSymbolic(D.parseOctal('4644')), 'rwSr--r--');
eq('sticky = t', D.toSymbolic(D.parseOctal('1777')), 'rwxrwxrwt');
eq('simbolik → oktal', [D.toOctal(D.parseSymbolic('rwxr-xr-x')), D.toOctal(D.parseSymbolic('-rw-r--r--')), D.toOctal(D.parseSymbolic('rwsr-xr-t'))], ['755', '644', '5755']);
eq('chmod klasik', D.chmodClassic(D.parseOctal('640')), 'u=rw,g=r,o=');
throws('oktal salah', () => D.parseOctal('789'), /3–4 digit/);
throws('simbolik salah', () => D.parseSymbolic('rwx'), /9 karakter/);
// IEEE-754
const f = D.encodeFloat(0.1, 32), d = D.encodeFloat(0.1, 64);
eq('0.1 float32', [f.hex, f.exponent, f.mantissa, f.exact], ['3DCCCCCD', '01111011', '10011001100110011001101', '0.100000001490116119384765625']);
eq('0.1 float64', [d.hex, d.exact], ['3FB999999999999A', '0.1000000000000000055511151231257827021181583404541015625']);
eq('1.0', [D.encodeFloat(1, 32).hex, D.encodeFloat(1, 64).hex, D.encodeFloat(1, 32).expValue], ['3F800000', '3FF0000000000000', 0]);
eq('-0', [D.encodeFloat(-0, 64).kind, D.encodeFloat(-0, 64).sign, D.encodeFloat(-0, 64).exact], ['zero', 1, '-0']);
eq('infinity & nan', [D.encodeFloat(Infinity, 32).kind, D.encodeFloat(-Infinity, 64).exact, D.encodeFloat(NaN, 64).kind], ['infinity', '-∞', 'nan']);
eq('subnormal 32', [D.decodeBits('00000000000000000000000000000001', 32).kind, D.decodeBits('00000000000000000000000000000001', 32).value], ['subnormal', 1.401298464324817e-45]);
eq('dekode hex', D.parseFloatInput('0x40490FDB', 32).value, Math.fround(Math.PI));
eq('dekode 64 hex', D.parseFloatInput('0x400921FB54442D18', 64).value, Math.PI);
eq('exponen desimal', D.parseFloatInput('1e3', 64).value, 1000);
eq('exact bilangan besar', D.encodeFloat(1e22, 64).exact, '10000000000000000000000');
eq('exact 2^-1074', D.exactDecimal(1n, -1074).length > 700, true);
throws('hex terlalu besar', () => D.parseFloatInput('0x1FFFFFFFF', 32), /melebihi/);
throws('format salah', () => D.parseFloatInput('abc', 64), /tidak dikenal/);
throws('biner salah panjang', () => D.parseFloatInput('0b101', 32), /32 bit/);
finish();
