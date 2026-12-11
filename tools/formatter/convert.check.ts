import { eq, throws } from './check-util';
import { convert, parseCsv, csvToValue, valueToCsv, parseProperties, stringifyProperties, parseAs, detectDelimiter, parseYaml } from './lib/convert';

export async function convertTests() {
  const o = { infer: true, indent: 2 as const };
  // CSV
  eq('csv dasar', parseCsv('a,b\n1,2\n', ','), [['a', 'b'], ['1', '2']]);
  eq('csv kutip', parseCsv('a,b\n"x,1","he said ""hi"""\r\n"l1\nl2",z', ','), [['a', 'b'], ['x,1', 'he said "hi"'], ['l1\nl2', 'z']]);
  eq('csv kosong akhir', parseCsv('a,b\n1,', ','), [['a', 'b'], ['1', '']]);
  throws('csv kutip terbuka', () => parseCsv('a\n"x', ','), /belum ditutup/);
  eq('csv delimiter', [detectDelimiter('a;b;c'), detectDelimiter('a\tb'), detectDelimiter('a|b'), detectDelimiter('abc')], [';', '\t', '|', ',']);
  eq('csv->obj', csvToValue([['n', 'v', 'n'], ['1', 'true', 'x'], ['007', '', 'y']], true), [{ n: 1, v: true, n_2: 'x' }, { n: '007', v: '', n_2: 'y' }]);
  eq('obj->csv', valueToCsv([{ a: 1, b: { c: 'x,y' } }, { a: 2, d: [1, 2] }], ','), 'a,b.c,d\n1,"x,y",\n2,,"[1,2]"');
  eq('arrays->csv', valueToCsv([[1, 'a'], [2, 'b']], ';'), '1;a\n2;b');
  // Properties
  eq('props parse', parseProperties('# komentar\nserver.port=8080\nserver.host : localhost\napp.name My App\nlist[0]=a\nlist[1]=b\nlong=satu\\\n   dua\nuni=\\u00e9\nk\\ ey=v', true),
    { server: { port: 8080, host: 'localhost' }, app: { name: 'My App' }, list: ['a', 'b'], long: 'satudua', uni: 'é', 'k ey': 'v' });
  eq('props konflik', parseProperties('a=1\na.b=2', false), { a: '1', 'a.b': '2' });
  eq('props stringify', stringifyProperties({ server: { port: 8080 }, list: ['a', 'b'], s: 'x=y', n: null }), 'server.port=8080\nlist[0]=a\nlist[1]=b\ns=x=y\nn=');
  eq('props roundtrip', parseProperties(stringifyProperties({ a: { b: 'c d', e: ['1', '2'] }, 'k y': 'v\nw' }), false), { a: { b: 'c d', e: ['1', '2'] }, 'k y': 'v\nw' });
  // YAML
  eq('yaml parse', await parseYaml('a: 1\nb:\n  - x\n  - y\n'), { a: 1, b: ['x', 'y'] });
  let ye = '';
  try { await parseYaml('a: [1, 2\nb: 3'); } catch (e) { ye = String(e); }
  eq('yaml error punya baris', /baris|line/.test(ye), true);
  // Matriks konversi
  const data = { app: { name: 'Tulxit', port: 8080, tags: ['a', 'b'], on: true } };
  const asJson = JSON.stringify(data);
  const y = await convert('json', 'yaml', asJson, o);
  eq('json->yaml', y, 'app:\n  name: Tulxit\n  port: 8080\n  tags:\n    - a\n    - b\n  on: true');
  eq('yaml->json', JSON.parse(await convert('yaml', 'json', y, o)), data);
  const x = await convert('json', 'xml', asJson, o);
  eq('json->xml', x, '<?xml version="1.0" encoding="UTF-8"?>\n<app>\n  <name>Tulxit</name>\n  <port>8080</port>\n  <tags>a</tags>\n  <tags>b</tags>\n  <on>true</on>\n</app>');
  eq('xml->json', JSON.parse(await convert('xml', 'json', x, o)), data);
  const p = await convert('json', 'properties', asJson, o);
  eq('json->properties', p, 'app.name=Tulxit\napp.port=8080\napp.tags[0]=a\napp.tags[1]=b\napp.on=true');
  eq('properties->json', JSON.parse(await convert('properties', 'json', p, o)), data);
  const rows = JSON.stringify([{ id: 1, nama: 'A, B', aktif: true }, { id: 2, nama: 'C', aktif: false }]);
  const c = await convert('json', 'csv', rows, o);
  eq('json->csv', c, 'id,nama,aktif\n1,"A, B",true\n2,C,false');
  eq('csv->json', JSON.parse(await convert('csv', 'json', c, o)), JSON.parse(rows));
  eq('csv->yaml', await convert('csv', 'yaml', c, o), '- id: 1\n  nama: A, B\n  aktif: true\n- id: 2\n  nama: C\n  aktif: false');
  eq('yaml->xml->yaml', JSON.parse(await convert('yaml', 'json', await convert('xml', 'yaml', await convert('yaml', 'xml', y, o), o), o)), data);
  eq('infer mati', JSON.parse(await convert('properties', 'json', 'a=1\nb=true', { ...o, infer: false })), { a: '1', b: 'true' });
  eq('indent 4', await convert('json', 'json', '{"a":[1]}', { ...o, indent: 4 }), '{\n    "a": [\n        1\n    ]\n}');
  eq('indent tab', await convert('json', 'json', '{"a":1}', { ...o, indent: 'tab' }), '{\n\t"a": 1\n}');
  let je = '';
  try { await parseAs('json', '{"a":', o); } catch (e) { je = String(e); }
  eq('json error', je.length > 0, true);
  // .env dan TOML
  eq('json->env', await convert('json', 'env', asJson, o), 'APP_NAME=Tulxit\nAPP_PORT=8080\nAPP_TAGS_0=a\nAPP_TAGS_1=b\nAPP_ON=true');
  eq('env->json nested', JSON.parse(await convert('env', 'json', 'DB__HOST=h\nDB__PORT=5432', o)), { DB: { HOST: 'h', PORT: 5432 } });
  const tm = await convert('json', 'toml', asJson, o);
  eq('json->toml', tm, '[app]\nname = "Tulxit"\nport = 8080\ntags = ["a", "b"]\non = true');
  eq('toml->json', JSON.parse(await convert('toml', 'json', tm, o)), data);
  eq('properties->toml', await convert('properties', 'toml', 'a.b=1\na.c=x', o), '[a]\nb = 1\nc = "x"');
}
