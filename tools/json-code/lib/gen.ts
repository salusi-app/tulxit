import { infer, nameObjects, camel, snake, pascal, type T, type Field } from './infer';

export type Lang = 'java' | 'ts' | 'go' | 'kotlin' | 'csharp' | 'python' | 'jsonschema';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'java', label: 'Java (Jackson)' }, { id: 'ts', label: 'TypeScript + Zod' }, { id: 'go', label: 'Go struct' }, { id: 'kotlin', label: 'Kotlin data class' },
  { id: 'csharp', label: 'C#' }, { id: 'python', label: 'Python' }, { id: 'jsonschema', label: 'JSON Schema' },
];

export interface Options {
  lang: Lang; rootName: string; pkg: string;
  naming: 'auto' | 'camel' | 'snake' | 'keep';
  javaStyle: 'lombok' | 'record' | 'plain';
  javaOptional: boolean;           // bungkus field opsional/nullable dengan Optional<T>
  javaInner: boolean;              // kelas bersarang sebagai inner static class
  intType: 'int' | 'long' | 'auto';
  decimalType: 'double' | 'bigdecimal';
  dates: boolean;                  // tanggal -> LocalDate/LocalDateTime/time.Time
  zod: boolean;                    // TypeScript: sertakan skema Zod
  pyStyle: 'dataclass' | 'pydantic';
}
export const defaultOptions: Options = { lang: 'java', rootName: 'Root', pkg: 'com.example.model', naming: 'auto', javaStyle: 'lombok', javaOptional: false, javaInner: false, intType: 'auto', decimalType: 'double', dates: true, zod: true, pyStyle: 'dataclass' };

export interface Unit { name: string; code: string }
export interface Output { units: Unit[]; full: string; header?: string; sep?: string; tail?: string }

const RESERVED: Record<string, string[]> = {
  java: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new package private protected public return short static strictfp super switch synchronized this throw throws transient try void volatile while true false null record var'.split(' '),
  kotlin: 'as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while'.split(' '),
  csharp: 'abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while'.split(' '),
  python: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '),
  go: 'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var'.split(' '),
  ts: [], jsonschema: [],
};

function ident(key: string, lang: Lang, o: Options): string {
  const exported = lang === 'go' || lang === 'csharp'; // nama field harus huruf kapital di awal
  const style = o.naming === 'auto' ? (lang === 'python' ? 'snake' : exported ? 'pascal' : 'camel') : o.naming;
  let n = style === 'snake' ? snake(key) : style === 'camel' ? camel(key) : style === 'keep' ? key.replace(/[^A-Za-z0-9_$]/g, '_') : pascal(key);
  if (exported) n = n[0].toUpperCase() + n.slice(1);
  if (/^\d/.test(n)) n = '_' + n;
  if (RESERVED[lang]?.includes(n)) n += '_';
  return n;
}
const q = (s: string) => JSON.stringify(s);
const isOpt = (f: Field) => f.optional || f.nullable;

// ---------- Java ----------
function javaType(t: T, o: Options, imps: Set<string>, boxed = true): string {
  switch (t.k) {
    case 'str': if (o.dates && t.fmt === 'datetime') { imps.add('java.time.LocalDateTime'); return 'LocalDateTime'; } if (o.dates && t.fmt === 'date') { imps.add('java.time.LocalDate'); return 'LocalDate'; } return 'String';
    case 'int': return o.intType === 'long' || (o.intType === 'auto' && t.big) ? (boxed ? 'Long' : 'long') : (boxed ? 'Integer' : 'int');
    case 'num': if (o.decimalType === 'bigdecimal') { imps.add('java.math.BigDecimal'); return 'BigDecimal'; } return boxed ? 'Double' : 'double';
    case 'bool': return boxed ? 'Boolean' : 'boolean';
    case 'arr': imps.add('java.util.List'); return `List<${javaType(t.el, o, imps)}>`;
    case 'obj': return t.name!;
    default: return 'Object';
  }
}

