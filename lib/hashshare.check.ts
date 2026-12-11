// Uji helper hash berbagi. Jalankan: npm run check:hashshare (CompressionStream tersedia di Node 18+)
import { eq, finish } from '../tools/formatter/check-util';
import { encodeHash, decodeHash, MAX_HASH_CHARS } from './hashshare';

(async () => {
  const v = { c: 'A -> B : é😀\n\t"x"', n: 3 };
  const { hash, tooLong } = await encodeHash('d=', v);
  eq('prefix + base64url aman URL', [hash.startsWith('d='), /^[A-Za-z0-9_=-]+$/.test(hash), tooLong], [true, true, false]);
  eq('bolak-balik (unicode)', await decodeHash('d=', '#' + hash), v);
  eq('prefix lain -> null', await decodeHash('s=', hash), null);
  eq('data rusak -> null', await decodeHash('d=', 'd=@@@'), null);
  eq('bukan deflate -> null', await decodeHash('d=', 'd=AAAA'), null);
  const big = await encodeHash('d=', { c: Array.from({ length: 4000 }, (_, i) => `baris ${i * 7919 % 10007}`).join('\n') });
  eq('teks besar ditandai terlalu panjang', [big.tooLong, big.hash.length > MAX_HASH_CHARS], [true, true]);
  const bomb = await encodeHash('d=', { c: 'a'.repeat(5_000_000) });
  eq('zip bomb ditolak (null), hash kecil', [bomb.hash.length < 20000, await decodeHash('d=', bomb.hash)], [true, null]);
  finish();
})();
