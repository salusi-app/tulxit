import { eq } from './check-util';
import { minifyCss, minifyHtml, minifySql } from './lib/code';
import { cleanText, defaultClean, transform, analyze, identCase } from './lib/text';

export function codeTests() {
  eq('css dasar', minifyCss('a { color : red ; margin: 0 auto; }'), 'a{color:red;margin:0 auto}');
  eq('css kombinator', minifyCss('a > b + c ~ d, e :hover { x: y }'), 'a>b+c~d,e :hover{x:y}');
  eq('css calc', minifyCss('.x { width: calc(100% - 10px); height: calc( 1px + 2px ) }'), '.x{width:calc(100% - 10px);height:calc(1px + 2px)}');
  eq('css komentar', minifyCss('/* hai */ a{b:c} /* x */'), 'a{b:c}');
  eq('css string', minifyCss('a::after{content:" a  b ";}'), 'a::after{content:" a  b "}');
  eq('css media', minifyCss('@media (min-width: 600px) and (max-width: 900px) { a { b: c } }'), '@media (min-width:600px) and (max-width:900px){a{b:c}}');
  eq('css kosong', minifyCss('a{ }'), 'a{}');
  eq('css font', minifyCss('a{font: 12px/1.5 "Helvetica Neue", Arial}'), 'a{font:12px/1.5 "Helvetica Neue",Arial}');
  eq('css url', minifyCss('a{background:url( "a b.png" ) no-repeat}'), 'a{background:url("a b.png") no-repeat}');

  eq('sql', minifySql("SELECT  a , b -- c\nFROM t /* x */ WHERE n = 'a  b' ;"), "SELECT a,b FROM t WHERE n = 'a  b';");
  eq('sql string kutip ganda', minifySql("SELECT 'it''s  ok' , \"A  B\"  FROM t"), "SELECT 'it''s  ok',\"A  B\" FROM t");
  eq('sql hint dipertahankan', minifySql('SELECT /*+ INDEX(t i) */ a FROM t'), 'SELECT /*+ INDEX(t i) */ a FROM t');
  eq('sql kurung', minifySql('INSERT INTO t ( a , b ) VALUES ( 1 , 2 )'), 'INSERT INTO t (a,b) VALUES (1,2)');
  eq('sql -- dalam string', minifySql("SELECT '-- bukan komentar' -- komentar\n, x"), "SELECT '-- bukan komentar',x");

  eq('html', minifyHtml('<div>\n  <p>Halo   dunia</p>\n  <b>a</b> <i>b</i>\n</div>\n<!-- c -->'), '<div><p>Halo dunia</p><b>a</b> <i>b</i></div>');
  eq('html pre', minifyHtml('<div>\n<pre>  a\n  b </pre>\n</div>'), '<div><pre>  a\n  b </pre></div>');
  eq('html atribut', minifyHtml('<a   href="x  y"   class=\'k\'  >t</a>'), '<a href="x  y" class=\'k\'>t</a>');
  eq('html script', minifyHtml('<script>\n  var a = 1;\n</script>\n<style>\n a { b : c }\n</style>'), '<script>var a = 1;</script><style>a{b:c}</style>');
  eq('html komentar kondisional', minifyHtml('<!--[if IE]><p>ie</p><![endif]--><p>x</p>'), '<!--[if IE]><p>ie</p><![endif]--><p>x</p>');
  eq('html self closing', minifyHtml('<br  />\n<img src="a" />'), '<br/><img src="a"/>');
}

