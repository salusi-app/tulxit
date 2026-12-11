// Uji generator seeder. Jalankan: npm run check:seeder
import { eq, throws, finish } from '../formatter/check-util';
import { PRESETS, expandPattern, generate, newColumn, render, splitList, studly, toCsvRows, toLaravel, toSqlInsert, validate, type Column, type Generated } from './lib/seeder';

const C = newColumn;
// determinisme & bentuk
const cols = (): Column[] => [C('autoinc', 'id'), C('fullname', 'nama'), C('email', 'email'), C('city', 'kota'), C('province', 'provinsi'), C('postal', 'kode_pos'), C('bool', 'aktif')];
const a = generate('users', cols(), 50, 'x'), b = generate('users', cols(), 50, 'x'), c2 = generate('users', cols(), 50, 'y');
eq('seed sama → hasil sama', a, b);
eq('seed beda → hasil beda', JSON.stringify(a) === JSON.stringify(c2), false);
eq('jumlah baris & kolom', [a.rows.length, a.names], [50, ['id', 'nama', 'email', 'kota', 'provinsi', 'kode_pos', 'aktif']]);
eq('autoinc mulai 1 berurutan', a.rows.slice(0, 3).map((r) => r[0]), [1, 2, 3]);
eq('autoinc start kustom', generate('t', [C('autoinc', 'id', { start: '100' })], 2, 's').rows, [[100], [101]]);
eq('email sejalan dengan nama', a.rows.every((r) => { const [f, l] = String(r[1]).toLowerCase().split(' '); return String(r[2]).startsWith(`${f}.${l}`); }), true);
eq('email memakai domain cadangan', a.rows.every((r) => /@example\.(com|org)$/.test(String(r[2]))), true);
eq('kota, provinsi, kode pos konsisten', a.rows.every((r) => (r[3] === 'Jakarta Selatan' ? r[4] === 'DKI Jakarta' && String(r[5]).startsWith('12') : true)), true);
// tipe
const T = (type: Parameters<typeof C>[0], opts = {}, n = 300) => generate('t', [C(type, 'v', opts)], n, 'seed').rows.map((r) => r[0]);
eq('int dalam rentang & terpenuhi kedua ujung', (() => { const v = T('int', { min: '3', max: '5' }) as number[]; return [Math.min(...v), Math.max(...v), v.every(Number.isInteger)]; })(), [3, 5, true]);
eq('decimal 2 desimal', (T('decimal', { min: '0', max: '1', decimals: '2' }) as number[]).every((x) => x >= 0 && x <= 1 && Math.abs(x * 100 - Math.round(x * 100)) < 1e-9), true);
eq('price kelipatan 500 & dalam rentang', (T('price', { min: '10000', max: '20000' }) as number[]).every((x) => x >= 10000 && x <= 20000 && x % 500 === 0), true);
eq('bool 100% true / 0% false', [new Set(T('bool', { truePct: '100' })).size, T('bool', { truePct: '0' }).every((x) => x === false)], [1, true]);
eq('uuid v4', T('uuid', {}, 20).every((x) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(String(x))), true);
eq('uuid unik', new Set(T('uuid', {}, 200)).size, 200);
eq('date dalam rentang', (T('date', { from: '2024-02-28', to: '2024-03-02' }) as string[]).every((x) => x >= '2024-02-28' && x <= '2024-03-02' && /^\d{4}-\d{2}-\d{2}$/.test(x)), true);
eq('date satu hari', new Set(T('date', { from: '2024-05-05', to: '2024-05-05' })).size, 1);
eq('datetime format & rentang', (T('datetime', { from: '2024-01-01', to: '2024-01-01' }) as string[]).every((x) => /^2024-01-01 \d{2}:\d{2}:\d{2}$/.test(x)), true);
eq('timestamp integer detik', (T('timestamp', { from: '2024-01-01', to: '2024-01-02' }) as number[]).every((x) => x >= 1704067200 && x < 1704067200 + 2 * 86400), true);
eq('pick hanya dari daftar', new Set(T('pick', { list: 'a, b\nc' })), new Set(['a', 'b', 'c']));
eq('pattern', T('pattern', { pattern: 'INV-{n:5}' }, 3), ['INV-00001', 'INV-00002', 'INV-00003']);
eq('pattern acak', (T('pattern', { pattern: '{a:3}-{d:4}-{x:2}' }, 30) as string[]).every((x) => /^[A-Z]{3}-\d{4}-[a-z0-9]{2}$/.test(x)), true);
eq('pattern tak dikenal dibiarkan', expandPattern('a{zz}{n}', 7, () => 0), 'a{zz}7');
eq('constant', T('constant', { value: 'x' }, 3), ['x', 'x', 'x']);
eq('null', T('null', {}, 3), [null, null, null]);
eq('ip privat', (T('ip', {}, 30) as string[]).every((x) => /^10\.\d+\.\d+\.\d+$/.test(x)), true);
eq('warna hex', (T('color', {}, 30) as string[]).every((x) => /^#[0-9a-f]{6}$/.test(x)), true);
eq('telepon', (T('phone', {}, 30) as string[]).every((x) => /^08\d{10}$/.test(x)), true);
eq('kalimat & paragraf berakhir titik', [String(T('sentence', {}, 3)[0]).endsWith('.'), String(T('paragraph', {}, 3)[0]).length > 40], [true, true]);
eq('tidak ada tipe NIK/NPWP/rekening', ['nik', 'npwp', 'rekening'].some((t) => Object.keys(PRESETS).includes(t)), false);
// NULL
eq('nullPct 100 → semua NULL (kecuali autoinc)', generate('t', [C('autoinc', 'id', {}, 100), C('int', 'n', {}, 100)], 5, 's').rows.map((r) => r[1] === null && r[0] !== null), [true, true, true, true, true]);
eq('nullPct ~50 menghasilkan campuran', (() => { const v = generate('t', [C('int', 'n', {}, 50)], 400, 's').rows.map((r) => r[0] === null); const k = v.filter(Boolean).length; return k > 120 && k < 280; })(), true);
// validasi
eq('validasi nama kembar', validate('t', [C('int', 'a'), C('int', 'A')], 1)[0].includes('lebih dari sekali'), true);
eq('validasi identifier', [validate('1t', [C('int', 'a')], 1).length, validate('t', [C('int', 'a b')], 1).length, validate('t', [C('int', 'ok_1')], 1).length], [1, 1, 0]);
eq('validasi jumlah', [validate('t', [C('int', 'a')], 0).length, validate('t', [C('int', 'a')], 5001).length, validate('t', [C('int', 'a')], 5000).length], [1, 1, 0]);
eq('validasi tanpa kolom', validate('t', [], 1).length, 1);
eq('validasi opsi', [validate('t', [C('int', 'a', { min: '5', max: '1' })], 1).length, validate('t', [C('pick', 'a', { list: ' , ' })], 1).length, validate('t', [C('date', 'a', { from: '2024-13-40', to: '2025-01-01' })], 1).length, validate('t', [C('date', 'a', { from: '2025-01-02', to: '2025-01-01' })], 1).length, validate('t', [C('decimal', 'a', { decimals: '12' })], 1).length, validate('t', [C('pattern', 'a', { pattern: '' })], 1).length], [1, 1, 1, 1, 1, 1]);
throws('generate melempar pesan pertama', () => generate('t', [], 1, 's'), /minimal satu kolom/);
eq('splitList', splitList('a, b\n c ,,'), ['a', 'b', 'c']);
// keluaran
const g: Generated = { names: ['id', 'nama', 'aktif', 'catatan', 'saldo'], rows: [[1, "O'Brien", true, null, 12.5], [2, 'a\\b', false, 'x,"y"', 0]] };
eq('SQL mysql', toSqlInsert('users', g, 'mysql'), "INSERT INTO `users` (`id`, `nama`, `aktif`, `catatan`, `saldo`) VALUES\n  (1, 'O''Brien', TRUE, NULL, 12.5),\n  (2, 'a\\\\b', FALSE, 'x,\"y\"', 0);\n");
eq('SQL postgres', toSqlInsert('users', g, 'postgres').split('\n').slice(0, 2), ['INSERT INTO "users" ("id", "nama", "aktif", "catatan", "saldo") VALUES', "  (1, 'O''Brien', TRUE, NULL, 12.5),"]);
eq('SQL sqlite boolean 1/0 & backslash apa adanya', toSqlInsert('users', g, 'sqlite').split('\n').slice(1, 3), ["  (1, 'O''Brien', 1, NULL, 12.5),", "  (2, 'a\\b', 0, 'x,\"y\"', 0);"]);
eq('SQL dipecah per batch', toSqlInsert('t', { names: ['a'], rows: Array.from({ length: 5 }, (_, i) => [i]) }, 'mysql', 2).split('INSERT').length - 1, 3);
eq('CSV', toCsvRows(g), 'id,nama,aktif,catatan,saldo\r\n1,O\'Brien,true,,12.5\r\n2,a\\b,false,"x,""y""",0\r\n');
eq('JSON', JSON.parse(render('t', g, 'json', 'mysql').code)[0], { id: 1, nama: "O'Brien", aktif: true, catatan: null, saldo: 12.5 });
const lv = toLaravel('order_items', g);
eq('Laravel kelas & baris', [lv.includes('class OrderItemsSeeder extends Seeder'), lv.includes("DB::table('order_items')->insert(["), lv.includes("['id' => 1, 'nama' => 'O\\'Brien', 'aktif' => true, 'catatan' => null, 'saldo' => 12.5],"), lv.includes("'nama' => 'a\\\\b'")], [true, true, true, true]);
eq('Laravel dipecah per chunk', toLaravel('t', { names: ['a'], rows: Array.from({ length: 5 }, (_, i) => [i]) }, 2).split('DB::table').length - 1, 3);
eq('studly', [studly('order_items'), studly('users')], ['OrderItems', 'Users']);
eq('nama berkas', [render('users', g, 'sql', 'mysql').filename, render('order_items', g, 'laravel', 'mysql').filename, render('x', g, 'csv', 'mysql').filename], ['users.sql', 'OrderItemsSeeder.php', 'x.csv']);
// preset valid
for (const [k, p] of Object.entries(PRESETS)) eq(`preset ${k} valid`, [validate(p.table, p.make(), 10), generate(p.table, p.make(), 10, 's').rows.length], [[], 10]);
eq('semua tipe dapat dibangkitkan', (() => { const types = ['autoinc', 'uuid', 'fullname', 'firstname', 'lastname', 'email', 'username', 'phone', 'address', 'city', 'province', 'postal', 'company', 'job', 'sentence', 'paragraph', 'int', 'decimal', 'price', 'bool', 'date', 'datetime', 'timestamp', 'pick', 'pattern', 'constant', 'url', 'ip', 'color', 'null'] as const; const gg = generate('t', types.map((t) => C(t, `c_${t}`)), 20, 's'); return [gg.names.length, gg.rows.length, gg.rows.every((r) => r.length === types.length)]; })(), [30, 20, true]);
finish();
