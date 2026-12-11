// Highlighter sintaks ringan tanpa dependensi (bukan Shiki/TextMate): aturan regex berurutan per bahasa, dipindai dari kiri ke kanan.
// Akurasinya pendekatan: tidak ada parser penuh (mis. literal regex JS, string multi-baris Rust, heredoc Bash tidak ditangani khusus).
export type TokType = 'comment' | 'string' | 'number' | 'keyword' | 'type' | 'fn' | 'prop' | 'tag' | 'op' | 'punct' | 'var' | 'text';
export interface Token { t: TokType; s: string }
interface Rule { t: TokType; re: RegExp }
export interface Lang { id: string; name: string; rules: Rule[] }

export const MAX_CODE_CHARS = 100_000;
const END = '(?![\\s\\S])';
const ID = '[A-Za-z_$\\u00a1-\\uffff][\\w$\\u00a1-\\uffff]*';
const R = (t: TokType, src: string, flags = 'y'): Rule => ({ t, re: new RegExp(src, flags) });
const words = (w: string, i = false) => R('keyword', `\\b(?:${w.trim().split(/\s+/).join('|')})\\b`, i ? 'yi' : 'y');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const str = (q: string, pre = '') => R('string', `${pre}${q}(?:[^${q}\\\\\\n]|\\\\.)*(?:${q}|(?=\\n|${END}))`);
const block = (a: string, b: string) => R('comment', `${esc(a)}[\\s\\S]*?(?:${esc(b)}|${END})`);
const line = (p: string) => R('comment', `${esc(p)}[^\\n]*`);
const NUM = R('number', '(?:0[xX][\\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\\d[\\d_]*\\.?[\\d_]*|\\.\\d[\\d_]*)(?:[eE][+-]?\\d+)?)[a-zA-Z]{0,3}\\b');
const FN = R('fn', `${ID}(?=\\s*\\()`);
const CAP = R('type', '\\b[A-Z][\\w$]*\\b');
const IDENT = R('text', ID);
const OP = R('op', '[+\\-*/%=<>!&|^~?:]+');
const PUNCT = R('punct', '[{}()\\[\\];,.@#\\\\]');
const consts = (w: string) => R('number', `\\b(?:${w.trim().split(/\s+/).join('|')})\\b`);
const types = (w: string) => R('type', `\\b(?:${w.trim().split(/\s+/).join('|')})\\b`);

function clike(o: { line?: string[]; block?: boolean; str?: string[]; pre?: Rule[]; kw: string; types?: string; consts?: string; tmpl?: boolean; kwi?: boolean }): Rule[] {
  const r: Rule[] = [...(o.pre ?? [])];
  (o.line ?? []).forEach((l) => r.push(line(l)));
  if (o.block !== false) r.push(block('/*', '*/'));
  if (o.tmpl) r.push(R('string', '`(?:[^`\\\\]|\\\\[\\s\\S])*(?:`|' + END + ')'));
  (o.str ?? ['"', "'"]).forEach((q) => r.push(str(q)));
  r.push(NUM, words(o.kw, o.kwi));
  if (o.consts) r.push(consts(o.consts));
  if (o.types) r.push(types(o.types));
  r.push(FN, CAP, IDENT, OP, PUNCT);
  return r;
}

const JS_KW = 'break case catch class const continue debugger default delete do else export extends finally for function if import in instanceof new return super switch this throw try typeof var let void while with yield async await of static get set from as';
const TS_KW = JS_KW + ' interface type enum implements namespace declare abstract readonly private protected public keyof is infer satisfies override';
const TS_TYPES = 'string number boolean any unknown never void object symbol bigint';

const mk = (id: string, name: string, rules: Rule[]): Lang => ({ id, name, rules });