function genJava(objs: Extract<T, { k: 'obj' }>[], rootT: T, o: Options): Output {
  const build = (obj: Extract<T, { k: 'obj' }>, depth: number, imps: Set<string>): string => {
    const lines: string[] = [];
    const names = new Set<string>();
    const fs = obj.fields.map((f) => {
      let name = ident(f.key, 'java', o); while (names.has(name)) name += '_'; names.add(name);
      let type = javaType(f.t, o, imps);
      if (o.javaOptional && isOpt(f)) { imps.add('java.util.Optional'); type = `Optional<${type}>`; }
      const needsAnn = name !== f.key;
      if (needsAnn) imps.add('com.fasterxml.jackson.annotation.JsonProperty');
      return { f, name, type, ann: needsAnn ? `@JsonProperty(${q(f.key)})` : '' };
    });
    const pad = '    '.repeat(depth);
    const nested = (o.javaInner ? nestedOf(obj, objs) : []).map((n) => build(n, depth + 1, imps));
    const stat = depth > 0 ? 'static ' : '';
    if (o.javaStyle === 'record') {
      const head = `${pad}public ${stat}record ${obj.name}(`;
      if (fs.length) lines.push(head, ...fs.map((x, i) => `${pad}    ${x.ann ? x.ann + ' ' : ''}${x.type} ${x.name}${i < fs.length - 1 ? ',' : ''}`), `${pad}) {${nested.length ? '' : '}'}`);
      else lines.push(`${head}) {${nested.length ? '' : '}'}`);
      if (nested.length) lines.push(...nested.flatMap((n) => ['', n]), `${pad}}`);
      return lines.join('\n');
    }
    if (o.javaStyle === 'lombok') { imps.add('lombok.Data'); imps.add('lombok.NoArgsConstructor'); imps.add('lombok.AllArgsConstructor'); lines.push(`${pad}@Data`, `${pad}@NoArgsConstructor`, `${pad}@AllArgsConstructor`); }
    lines.push(`${pad}public ${stat}class ${obj.name} {`);
    for (const x of fs) { if (x.ann) lines.push(`${pad}    ${x.ann}`); lines.push(`${pad}    private ${x.type} ${x.name};`); }
    if (o.javaStyle === 'plain') for (const x of fs) {
      const cap = x.name[0].toUpperCase() + x.name.slice(1);
      lines.push('', `${pad}    public ${x.type} ${x.type === 'boolean' ? 'is' : 'get'}${cap}() { return ${x.name}; }`, `${pad}    public void set${cap}(${x.type} ${x.name}) { this.${x.name} = ${x.name}; }`);
    }
    for (const n of nested) lines.push('', n);
    lines.push(`${pad}}`);
    return lines.join('\n');
  };
  const header = (imps: Set<string>) => {
    const pk = o.pkg.trim() ? `package ${o.pkg.trim()};\n\n` : '';
    const im = [...imps].sort();
    return pk + (im.length ? im.map((i) => `import ${i};`).join('\n') + '\n\n' : '');
  };
  const rootObj = objs[objs.length - 1];
  if (o.javaInner) {
    const imps = new Set<string>();
    const code = build(rootObj, 0, imps);
    return { units: [{ name: rootObj.name!, code: header(imps) + code }], full: header(imps) + code };
  }
  const units = objs.map((ob) => { const imps = new Set<string>(); const code = build(ob, 0, imps); return { name: ob.name!, code: header(imps) + code }; }).reverse(); // root di atas
  return { units, full: units.map((u) => `// ${u.name}.java\n${u.code}`).join('\n\n') };
}

// objek yang menjadi anak langsung (field atau elemen array) dari `obj`
function nestedOf(obj: Extract<T, { k: 'obj' }>, all: Extract<T, { k: 'obj' }>[]): Extract<T, { k: 'obj' }>[] {
  const res: Extract<T, { k: 'obj' }>[] = [];
  const dig = (t: T) => { if (t.k === 'arr') dig(t.el); else if (t.k === 'obj' && all.includes(t)) res.push(t); };
  obj.fields.forEach((f) => dig(f.t));
  return res;
}

