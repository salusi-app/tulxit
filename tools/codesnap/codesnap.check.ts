// Uji Codesnap (highlighter, deteksi bahasa, renderer). Jalankan: npm run check:codesnap (butuh python3 untuk uji XML)
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { eq, finish } from '../formatter/check-util';
import { LANGS, detectLang, resolveLang, tokenize } from './lib/highlight';
import { DEFAULTS, MAX_COLS, MAX_LINES, cellWidth, mix, normalizeOpts, parseLines, renderSnap } from './lib/render';
import { THEMES, BACKGROUNDS } from './lib/themes';

const kinds = (code: string, lang: string) => tokenize(code, lang).flat().filter((t) => t.t !== 'text' && t.t !== 'punct' && t.t !== 'op').map((t) => `${t.t}:${t.s}`);
const join = (code: string, lang: string) => tokenize(code, lang).map((l) => l.map((t) => t.s).join('')).join('\n');

// --- tokenizer: tidak ada karakter yang hilang/bertambah, semua bahasa
const SAMPLES: Record<string, string> = {
  javascript: 'const a = `x ${1}`; // c\nfunction f(x) { return x ?? 0x1F; }\n/* b\nc */ class A extends B {}',
  typescript: 'interface A { n: number }\nconst x: string = "a\\"b"; type T = A | null;',
  json: '{"a": [1, 2.5e3, true, null], "b": {"c": "d"}}',
  python: '@dec\ndef f(self, x: int = 3) -> None:\n    """doc\n    more"""\n    return f"a{x}"  # c',
  java: '@Override public static void main(String[] a) { System.out.println("x"); }',
  kotlin: 'fun main() { val x = """raw\nlines"""; println(x) }',
  csharp: 'using System; namespace A { class B { string s = $"x{1}"; } }',
  go: 'package main\nfunc main() { x := `raw\nstr`; fmt.Println(x) }',
  rust: "fn main<'a>(x: &'a str) { let c = 'z'; println!(\"{}\", x); }",
  c: '#include <stdio.h>\nint main(void) { printf("hi\\n"); return 0; }',
  cpp: '#include <vector>\ntemplate <typename T> class A { std::vector<T> v; };',
  php: '<?php $a = 1; echo "x"; ?>',
  ruby: 'class A\n  def f(x) = :sym\n  @iv = "s"\nend',
  sql: "SELECT a, count(*) FROM t WHERE x = 'it''s' -- c\nGROUP BY a;",
  bash: '#!/bin/bash\nif [ -f "$1" ]; then echo ${HOME} -n; fi # c',
  yaml: '# c\nname: app\nlist:\n  - a: 1\n  - "q"\nflag: true',
  html: '<!DOCTYPE html>\n<div class="a" id=\'b\'>x &amp; y</div><!-- c -->',
  css: '/* c */\n.a:hover, #b { color: #fff; margin: -1.5px 2em; background: url(x) !important; }\n@media (min-width: 1px) {}',
  plain: 'apa saja\n\ttab',
};
for (const l of LANGS) {
  const s = SAMPLES[l.id]; if (!s) { eq(`sampel ada untuk ${l.id}`, false, true); continue; }
  eq(`tokenize ${l.id}: teks terjaga utuh`, join(s, l.id), s);
}
eq('CRLF dinormalkan', join('a\r\nb', 'javascript'), 'a\nb');
eq('emoji/unicode utuh', join('const s = "é😀"; // 日本語', 'javascript'), 'const s = "é😀"; // 日本語');

