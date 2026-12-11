// Uji logika Formatter. Jalankan: npm run check:formatter
import { eq, throws, finish } from './check-util';
import { convertTests } from './convert.check';
import { codeTests, textTests } from './code.check';
import { escapeJsonString, unescapeJsonString, jsonPath } from './lib/json';
import { parseXml, beautifyXml, minifyXml, xmlToJs, jsToXml, XmlError } from './lib/xml';

function jsonTests() {
  eq('escape', escapeJsonString('a"b\n\tc\\'), 'a\\"b\\n\\tc\\\\');
  eq('unescape', unescapeJsonString('a\\"b\\n\\tc\\\\'), 'a"b\n\tc\\');
  eq('unescape dengan kutip', unescapeJsonString('"halo \\u00e9"'), 'halo é');
  eq('unescape newline mentah', unescapeJsonString('a\nb'), 'a\nb');
  eq('unescape kutip tak ter-escape', unescapeJsonString('say "hi"'), 'say "hi"');
  throws('unescape rusak', () => unescapeJsonString('\\u12'), /tidak valid/);
  const d = { store: { book: [{ cat: 'ref', title: 'A', price: 8.95 }, { cat: 'fic', title: 'B', price: 12.99, isbn: '1' }, { cat: 'fic', title: 'C', price: 8.99 }], bicycle: { color: 'red', price: 19.95 } }, n: [10, 20, 30, 40, 50] };
  const vals = (e: string) => jsonPath(d, e).map((m) => m.value);
  eq('root', vals('$').length, 1);
  eq('child', vals('$.store.bicycle.color'), ['red']);
  eq('bracket', vals("$['store']['bicycle']['color']"), ['red']);
  eq('index', vals('$.store.book[0].title'), ['A']);
  eq('index negatif', vals('$.store.book[-1].title'), ['C']);
  eq('wildcard', vals('$.store.book[*].title'), ['A', 'B', 'C']);
  eq('descendant', vals('$..price'), [8.95, 12.99, 8.99, 19.95]);
  eq('union', vals('$.n[0,2]'), [10, 30]);
  eq('slice', vals('$.n[1:3]'), [20, 30]);
  eq('slice awal', vals('$.n[:2]'), [10, 20]);
  eq('slice negatif', vals('$.n[-2:]'), [40, 50]);
  eq('slice step', vals('$.n[::2]'), [10, 30, 50]);
  eq('slice mundur', vals('$.n[::-1]'), [50, 40, 30, 20, 10]);
  eq('filter angka', vals('$.store.book[?(@.price < 9)].title'), ['A', 'C']);
  eq('filter string', vals("$.store.book[?(@.cat == 'fic')].title"), ['B', 'C']);
  eq('filter &&', vals("$.store.book[?(@.cat == 'fic' && @.price < 10)].title"), ['C']);
  eq('filter ||', vals("$.store.book[?(@.price > 12 || @.cat == 'ref')].title"), ['A', 'B']);
  eq('filter eksistensi', vals('$.store.book[?(@.isbn)].title'), ['B']);
  eq('filter negasi', vals('$.store.book[?(!@.isbn)].title'), ['A', 'C']);
  eq('filter kurung', vals("$.store.book[?((@.price > 9) && (@.cat != 'ref'))].title"), ['B']);
  eq('path hasil', jsonPath(d, '$.store.book[1].title')[0].path, "$['store']['book'][1]['title']");
  eq('length', vals('$.store.book[?(@.title.length == 1)].price').length, 3);
  eq('tak ada hasil', vals('$.tidakada'), []);
  throws('tanpa $', () => jsonPath(d, 'store'), /diawali/);
  throws('kurung tak ditutup', () => jsonPath(d, '$.n[0'), /tidak valid/);
}

