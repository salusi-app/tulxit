// Uji bagian murni penghitung pengunjung. Jalankan: npm run check:visitors
import { eq, finish } from '../tools/formatter/check-util';
import { cells, enabled, endpoints, formatCount, parseCount } from './visitors';

eq('endpoint bawaan memakai host', endpoints('Tulxit.Example.com'), { read: 'https://api.counterapi.dev/v1/tulxit-example-com/visitors', up: 'https://api.counterapi.dev/v1/tulxit-example-com/visitors/up' });
eq('endpoint kustom', endpoints('x.dev', 'https://c.example/api/{host}/'), { read: 'https://c.example/api/x-dev', up: 'https://c.example/api/x-dev/up' });
eq('base kosong = bawaan', endpoints('a.b', '  ').read, 'https://api.counterapi.dev/v1/a-b/visitors');
eq('parse count', [parseCount({ count: 12 }), parseCount({ value: 7 }), parseCount({ data: { up_count: 5 } }), parseCount({ count: -1 }), parseCount({ count: '3' }), parseCount(null), parseCount({ count: 4.9 })], [12, 7, 5, null, null, null, 4]);
eq('format ribuan', [formatCount(0), formatCount(999), formatCount(1000), formatCount(1234567), formatCount(-5)], ['0', '999', '1.000', '1.234.567', '0']);
eq('cells', cells('1.204'), [{ digit: 1 }, { sep: '.' }, { digit: 2 }, { digit: 0 }, { digit: 4 }]);
eq('flag off', [enabled('off'), enabled(' OFF '), enabled(undefined), enabled('on')], [false, false, true, true]);
finish();