export function textTests() {
  const c = (s: string, o: Partial<typeof defaultClean>) => cleanText(s, { ...defaultClean, ...o });
  eq('clean spasi ganda', c('a   b \t c', {}), 'a b c');
  eq('clean trim baris', c('  a  \n  b ', {}), 'a\nb');
  eq('clean invisible', c('a\u200Bb\uFEFFc\u0007', {}), 'abc');
  eq('clean baris kosong', c('a\n\n  \nb', { blankLines: true }), 'a\nb');
  eq('clean duplikat', c('a\nb\na\nc\nb', { dupLines: true }), 'a\nb\nc');
  eq('clean diakritik', c('Café Ñandú São Paulo', { diacritics: true }), 'Cafe Nandu Sao Paulo');
  eq('clean non-ascii', c('abc é 日本 ✓ d', { nonAscii: true }), 'abc d');
  eq('clean spesial', c('Halo, dunia! #1 (ok) a-b_c', { special: true }), 'Halo, dunia 1 ok a-b_c');
  eq('clean spesial keep kosong', c('a.b,c!', { special: true, keep: '' }), 'abc');
  eq('clean crlf', c('a\r\nb', {}), 'a\nb');

  eq('sort', transform('b\nC\na', 'sort-asc'), 'a\nb\nC');
  eq('sort desc', transform('b\nC\na', 'sort-desc'), 'C\nb\na');
  eq('sort angka', transform('10\n9\n100\n1.5', 'sort-num'), '1.5\n9\n10\n100');
  eq('sort panjang', transform('ccc\na\nbb', 'sort-len'), 'a\nbb\nccc');
  eq('balik', transform('1\n2\n3', 'reverse'), '3\n2\n1');
  eq('acak tetap isi sama', transform('1\n2\n3\n4', 'shuffle').split('\n').sort().join(','), '1,2,3,4');
  eq('upper/lower', [transform('aB', 'upper'), transform('aB', 'lower')], ['AB', 'ab']);
  eq('title', transform('halo DUNIA o\'neil café', 'title'), "Halo Dunia O'neil Café");
  eq('sentence', transform('halo dunia. apa kabar? baik!\nsip', 'sentence'), 'Halo dunia. Apa kabar? Baik!\nSip');
  eq('swap', transform('aBc', 'swap'), 'AbC');
  eq('camel', identCase.camel('hello_world-foo Bar'), 'helloWorldFooBar');
  eq('camel dari pascal', identCase.camel('HelloWorld'), 'helloWorld');
  eq('pascal', identCase.pascal('hello world_foo'), 'HelloWorldFoo');
  eq('snake', identCase.snake('helloWorldHTTPServer'), 'hello_world_http_server');
  eq('kebab', identCase.kebab('Hello World'), 'hello-world');
  eq('constant', identCase.constant('helloWorld'), 'HELLO_WORLD');
  eq('slug', identCase.slug('Café São Paulo! 2026'), 'cafe-sao-paulo-2026');
  eq('transform per baris', transform('user name\norder id', 'snake'), 'user_name\norder_id');
  eq('prefix', transform('a\nb', 'add-prefix', { text: '- ' }), '- a\n- b');
  eq('suffix', transform('a\nb', 'add-suffix', { text: ';' }), 'a;\nb;');
  eq('hapus prefix', transform('- a\nb', 'del-prefix', { text: '- ' }), 'a\nb');
  eq('hapus suffix', transform('a;\nb', 'del-suffix', { text: ';' }), 'a\nb');
  eq('join', transform('a\nb\nc', 'join', { sep: ', ' }), 'a, b, c');
  eq('join newline escape', transform('a\nb', 'join', { sep: '\\t' }), 'a\tb');
  eq('split', transform('a, b ,c', 'split', { sep: ',' }), 'a\nb\nc');

  const s = analyze('Halo dunia. Halo semua!\n\nIni paragraf kedua tentang dunia?');
  eq('stats', [s.words, s.lines, s.nonEmptyLines, s.paragraphs, s.sentences], [9, 3, 2, 2, 3]);
  eq('stats top', s.top[0], ['dunia', 2].length ? ['dunia', 2] : []);
  eq('stats bytes', analyze('é').bytes, 2);
  eq('stats kosong', analyze(''), { chars: 0, charsNoSpace: 0, words: 0, lines: 0, nonEmptyLines: 0, paragraphs: 0, sentences: 0, bytes: 0, readingMinutes: 0, top: [] });
  eq('stats emoji', analyze('a😀b').chars, 3);
}