// ---------- TypeScript + Zod ----------
function tsType(t: T): string {
  switch (t.k) {
    case 'str': return 'string'; case 'int': case 'num': return 'number'; case 'bool': return 'boolean';
    case 'arr': { const e = tsType(t.el); return /[|&]/.test(e) ? `(${e})[]` : `${e}[]`; }
    case 'obj': return t.name!; default: return 'unknown';
  }
}
function zodType(t: T): string {
  switch (t.k) {
    case 'str': return t.fmt === 'datetime' ? 'z.string().datetime({ offset: true })' : t.fmt === 'date' ? 'z.string().date()' : 'z.string()';
    case 'int': return 'z.number().int()'; case 'num': return 'z.number()'; case 'bool': return 'z.boolean()';
    case 'arr': return `z.array(${zodType(t.el)})`; case 'obj': return `${t.name}Schema`; default: return 'z.unknown()';
  }
}
const tsKey = (k: string) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : q(k));
function genTs(objs: Extract<T, { k: 'obj' }>[], rootT: T, o: Options): Output {
  const units = objs.map((ob) => {
    const body = ob.fields.map((f) => `  ${tsKey(f.key)}${f.optional ? '?' : ''}: ${tsType(f.t)}${f.nullable && f.t.k !== 'null' ? ' | null' : ''};`).join('\n');
    let code = `export interface ${ob.name} {\n${body}\n}`;
    if (o.zod) {
      const zb = ob.fields.map((f) => `  ${tsKey(f.key)}: ${zodType(f.t)}${f.nullable && f.t.k !== 'null' ? '.nullable()' : ''}${f.optional ? '.optional()' : ''},`).join('\n');
      code = `export const ${ob.name}Schema = z.object({\n${zb}\n});\nexport type ${ob.name} = z.infer<typeof ${ob.name}Schema>;`;
    }
    return { name: ob.name!, code };
  });
  const head = o.zod ? "import { z } from 'zod';\n\n" : '';
  const rootAlias = rootT.k === 'arr' ? `\nexport type ${pascal(o.rootName)}List = ${tsType(rootT)};` : '';
  return { units: units.map(({ name, code }) => ({ name, code })), full: '', header: head, tail: rootAlias } as Output;
}

// ---------- Go ----------
function goType(t: T, o: Options, imps: Set<string>): string {
  switch (t.k) {
    case 'str': if (o.dates && t.fmt === 'datetime') { imps.add('time'); return 'time.Time'; } return 'string';
    case 'int': return o.intType === 'int' ? 'int' : o.intType === 'long' || t.big ? 'int64' : 'int';
    case 'num': return 'float64'; case 'bool': return 'bool'; case 'arr': return `[]${goType(t.el, o, imps)}`; case 'obj': return t.name!; default: return 'interface{}';
  }
}
function genGo(objs: Extract<T, { k: 'obj' }>[], rootT: T, o: Options): Output {
  const units = objs.map((ob) => {
    const imps = new Set<string>();
    const names = new Set<string>();
    const rows = ob.fields.map((f) => {
      let n = ident(f.key, 'go', o); while (names.has(n)) n += '_'; names.add(n);
      let ty = goType(f.t, o, imps);
      if (isOpt(f) && !/^(\[\]|interface)/.test(ty)) ty = '*' + ty;
      return { n, ty, tag: `\`json:"${f.key}${f.optional ? ',omitempty' : ''}"\`` };
    });
    const w = Math.max(0, ...rows.map((r) => r.n.length)), w2 = Math.max(0, ...rows.map((r) => r.ty.length));
    const code = `type ${ob.name} struct {\n${rows.map((r) => `\t${r.n.padEnd(w)} ${r.ty.padEnd(w2)} ${r.tag}`).join('\n')}\n}`;
    return { name: ob.name!, code, imps };
  });
  const allImps = new Set<string>(); units.forEach((u) => u.imps.forEach((i) => allImps.add(i)));
  const head = allImps.size ? `import (\n${[...allImps].map((i) => `\t"${i}"`).join('\n')}\n)\n\n` : '';
  return { units: units.map(({ name, code }) => ({ name, code })), full: '', header: head };
}