export const LANGS: Lang[] = [
  mk('plain', 'Teks biasa', []),
  mk('javascript', 'JavaScript', clike({ line: ['//'], tmpl: true, kw: JS_KW, consts: 'true false null undefined NaN Infinity' })),
  mk('typescript', 'TypeScript', clike({ line: ['//'], tmpl: true, kw: TS_KW, consts: 'true false null undefined NaN Infinity', types: TS_TYPES })),
  mk('json', 'JSON', [R('prop', '"(?:[^"\\\\\\n]|\\\\.)*"(?=\\s*:)'), str('"'), NUM, consts('true false null'), R('punct', '[{}\\[\\],:]')]),
  mk('python', 'Python', [
    line('#'), R('string', `[rRbBfFuU]{0,2}"""[\\s\\S]*?(?:"""|${END})`), R('string', `[rRbBfFuU]{0,2}'''[\\s\\S]*?(?:'''|${END})`), str('"', '[rRbBfFuU]{0,2}'), str("'", '[rRbBfFuU]{0,2}'),
    NUM, R('fn', '@[A-Za-z_][\\w.]*'),
    words('and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case'),
    consts('True False None'), R('var', '\\b(?:self|cls)\\b'), FN, CAP, IDENT, OP, PUNCT]),
  mk('java', 'Java', clike({ line: ['//'], kw: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while var record sealed permits yield', consts: 'true false null', pre: [R('fn', '@[A-Za-z_][\\w.]*'), R('string', `"""[\\s\\S]*?(?:"""|${END})`)] })),
  mk('kotlin', 'Kotlin', clike({ line: ['//'], kw: 'as break class continue do else for fun if in interface is object package return super this throw try typealias val var when while by catch constructor finally import init abstract annotation companion const data enum final infix inline inner internal lateinit open operator out override private protected public sealed suspend tailrec vararg', consts: 'true false null', pre: [R('fn', '@[A-Za-z_][\\w.]*'), R('string', `"""[\\s\\S]*?(?:"""|${END})`)] })),
  mk('csharp', 'C#', clike({ line: ['//'], kw: 'abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw try typeof uint ulong unchecked unsafe ushort using virtual void volatile while var async await record init get set yield partial', consts: 'true false null', pre: [str('"', '[$@]{1,2}')] })),
  mk('go', 'Go', clike({ line: ['//'], tmpl: true, str: ['"', "'"], kw: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var', consts: 'true false nil iota', types: 'string int int8 int16 int32 int64 uint uint8 uint16 uint32 uint64 uintptr bool byte rune error float32 float64 complex64 complex128 any comparable' })),
  mk('rust', 'Rust', clike({ line: ['//'], str: ['"'], kw: 'as async await break const continue crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait type unsafe use where while', consts: 'true false None Some Ok Err', types: 'i8 i16 i32 i64 i128 isize u8 u16 u32 u64 u128 usize f32 f64 bool char str String Vec Option Result Box', pre: [R('string', "'(?:[^'\\\\\\n]|\\\\.)'"), R('type', "'[A-Za-z_]\\w*(?!')"), R('fn', '[A-Za-z_]\\w*!(?=[\\s(\\[{])')] })),
  mk('c', 'C', clike({ line: ['//'], kw: 'auto break case const continue default do else enum extern for goto if inline register restrict return signed sizeof static struct switch typedef union unsigned volatile while', types: 'char double float int long short void size_t uint8_t uint16_t uint32_t uint64_t int8_t int16_t int32_t int64_t bool FILE', consts: 'NULL true false', pre: [R('keyword', '^[ \\t]*#[ \\t]*[a-z]+', 'ym'), R('string', '<[\\w./]+>(?=\\s*\\n)')] })),
  mk('cpp', 'C++', clike({ line: ['//'], kw: 'alignas alignof and auto break case catch class const constexpr continue default delete do else enum explicit export extern for friend goto if inline mutable namespace new noexcept not operator or override private protected public register return sizeof static static_cast dynamic_cast reinterpret_cast const_cast struct switch template this throw try typedef typename union using virtual volatile while', types: 'char double float int long short void bool signed unsigned size_t string vector map set unique_ptr shared_ptr', consts: 'nullptr NULL true false', pre: [R('keyword', '^[ \\t]*#[ \\t]*[a-z]+', 'ym'), R('string', '<[\\w./]+>(?=\\s*\\n)')] })),
  mk('php', 'PHP', clike({ line: ['//', '#'], kw: 'abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty enddeclare endfor endforeach endif endswitch endwhile extends final finally fn for foreach function global if implements include include_once instanceof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while yield', consts: 'true false null TRUE FALSE NULL', pre: [R('tag', '<\\?(?:php|=)?|\\?>'), R('var', '\\$[A-Za-z_]\\w*')] })),
  mk('ruby', 'Ruby', [line('#'), str('"'), str("'"), NUM, R('var', '@{1,2}[A-Za-z_]\\w*'), R('prop', ':[A-Za-z_]\\w*[?!]?'),
    words('alias and begin break case class def do else elsif end ensure for if in module next not or redo rescue retry return self super then undef unless until when while yield'), consts('true false nil'), FN, CAP, IDENT, OP, PUNCT]),
  mk('sql', 'SQL', [line('--'), block('/*', '*/'), R('string', `'(?:[^']|'')*(?:'|${END})`), R('prop', '"[^"\\n]*"|`[^`\\n]*`'), NUM,
    words('select from where and or not in is null as join left right inner outer full cross on group by order having limit offset insert into values update set delete create table alter drop index view primary key foreign references default unique check constraint distinct union all case when then else end exists between like ilike asc desc with returning begin commit rollback truncate if cascade over partition using natural add column', true),
    R('type', '\\b(?:int|integer|bigint|smallint|varchar|char|text|boolean|bool|date|timestamp|timestamptz|numeric|decimal|float|double|real|serial|json|jsonb|uuid)\\b', 'yi'), FN, IDENT, OP, PUNCT]),
  mk('bash', 'Bash', [R('comment', '#[^\\n]*'), R('string', '"(?:[^"\\\\]|\\\\[\\s\\S])*(?:"|' + END + ')'), R('string', `'[^']*(?:'|${END})`), R('var', '\\$\\{[^}\\n]*\\}|\\$[A-Za-z_]\\w*|\\$[0-9@#?*!$-]'),
    R('prop', '[ \\t]-{1,2}[A-Za-z][\\w-]*'), NUM,
    words('if then else elif fi for while until do done case esac in function select time return exit break continue local export readonly declare unset shift source alias'),
    R('fn', '\\b(?:echo|printf|cd|ls|cat|grep|sed|awk|curl|git|npm|npx|docker|sudo|rm|cp|mv|mkdir|chmod|chown|tar|ssh|scp|kill|ps|find|xargs|pwd|read|test|eval|exec|set|trap|apt|pip|python3?|node|make)\\b'), IDENT, OP, PUNCT]),
  mk('yaml', 'YAML', [line('#'), R('prop', '[^\\s:#\'"\\-\\[\\]{},][^:#\\n]*?(?=:(?:[ \\t]|\\n|' + END + '))'), R('prop', `"[^"\\n]*"(?=\\s*:)`), str('"'), str("'"), NUM,
    R('keyword', '\\b(?:true|false|null|yes|no|on|off)\\b', 'yi'), R('var', '[&*][\\w-]+'), R('punct', '---|\\.\\.\\.|-(?=\\s)|[:\\[\\]{},|>]'), IDENT, OP]),
  mk('html', 'HTML / XML', [R('comment', `<!--[\\s\\S]*?(?:-->|${END})`), R('keyword', '<![A-Za-z][^>]*>|<\\?[\\s\\S]*?\\?>'), R('tag', '</?[A-Za-z][\\w:.-]*'), R('tag', '/?>'),
    R('prop', '[A-Za-z_:@#.][\\w:.-]*(?=\\s*=)'), R('string', `"[^"]*(?:"|${END})`), R('string', `'[^']*(?:'|${END})`), R('number', '&[#\\w]+;'), R('op', '=')]),
  mk('css', 'CSS', [block('/*', '*/'), str('"'), str("'"), R('prop', '-{0,2}[A-Za-z][\\w-]*(?=\\s*:\\s*[^;{}\\n]*[;}])'), R('keyword', '@[\\w-]+|!important'), R('number', '#[0-9a-fA-F]{3,8}\\b'),
    R('number', '-?(?:\\d*\\.)?\\d+(?:%|[a-zA-Z]{1,4})?'), R('type', '[.#][A-Za-z_-][\\w-]*'), R('fn', '[\\w-]+(?=\\()'), R('punct', '[{}();:,>+~\\[\\]=*]')]),
];

const ALIASES: Record<string, string> = { js: 'javascript', jsx: 'javascript', mjs: 'javascript', ts: 'typescript', tsx: 'typescript', py: 'python', rb: 'ruby', sh: 'bash', shell: 'bash', zsh: 'bash', yml: 'yaml', xml: 'html', svg: 'html', htm: 'html', cs: 'csharp', kt: 'kotlin', rs: 'rust', golang: 'go', 'c++': 'cpp', cc: 'cpp', h: 'c', text: 'plain', txt: 'plain', postgres: 'sql', mysql: 'sql' };
const byId = new Map(LANGS.map((l) => [l.id, l]));
export const resolveLang = (id: string): Lang => byId.get(ALIASES[id.toLowerCase()] ?? id.toLowerCase()) ?? byId.get('plain')!;

const T = (re: RegExp, w: number): [RegExp, number] => [re, w];
const SIG: Record<string, [RegExp, number][]> = {
  python: [T(/\bdef\s+\w+\s*\(.*\)\s*(->\s*\w+\s*)?:/, 3), T(/^\s*(import\s+\w+|from\s+[\w.]+\s+import)/m, 2), T(/\bself\b/, 1), T(/\bprint\(/, 1), T(/^#!.*python/, 5), T(/\belif\b|\bNone\b|\bTrue\b/, 1)],
  java: [T(/\bpublic\s+(static\s+)?(final\s+)?(class|void|int|String)\b/, 3), T(/System\.out\.print/, 3), T(/\bimport\s+java\./, 3), T(/@Override/, 2)],
  kotlin: [T(/\bfun\s+\w+/, 3), T(/\bval\s+\w+/, 2), T(/\bprintln\(/, 1), T(/\bwhen\s*[({]/, 1)],
  csharp: [T(/\busing\s+System/, 3), T(/\bnamespace\s+[\w.]+/, 2), T(/Console\.Write/, 3), T(/\bpublic\s+(static\s+)?(async\s+)?(Task|void|string|int)\b/, 1)],
  go: [T(/^package\s+\w+/m, 3), T(/\bfunc\s+(\(\w+\s+\*?\w+\)\s+)?\w+\(/, 3), T(/\w\s*:=\s*/, 2), T(/\bfmt\.\w+/, 2)],
  rust: [T(/\bfn\s+\w+/, 3), T(/\blet\s+mut\b/, 3), T(/\bprintln!/, 3), T(/\bimpl\b/, 2), T(/\buse\s+\w+::/, 2)],
  cpp: [T(/#include\s*[<"]/, 2), T(/#include\s*<[a-z_]+>/, 2), T(/\bstd::|\bcout\b|\bcin\b|\btemplate\s*</, 6), T(/\bclass\s+\w+\s*[:{]/, 1), T(/\bint\s+main\s*\(/, 2)],
  c: [T(/#include\s*[<"]/, 3), T(/\bprintf\(/, 2), T(/\bint\s+main\s*\(/, 3)],
  php: [T(/<\?php/, 5), T(/\$\w+\s*=/, 1), T(/->\w+\(/, 1)],
  ruby: [T(/^\s*end\s*$/m, 2), T(/\bputs\s/, 2), T(/\bdo\s*\|\w+\|/, 2), T(/\battr_\w+/, 2), T(/\bdef\s+\w+[?!]?\s*(\(.*\))?\s*\n/, 1)],
  sql: [T(/\bselect\b[\s\S]*\bfrom\b/i, 4), T(/\b(insert\s+into|create\s+table|update\s+\w+\s+set|delete\s+from|alter\s+table)\b/i, 4)],
  bash: [T(/^#!.*\b(ba|z)?sh\b/, 5), T(/^\s*(echo|cd|ls|sudo|apt|npm|git|docker|curl)\s/m, 2), T(/\$\{?\w+\}?/, 1), T(/\bfi\b|\bdone\b|\besac\b/, 1)],
  html: [T(/<!DOCTYPE|<html\b|<\?xml/i, 5), T(/<\/?(div|span|head|body|script|style|p|a|ul|li|h[1-6]|svg|table|input|form)\b[^>]*>/i, 3)],
  css: [T(/[.#]?[\w-]+\s*\{[^}]*:[^}]*;[^}]*\}/, 4), T(/@media|@import|@font-face/, 2)],
  javascript: [T(/\b(const|let|var)\s+\w+\s*=/, 2), T(/=>/, 1), T(/\bfunction\b/, 1), T(/console\.\w+\(/, 2), T(/\brequire\(|\bimport\s.+\sfrom\s+['"]/, 2), T(/\bexport\s+(default|const|function|class)\b/, 2)],
};
const TS_EXTRA: [RegExp, number][] = [T(/:\s*(string|number|boolean|any|unknown|void)\b/, 2), T(/\binterface\s+\w+/, 2), T(/\btype\s+\w+\s*=/, 2), T(/\bas\s+(const|string|number|any|unknown)\b/, 1), T(/<[A-Z]\w*(\[\])?>/, 1)];

/** Tebakan bahasa; 'plain' bila tidak yakin (skor < 3). */
export function detectLang(code: string): string {
  const s = code.slice(0, 20_000).trim();
  if (!s) return 'plain';
  if (/^[[{]/.test(s)) { try { JSON.parse(code); return 'json'; } catch { /* bukan JSON valid: lanjut */ } }
  const lines = s.split('\n');
  const yamlKeys = lines.filter((l) => /^\s*[\w.-]+:(\s+\S.*)?$/.test(l)).length;
  const score: [string, number][] = Object.entries(SIG).map(([id, tests]) => [id, tests.reduce((a, [re, w]) => a + (re.test(s) ? w : 0), 0)]);
  if (yamlKeys >= 2 && yamlKeys >= lines.length * 0.5 && !/[{};]\s*$/m.test(s)) score.push(['yaml', 3 + (/^---\s*$/m.test(s) ? 1 : 0)]);
  const ts = TS_EXTRA.reduce((a, [re, w]) => a + (re.test(s) ? w : 0), 0);
  const js = score.find(([id]) => id === 'javascript')!;
  if (ts >= 2) { js[0] = 'typescript'; js[1] += ts; }
  let best = ['plain', 0] as [string, number];
  for (const sc of score) if (sc[1] > best[1]) best = sc;
  return best[1] >= 3 ? best[0] : 'plain';
}

/** Token per baris. Token yang melewati batas baris (komentar blok, string multi-baris) dipecah per baris. */
export function tokenize(codeIn: string, langId: string): Token[][] {
  const code = codeIn.replace(/\r\n?/g, '\n');
  const rules = resolveLang(langId).rules;
  const flat: Token[] = [];
  const push = (t: TokType, s: string) => { const l = flat[flat.length - 1]; if (l && l.t === t) l.s += s; else flat.push({ t, s }); };
  for (let i = 0; i < code.length;) {
    let hit = false;
    for (const r of rules) {
      r.re.lastIndex = i; const m = r.re.exec(code);
      if (m && m[0].length) { push(r.t, m[0]); i += m[0].length; hit = true; break; }
    }
    if (!hit) { const cp = String.fromCodePoint(code.codePointAt(i)!); push('text', cp); i += cp.length; }
  }
  const lines: Token[][] = [[]];
  for (const tk of flat) {
    const parts = tk.s.split('\n');
    parts.forEach((p, k) => { if (k > 0) lines.push([]); if (p) lines[lines.length - 1].push({ t: tk.t, s: p }); });
  }
  return lines;
}