// --- token penting
eq('js: keyword, string, komentar, angka, fn', kinds('const a = f("x", 0x1F); // hai', 'javascript'), ['keyword:const', 'fn:f', 'string:"x"', 'number:0x1F', 'comment:// hai']);
eq('js: template literal multi-baris dipecah per baris tetap bertipe string', tokenize('`a\nb`', 'javascript').map((l) => l.map((t) => t.t)), [['string'], ['string']]);
eq('js: komentar blok melewati baris', tokenize('/* a\nb */ x', 'javascript').map((l) => l[0].t), ['comment', 'comment']);
eq('js: string tak tertutup berhenti di akhir baris', tokenize('"abc\nx', 'javascript').map((l) => l[0].t), ['string', 'text']);
eq('js: kata kunci di dalam identifier bukan keyword', kinds('constant iffy', 'javascript'), []);
eq('json: key vs string', kinds('{"k": "v", "n": 1.5}', 'json'), ['prop:"k"', 'string:"v"', 'prop:"n"', 'number:1.5']);
eq('python: dekorator, triple string, f-string', kinds('@app.route\nx = f"a"\ns = """m\nn"""', 'python').slice(0, 3), ['fn:@app.route', 'string:f"a"', 'string:"""m']);
eq('sql: huruf kecil + string dengan \'\'', kinds("select 'it''s' from t", 'sql'), ['keyword:select', "string:'it''s'", 'keyword:from']);
eq('bash: variabel dan flag', kinds('ls -la $HOME', 'bash'), ['fn:ls', 'prop: -la', 'var:$HOME']);
eq('yaml: key vs url', kinds('url: http://x.y/z\nk: v', 'yaml'), ['prop:url', 'prop:k']);
eq('html: tag, atribut, string', kinds('<a href="x">t</a>', 'html'), ['tag:<a', 'prop:href', 'string:"x"', 'tag:>', 'tag:</a>']);
eq('css: properti vs selektor pseudo', kinds('a:hover { color: red; }', 'css'), ['prop:color']);
eq('c: direktif preprosesor hanya di awal baris', kinds('#include <a.h>\nint x;', 'c').slice(0, 2), ['keyword:#include', 'string:<a.h>']);
eq('rust: lifetime dan makro', kinds("fn f<'a>() { println!(\"x\") }", 'rust').filter((x) => /type:'|fn:println/.test(x)), ["type:'a", 'fn:println!']);
eq('tidak hang pada input patologis', (() => { const t0 = Date.now(); tokenize('"' + 'a\\'.repeat(20000) + '\n' + '/*'.repeat(5000) + '<'.repeat(5000), 'javascript'); tokenize('<' + 'a="'.repeat(5000), 'html'); return Date.now() - t0 < 3000; })(), true);
eq('alias bahasa', ['js', 'TS', 'py', 'yml', 'xml', 'c++', 'zzz'].map((x) => resolveLang(x).id), ['javascript', 'typescript', 'python', 'yaml', 'html', 'cpp', 'plain']);

// --- deteksi bahasa
const D: [string, string][] = [
  ['{"a": [1,2], "b": null}', 'json'], ['def f(x):\n    return x\nprint(f(1))', 'python'], ['const x = require("a");\nconsole.log(x)', 'javascript'],
  ['interface A { n: number }\nconst x: string = "a";', 'typescript'], ['public class A { public static void main(String[] a) { System.out.println(1); } }', 'java'],
  ['package main\nfunc main() { x := 1; fmt.Println(x) }', 'go'], ['fn main() { let mut x = 1; println!("{}", x); }', 'rust'],
  ['#include <stdio.h>\nint main() { printf("x"); }', 'c'], ['#include <iostream>\nint main() { std::cout << 1; }', 'cpp'], ['<?php echo $a; ?>', 'php'],
  ['SELECT id, name FROM users WHERE id = 1;', 'sql'], ['#!/bin/bash\necho "hi" && cd /tmp', 'bash'], ['<!DOCTYPE html><html><body><div>x</div></body></html>', 'html'],
  ['.a { color: red; margin: 0; }', 'css'], ['name: app\nversion: 1\nlist:\n  - a', 'yaml'], ['using System;\nConsole.WriteLine(1);', 'csharp'], ['fun main() { val x = 1; println(x) }', 'kotlin'],
  ['halo dunia, ini bukan kode', 'plain'], ['', 'plain'],
];
for (const [c, l] of D) eq(`detect ${l}: ${c.slice(0, 22).replace(/\n/g, '⏎')}`, detectLang(c), l);

// --- opsi dan util
eq('parseLines', [...parseLines('1, 3-5,x,9-7,,')].sort((a, b) => a - b), [1, 3, 4, 5, 7, 8, 9]);
eq('parseLines dibatasi', parseLines('1-99999999').size <= 5000, true);
eq('cellWidth', ['a', '日', '😀', '\u0301', '\u200d'].map(cellWidth), [1, 2, 2, 0, 0]);
eq('mix', [mix('#000000', '#ffffff', 0.5), mix('#102030', '#102030', 0.3)], ['#808080', '#102030']);
eq('normalizeOpts: sampah -> default', normalizeOpts({ theme: 'x', padding: 1e9, radius: -5, fontSize: 'a', tabSize: 3, bgColor: 'red', chrome: 'x', lang: '<script>', highlight: 5, title: 'x'.repeat(500) }),
  { ...DEFAULTS, padding: 128, radius: 0, title: 'x'.repeat(80) });
eq('normalizeOpts: null/array', [normalizeOpts(null), normalizeOpts([] as unknown)], [DEFAULTS, DEFAULTS]);
eq('semua tema punya 11 warna token', THEMES.every((t) => Object.keys(t.c).length === 11 && /^#[0-9a-f]{6}$/i.test(t.bg) && Object.values(t.c).every((v) => /^#[0-9a-f]{6}$/i.test(v))), true);
eq('id tema unik, ≥12 tema, ≥18 bahasa', [new Set(THEMES.map((t) => t.id)).size === THEMES.length, THEMES.length >= 12, LANGS.length >= 18], [true, true, true]);

// --- renderer
const code = SAMPLES.javascript; const bad = /NaN|Infinity|undefined|\[object/;
const variants = [
  {}, { chrome: 'windows', title: 'a.js', lineNumbers: true, highlight: '1,3' }, { chrome: 'none', bgKind: 'transparent', shadow: false }, { bgKind: 'solid', bgColor: '#112233', padding: 0, radius: 0 },
  { lineNumbers: true, startLine: 98, tabSize: 8, fontSize: 28 }, ...THEMES.map((t) => ({ theme: t.id })), ...BACKGROUNDS.map((b) => ({ bgPreset: b.id })),
];
const svgs: string[] = [];
for (const v of variants) { const r = renderSnap(code + '\n\tindent\t"日本語😀"', v as never); svgs.push(r.svg); eq(`svg ${JSON.stringify(v).slice(0, 50)}: sehat`, [bad.test(r.svg), /^<svg[\s\S]*<\/svg>$/.test(r.svg)], [false, true]); }
writeFileSync('/tmp/codesnap-svgs.json', JSON.stringify(svgs));
try { execFileSync('python3', ['-c', 'import json,xml.dom.minidom as m\nfor s in json.load(open("/tmp/codesnap-svgs.json")): m.parseString(s)']); eq('semua SVG XML well-formed', true, true); } catch (e) { eq('semua SVG XML well-formed', String(e).slice(0, 200), true); }
{
  const r = renderSnap('<script>alert(1)</script> & "q"\u0001', { title: '<img onerror=x>', lang: 'plain' });
  eq('input berbahaya ter-escape', [/<script/i.test(r.svg), /<img/i.test(r.svg), /[\u0000-\u0008]/.test(r.svg), r.svg.includes('&lt;script&gt;')], [false, false, false, true]);
  writeFileSync('/tmp/codesnap-inj.json', JSON.stringify([r.svg]));
  try { execFileSync('python3', ['-c', 'import json,xml.dom.minidom as m\nm.parseString(json.load(open("/tmp/codesnap-inj.json"))[0])']); eq('SVG injeksi well-formed', true, true); } catch (e) { eq('SVG injeksi well-formed', String(e).slice(0, 200), true); }
}
{
  const w = (s: string) => Number(/width="(\d+)"/.exec(s)![1]), h = (s: string) => Number(/height="(\d+)"/.exec(s)![1]);
  const a = renderSnap('x', { padding: 0 }).svg, b = renderSnap('x\ny\nz', { padding: 0 }).svg;
  eq('baris bertambah -> tinggi bertambah', h(b) > h(a), true);
  eq('padding menambah ukuran 2x', [w(renderSnap('x', { padding: 40 }).svg) - w(a), h(renderSnap('x', { padding: 40 }).svg) - h(a)], [80, 80]);
  eq('baris panjang melebarkan', w(renderSnap('x'.repeat(100), { padding: 0 }).svg) > w(a) + 400, true);
  eq('chrome none lebih pendek 40px', h(a) - h(renderSnap('x', { padding: 0, chrome: 'none' }).svg), 40);
  eq('nomor baris melebarkan', w(renderSnap('x'.repeat(60), { padding: 0, lineNumbers: true }).svg) > w(renderSnap('x'.repeat(60), { padding: 0 }).svg), true);
  eq('transparan: tanpa latar; gradien/solid ada', [renderSnap('x', { bgKind: 'transparent' }).svg.includes('cs-bg'), renderSnap('x', { bgKind: 'gradient' }).svg.includes('url(#cs-bg)'), renderSnap('x', { bgKind: 'solid', bgColor: '#123456' }).svg.includes('fill="#123456"')], [false, true, true]);
  eq('shadow off: tanpa filter', /filter=/.test(renderSnap('x', { shadow: false }).svg), false);
  eq('highlight baris menambah rect', (renderSnap('a\nb', { highlight: '2' }).svg.match(/<rect/g) ?? []).length, (renderSnap('a\nb', { highlight: '' }).svg.match(/<rect/g) ?? []).length + 2);
  eq('tab diekspansi (tanpa karakter tab)', /\t/.test(renderSnap('\tx', {}).svg), false);
  eq('kode kosong tidak error', renderSnap('', {}).lines, 1);
  eq('batas baris', (() => { try { renderSnap('x\n'.repeat(MAX_LINES + 5)); return 'tidak error'; } catch (e) { return /Terlalu banyak baris/.test(String(e)); } })(), true);
  eq('batas kolom', (() => { try { renderSnap('x'.repeat(MAX_COLS + 1)); return 'tidak error'; } catch (e) { return /Baris terlalu panjang/.test(String(e)); } })(), true);
  eq('lang auto terdeteksi dan dilaporkan', renderSnap('SELECT 1 FROM t WHERE a = 2;').lang, 'sql');
}
finish();