// ---------- Kotlin ----------
function ktType(t: T, o: Options): string {
  switch (t.k) {
    case 'str': return o.dates && t.fmt === 'datetime' ? 'LocalDateTime' : o.dates && t.fmt === 'date' ? 'LocalDate' : 'String';
    case 'int': return o.intType === 'long' || (o.intType === 'auto' && t.big) ? 'Long' : 'Int';
    case 'num': return o.decimalType === 'bigdecimal' ? 'BigDecimal' : 'Double'; case 'bool': return 'Boolean';
    case 'arr': return `List<${ktType(t.el, o)}>`; case 'obj': return t.name!; default: return 'Any';
  }
}
function genKotlin(objs: Extract<T, { k: 'obj' }>[], rootT: T, o: Options): Output {
  const imps = new Set<string>();
  const units = objs.map((ob) => {
    const names = new Set<string>();
    const rows = ob.fields.map((f) => {
      let n = ident(f.key, 'kotlin', o); while (names.has(n)) n += '_'; names.add(n);
      const ty = ktType(f.t, o) + (isOpt(f) ? '?' : '');
      const ann = n !== f.key ? (imps.add('com.fasterxml.jackson.annotation.JsonProperty'), `@JsonProperty(${q(f.key)}) `) : '';
      if (/LocalDate/.test(ty)) imps.add(ty.startsWith('LocalDateTime') ? 'java.time.LocalDateTime' : 'java.time.LocalDate');
      if (/BigDecimal/.test(ty)) imps.add('java.math.BigDecimal');
      return `    ${ann}val ${n}: ${ty}${isOpt(f) ? ' = null' : ''}`;
    });
    return { name: ob.name!, code: `data class ${ob.name}(\n${rows.join(',\n')}\n)` };
  });
  const head = (o.pkg.trim() ? `package ${o.pkg.trim()}\n\n` : '') + ([...imps].sort().map((i) => `import ${i}`).join('\n') + (imps.size ? '\n\n' : ''));
  return { units, full: '', header: head, sep: '\n\n' };
}

// ---------- C# ----------
function csType(t: T, o: Options, nullable: boolean): string {
  let r: string;
  switch (t.k) {
    case 'str': r = o.dates && t.fmt === 'datetime' ? 'DateTime' : o.dates && t.fmt === 'date' ? 'DateOnly' : 'string'; break;
    case 'int': r = o.intType === 'long' || (o.intType === 'auto' && t.big) ? 'long' : 'int'; break;
    case 'num': r = o.decimalType === 'bigdecimal' ? 'decimal' : 'double'; break;
    case 'bool': r = 'bool'; break;
    case 'arr': return `List<${csType(t.el, o, false)}>`;
    case 'obj': r = t.name!; break;
    default: r = 'object';
  }
  return nullable ? r + '?' : r;
}
function genCsharp(objs: Extract<T, { k: 'obj' }>[], rootT: T, o: Options): Output {
  const units = objs.map((ob) => {
    const names = new Set<string>();
    const rows = ob.fields.map((f) => {
      let n = ident(f.key, 'csharp', o); while (names.has(n) || n === ob.name) n += '_'; names.add(n);
      const ty = csType(f.t, o, isOpt(f) && f.t.k !== 'arr');
      return `    [JsonPropertyName(${q(f.key)})]\n    public ${ty} ${n} { get; set; }`;
    });
    return { name: ob.name!, code: `public class ${ob.name}\n{\n${rows.join('\n\n')}\n}` };
  });
  const head = `using System;\nusing System.Collections.Generic;\nusing System.Text.Json.Serialization;\n\n` + (o.pkg.trim() ? `namespace ${o.pkg.trim()};\n\n` : '');
  return { units, full: '', header: head, sep: '\n\n' };
}