function xmlTests() {
  const src = '<?xml version="1.0"?>\n<!-- c -->\n<root a="1" b=\'x"y\'><item id="1">Satu</item><item id="2"/><empty></empty><grp><n>1</n><n>2</n></grp></root>';
  const beauty = beautifyXml(parseXml(src), '  ');
  eq('beautify', beauty, '<?xml version="1.0"?>\n<!-- c -->\n<root a="1" b="x&quot;y">\n  <item id="1">Satu</item>\n  <item id="2"/>\n  <empty/>\n  <grp>\n    <n>1</n>\n    <n>2</n>\n  </grp>\n</root>');
  eq('cdata', beautifyXml(parseXml('<a><![CDATA[x < y]]></a>'), '  '), '<a><![CDATA[x < y]]></a>');
  eq('minify', minifyXml(parseXml(beauty)), '<?xml version="1.0"?><root a="1" b="x&quot;y"><item id="1">Satu</item><item id="2"/><empty/><grp><n>1</n><n>2</n></grp></root>');
  eq('beautify tab', beautifyXml(parseXml('<a><b>x</b></a>'), '\t'), '<a>\n\t<b>x</b>\n</a>');
  eq('mixed content utuh', beautifyXml(parseXml('<p>Halo <b>dunia</b> ok</p>'), '  '), '<p>Halo <b>dunia</b> ok</p>');
  eq('teks dipangkas', beautifyXml(parseXml('<a>\n   hai  \n</a>'), '  '), '<a>hai</a>');
  eq('idempoten', beautifyXml(parseXml(beauty), '  '), beauty);
  const E = (s: string): [number, number, string] | null => { try { parseXml(s); return null; } catch (e) { return e instanceof XmlError ? [e.line, e.col, e.message.replace(/ \(baris \d+, kolom \d+\)$/, '')] : null; } };
  eq('tag tidak cocok', E('<a>\n<b></c>\n</a>'), [2, 4, 'Tag penutup </c> tidak cocok dengan <b> yang dibuka di baris 2']);
  eq('belum ditutup', E('<a>\n<b>')?.[2], 'Tag <b> yang dibuka di baris 2 belum ditutup');
  eq('atribut tanpa kutip', E('<a x=1/>')?.[2], 'Nilai atribut "x" harus dalam tanda kutip');
  eq('atribut tanpa nilai', E('<a x/>')?.[2], 'Atribut "x" harus punya nilai (x="...")');
  eq('atribut ganda', E('<a x="1" x="2"/>')?.[2], 'Atribut "x" muncul dua kali');
  eq('dua root', E('<a/><b/>')?.[2], 'Dokumen XML hanya boleh punya satu elemen root');
  eq('ampersand liar', E('<a>R&D</a>')?.[2], 'Karakter "&" harus ditulis &amp; (atau entity yang valid)');
  eq('teks di luar root', E('halo<a/>')?.[2], 'Teks di luar elemen root');
  eq('komentar terbuka', E('<a><!-- x</a>')?.[2], 'Komentar belum ditutup dengan -->');
  eq('tag penutup yatim', E('</a>')?.[2], 'Tag penutup </a> tanpa tag pembuka');
  eq('kosong', E('')?.[2], 'Tidak ada elemen root');
  eq('valid dengan entity', E('<a>R&amp;D &#169; &lt;</a>'), null);
  // XML -> JS
  eq('xml->js', xmlToJs(parseXml('<lib name="A"><book id="1"><t>X</t></book><book id="2"><t>Y</t></book><note>hi</note><e/></lib>')), { lib: { '@name': 'A', book: [{ '@id': '1', t: 'X' }, { '@id': '2', t: 'Y' }], note: 'hi', e: '' } });
  eq('xml->js tiga elemen sama', (xmlToJs(parseXml('<l><b>1</b><b>2</b><b>3</b></l>')) as any).l.b, ['1', '2', '3']);
  eq('xml->js tipe', xmlToJs(parseXml('<a><n>12</n><f>1.5</f><b>true</b><z>007</z></a>'), true), { a: { n: 12, f: 1.5, b: true, z: '007' } });
  eq('xml->js teks+atribut', xmlToJs(parseXml('<a k="v">teks</a>')), { a: { '@k': 'v', '#text': 'teks' } });
  eq('xml->js entity', xmlToJs(parseXml('<a>R&amp;D &lt;x&gt;</a>')), { a: 'R&D <x>' });
  // JS -> XML
  const x = (v: unknown) => beautifyXml(jsToXml(v), '  ');
  eq('js->xml', x({ lib: { '@name': 'A', book: [{ t: 'X' }, { t: 'Y' }], n: 5, z: null } }), '<lib name="A">\n  <book>\n    <t>X</t>\n  </book>\n  <book>\n    <t>Y</t>\n  </book>\n  <n>5</n>\n  <z/>\n</lib>');
  eq('js->xml tanpa root', x({ a: 1, b: 2 }), '<root>\n  <a>1</a>\n  <b>2</b>\n</root>');
  eq('js->xml array', x([1, 2]), '<root>\n  <item>1</item>\n  <item>2</item>\n</root>');
  eq('js->xml escape', x({ a: 'R&D <x> "q"' }), '<a>R&amp;D &lt;x&gt; "q"</a>');
  eq('js->xml nama aneh', x({ r: { '1 a': 1 } }), '<r>\n  <_1_a>1</_1_a>\n</r>');
  eq('js->xml atribut escape', x({ a: { '@t': 'x"y' } }), '<a t="x&quot;y"/>');
  eq('js->xml teks+atribut', x({ a: { '@k': 'v', '#text': 'hi' } }), '<a k="v">hi</a>');
  eq('roundtrip', xmlToJs(parseXml(x({ lib: { '@name': 'A', book: [{ t: 'X' }, { t: 'Y' }] } }))), { lib: { '@name': 'A', book: [{ t: 'X' }, { t: 'Y' }] } });
}

(async () => {
  jsonTests();
  xmlTests();
  await convertTests();
  codeTests();
  textTests();
  finish();
})();
