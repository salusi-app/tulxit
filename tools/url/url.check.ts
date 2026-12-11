// Uji URL & HTTP. Jalankan: npm run check:url
import { eq, throws, finish } from '../formatter/check-util';
import { parseUrl, encode, decode, hasBadEscapes, rowsFromUrl, buildUrl } from './lib/url';
import { STATUS, HEADERS, MIMES, METHODS } from './lib/http-data';

// parse
{
  const p = parseUrl('https://user:p%40ss@Contoh.ID:8443/a/b%20c/d?x=1&y=a%20b&x=2#bagian');
  eq('komponen', [p.protocol, p.username, p.password, p.hostname, p.port, p.pathname, p.search, p.hash], ['https:', 'user', 'p@ss', 'contoh.id', '8443', '/a/b%20c/d', '?x=1&y=a%20b&x=2', '#bagian']);
  eq('segmen path ter-decode', p.segments, ['a', 'b c', 'd']);
  eq('param berulang dipertahankan berurutan', p.params, [['x', '1'], ['y', 'a b'], ['x', '2']]);
  eq('peringatan userinfo', p.warnings.some((w) => w.includes('userinfo')), true);
}
eq('tanpa skema -> https + peringatan', ((p) => [p.protocol, p.hostname, p.warnings[0]])(parseUrl('contoh.id/path')), ['https:', 'contoh.id', 'Skema tidak ada, diasumsikan https://.']);
eq('host:port tanpa skema', parseUrl('localhost:3000/x').port, '3000');
eq('http peringatan, localhost tidak', [parseUrl('http://contoh.id').warnings.some((w) => w.includes('http')), parseUrl('http://localhost:3000').warnings.some((w) => w.includes('http'))], [true, false]);
eq('double encoding', parseUrl('https://a.id/?q=%2520x').warnings.some((w) => w.includes('double-encoding')), true);
eq('punycode', parseUrl('https://münchen.de').warnings.some((w) => w.includes('punycode')) && parseUrl('https://münchen.de').hostname === 'xn--mnchen-3ya.de', true);
eq('javascript: diperingatkan', parseUrl('javascript:alert(1)').warnings.some((w) => w.includes('javascript:')), true);
eq('spasi', parseUrl('https://a.id/a b').warnings.some((w) => w.includes('spasi')), true);
throws('kosong', () => parseUrl('  '), /Tempel URL/);
throws('rusak', () => parseUrl('https://exa mple.com:abc'), /tidak valid/);
eq('origin opaque', parseUrl('mailto:a@b.id').origin, '(tidak ada)');

// encode / decode
eq('component', encode('a b&c=d/é?#', 'component'), 'a%20b%26c%3Dd%2F%C3%A9%3F%23');
eq('uri membiarkan struktur', encode('https://a.id/p q?x=é&y=1#h', 'uri'), 'https://a.id/p%20q?x=%C3%A9&y=1#h');
eq('form: spasi +, ! * ( ) \' di-escape', encode("a b!*()'", 'form'), 'a+b%21%2A%28%29%27');
eq('path strict', encode("a/b c!", 'path'), 'a%2Fb%20c%21');
eq('encode emoji', encode('😀', 'component'), '%F0%9F%98%80');
throws('surrogate rusak', () => encode('\ud800', 'component'), /surrogate/);
eq('decode', decode('a%20b%26%C3%A9').value, 'a b&é');
eq('decode form: + jadi spasi', [decode('a+b%2Bc', true).value, decode('a+b%2Bc', false).value], ['a b+c', 'a+b+c']);
eq('decode bertingkat', decode('%2525252F', false, 5), { value: '/', passes: 4 });
eq('decode 1 tingkat', decode('%2525', false, 1), { value: '%25', passes: 1 });
eq('decode sebagian saat rusak', decode('a%zz%20b').value, 'a%zz b');
eq('decode UTF-8 terpotong dibiarkan', decode('%E0%A4%A').value, '%E0%A4%A');
eq('hasBadEscapes', [hasBadEscapes('a%zz'), hasBadEscapes('a%4'), hasBadEscapes('a%41'), hasBadEscapes('100%')], [true, true, false, true]);
{ let bad = 0; for (let i = 0; i < 500; i++) { const s = Array.from({ length: 12 }, (_, k) => String.fromCodePoint(32 + ((i * 31 + k * 17) % 600))).join(''); for (const m of ['component', 'form', 'path'] as const) if (decode(encode(s, m), m === 'form').value !== s) bad++; } eq('bolak-balik encode/decode 1500 string', bad, 0); }