// ---------- Python ----------
function pyType(t: T, imps: Set<string>): string {
  switch (t.k) {
    case 'str': return 'str'; case 'int': return 'int'; case 'num': return 'float'; case 'bool': return 'bool';
    case 'arr': return `list[${pyType(t.el, imps)}]`; case 'obj': return t.name!;
    default: imps.add('Any'); return 'Any';
  }
}
function genPython(objs: Extract<T, { k: 'obj' }>[], rootT: T, o: Options): Output {
  const imps = new Set<string>();
  const pyd = o.pyStyle === 'pydantic';
  const units = objs.map((ob) => {
    const names = new Set<string>();
    const rows = ob.fields.map((f) => {
      let n = ident(f.key, 'python', o); while (names.has(n)) n += '_'; names.add(n);
      let ty = pyType(f.t, imps);
      if (isOpt(f)) { imps.add('Optional'); ty = `Optional[${ty}]`; }
      let line = `    ${n}: ${ty}`;
      if (isOpt(f)) line += ' = None';
      if (pyd && n !== f.key) { imps.add('Field'); line = isOpt(f) ? `    ${n}: ${ty} = Field(None, alias=${q(f.key)})` : `    ${n}: ${ty} = Field(alias=${q(f.key)})`; }
      return { line, opt: isOpt(f) };
    });
    // dataclass: field tanpa default harus di depan
    const sorted = pyd ? rows : [...rows.filter((r) => !r.opt), ...rows.filter((r) => r.opt)];
    const body = sorted.length ? sorted.map((r) => r.line).join('\n') : '    pass';
    return { name: ob.name!, code: `${pyd ? '' : '@dataclass\n'}class ${ob.name}${pyd ? '(BaseModel)' : ''}:\n${body}` };
  });
  const typing = ['Any', 'Optional'].filter((x) => imps.has(x));
  const head = [pyd ? 'from pydantic import BaseModel' + (imps.has('Field') ? ', Field' : '') : 'from dataclasses import dataclass', typing.length ? `from typing import ${typing.join(', ')}` : ''].filter(Boolean).join('\n') + '\n\n\n';
  return { units, full: '', header: head, sep: '\n\n\n' };
}

// ---------- JSON Schema ----------
function schemaOf(t: T, o: Options): Record<string, unknown> {
  switch (t.k) {
    case 'str': return t.fmt === 'datetime' ? { type: 'string', format: 'date-time' } : t.fmt === 'date' ? { type: 'string', format: 'date' } : { type: 'string' };
    case 'int': return { type: 'integer' }; case 'num': return { type: 'number' }; case 'bool': return { type: 'boolean' }; case 'null': return { type: 'null' };
    case 'arr': return { type: 'array', items: schemaOf(t.el, o) };
    case 'obj': {
      const required = t.fields.filter((f) => !f.optional).map((f) => f.key);
      const props = Object.fromEntries(t.fields.map((f) => {
        const s = schemaOf(f.t, o);
        return [f.key, f.nullable && f.t.k !== 'null' ? (typeof s.type === 'string' ? { ...s, type: [s.type, 'null'] } : { anyOf: [s, { type: 'null' }] }) : s];
      }));
      return { type: 'object', properties: props, ...(required.length ? { required } : {}), additionalProperties: false };
    }
    default: return {};
  }
}

// ---------- Entry point ----------
export function generate(json: string, o: Options): Output {
  let data: unknown;
  try { data = JSON.parse(json); } catch (e) { throw new Error(`JSON tidak valid: ${e instanceof Error ? e.message : String(e)}`); }
  const typed = infer(data);
  const root: T = typed;
  if (root.k !== 'obj' && !(root.k === 'arr')) throw new Error('JSON root harus berupa objek atau array berisi objek.');
  if (root.k === 'arr' && !(function has(t: T): boolean { return t.k === 'obj' || (t.k === 'arr' && has(t.el)); })(root)) throw new Error('Array root harus berisi objek.');
  const rootName = pascal(o.rootName || 'Root');
  const { objs } = nameObjects(root, rootName);
  if (o.lang === 'jsonschema') {
    const body = JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', title: rootName, ...schemaOf(root, o) }, null, 2);
    return { units: [{ name: rootName, code: body }], full: body };
  }
  const gens = { java: genJava, ts: genTs, go: genGo, kotlin: genKotlin, csharp: genCsharp, python: genPython } as const;
  // urutan: root terakhir (post-order); untuk bahasa yang mensyaratkan definisi sebelum pakai itu benar,
  // untuk yang lain (Java/Go/Kotlin/C#) root lebih enak di atas, jadi dibalik.
  const out = gens[o.lang](objs, root, o);
  if (out.full) return out; // Java menyusun `full` sendiri (satu file per kelas)
  // TypeScript/Zod dan Python butuh definisi anak sebelum induk (post-order); lainnya root di atas agar enak dibaca.
  const dependencyOrder = o.lang === 'ts' || o.lang === 'python';
  const ordered = dependencyOrder ? out.units : [...out.units].reverse();
  const full = (out.header ?? '') + ordered.map((u) => u.code).join(out.sep ?? '\n\n') + (out.tail ?? '');
  return { ...out, units: ordered, full };
}