// query builder
{
  const r = rowsFromUrl('https://api.id/cari?q=nasi+goreng&kota=Jakarta%20Barat&kosong&tag=a&tag=b#hasil');
  eq('rowsFromUrl', [r.base, r.hash, r.rows.map((x) => [x.key, x.value])], ['https://api.id/cari', '#hasil', [['q', 'nasi goreng'], ['kota', 'Jakarta Barat'], ['kosong', ''], ['tag', 'a'], ['tag', 'b']]]);
  eq('buildUrl %20', buildUrl(r.base, r.rows, { space: 'percent', hash: r.hash }), 'https://api.id/cari?q=nasi%20goreng&kota=Jakarta%20Barat&kosong=&tag=a&tag=b#hasil');
  eq('buildUrl plus', buildUrl(r.base, r.rows.slice(0, 2), { space: 'plus' }), 'https://api.id/cari?q=nasi+goreng&kota=Jakarta+Barat');
  eq('baris nonaktif & kunci kosong dilewati', buildUrl('https://a.id', [{ key: 'a', value: '1', on: false }, { key: '', value: 'x', on: true }, { key: 'b', value: '&=', on: true }]), 'https://a.id?b=%26%3D');
  eq('base sudah punya ?', buildUrl('https://a.id?x=1', [{ key: 'y', value: '2', on: true }]), 'https://a.id?x=1&y=2');
  eq('hasil dibaca ulang URL API sama', [...new URL(buildUrl('https://a.id/', [{ key: 'q', value: 'a&b=c d+é', on: true }])).searchParams.entries()], [['q', 'a&b=c d+é']]);
}

// integritas data
eq('status: kode unik & urut', STATUS.every((s, i) => i === 0 || s.code > STATUS[i - 1].code), true);
eq('status: kelompok kode umum lengkap', [200, 201, 204, 301, 302, 304, 307, 308, 400, 401, 403, 404, 405, 409, 422, 429, 500, 502, 503, 504].every((c) => STATUS.some((s) => s.code === c)), true);
eq('status: nama resmi RFC 9110 untuk 401/403/422/413', [401, 403, 422, 413].map((c) => STATUS.find((s) => s.code === c)!.name), ['Unauthorized', 'Forbidden', 'Unprocessable Content', 'Content Too Large']);
eq('status: semua terisi', STATUS.every((s) => s.name && s.desc), true);
eq('header: nama unik, tidak kosong', [new Set(HEADERS.map((h) => h.name.toLowerCase())).size === HEADERS.length, HEADERS.every((h) => h.desc)], [true, true]);
eq('header: contoh diawali nama header', HEADERS.filter((h) => h.example).every((h) => h.example!.toLowerCase().startsWith(h.name.toLowerCase() + ':')), true);
eq('mime: unik, format type/subtype', [new Set(MIMES.map((m) => m.type)).size === MIMES.length, MIMES.every((m) => /^[a-z]+\/[a-z0-9.+-]+$/.test(m.type))], [true, true]);
eq('method: sesuai RFC 9110 (safe: GET HEAD OPTIONS; idempotent: + PUT DELETE)', [METHODS.filter((m) => m.safe).map((m) => m.name), METHODS.filter((m) => m.idempotent).map((m) => m.name)], [['GET', 'HEAD', 'OPTIONS'], ['GET', 'HEAD', 'OPTIONS', 'PUT', 'DELETE']]);
finish();
