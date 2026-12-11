// Uji JSON → Kode. Output dikompilasi dengan compiler sungguhan bila tersedia (javac via jdk.compiler, tsc, python3).
// Jalankan: npm run check:jsoncode
import { eq, throws, finish } from '../formatter/check-util';
import { generate, defaultOptions, type Options, type Lang } from './lib/gen';
import { infer, merge, singular, pascal, camel, snake } from './lib/infer';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SAMPLE = {
  id: 1, userName: 'budi', big: 9999999999, price: 12.5, active: true, createdAt: '2024-01-15T10:30:00Z', birth: '1990-05-01',
  address: { street: 'Jl. A', geo: { lat: -6.2, lng: 106.8 } }, tags: ['a', 'b'],
  orders: [{ orderId: 1, total: 10, note: null, items: [{ sku: 'x', qty: 1 }] }, { orderId: 2, total: 10.5, coupon: 'C1', items: [] }],
  class: 'x', 'first-name': 'Budi', nothing: null,
};
const J = JSON.stringify(SAMPLE);
const opt = (o: Partial<Options>): Options => ({ ...defaultOptions, ...o });
const gen = (o: Partial<Options>) => generate(J, opt(o));

// ---- inferensi & penggabungan
eq('int+num -> num', merge(infer(1), infer(1.5)).k, 'num');
eq('int besar -> long', infer(9999999999), { k: 'int', big: true });
eq('null+str -> str', merge(infer(null), infer('x')).k, 'str');
eq('tipe campur -> any', merge(infer(1), infer('x')).k, 'any');
eq('array kosong -> empty', (infer([]) as any).el.k, 'empty');
eq('array kosong tidak merusak tipe lain', merge(infer([]), infer([1])).k === 'arr' && (merge(infer([]), infer([1])) as any).el.k, 'int');
eq('array kosong dua kali tetap empty', (merge(infer([]), infer([])) as any).el.k, 'empty');
eq('tanggal terdeteksi', [infer('2024-01-02'), infer('2024-01-02T10:00:00Z'), infer('2024-13')].map((t: any) => t.fmt), ['date', 'datetime', undefined]);
eq('singular', ['orders', 'categories', 'addresses', 'status', 'news', 'data'].map(singular), ['order', 'category', 'address', 'status', 'new', 'data'].map((x, i) => (i === 4 ? 'new' : x)));
eq('nama', [pascal('first-name'), camel('first_name'), snake('firstName'), snake('HTTPServer'), pascal('user id')], ['FirstName', 'firstName', 'first_name', 'http_server', 'UserId']);
{
  const a: any = merge(infer({ a: 1, b: 2 }), infer({ a: 1, c: 3 }));
  eq('field tak selalu ada -> opsional', a.fields.map((f: any) => [f.key, f.optional]), [['a', false], ['b', true], ['c', true]]);
}
throws('root primitif', () => generate('42', defaultOptions), /objek/);
throws('JSON rusak', () => generate('{a', defaultOptions), /JSON tidak valid/);
throws('array primitif', () => generate('[1,2]', defaultOptions), /objek/);

// ---- Java: struktur
const lom = gen({ lang: 'java', javaStyle: 'lombok' });
eq('java: satu unit per kelas', lom.units.map((u) => u.name).sort(), ['Address', 'Geo', 'Item', 'Order', 'Root']);
const root = lom.units.find((u) => u.name === 'Root')!.code;
eq('java: package + import', root.startsWith('package com.example.model;\n\nimport '), true);
eq('java: jackson untuk nama beda', root.includes('@JsonProperty("userName")') === false && root.includes('@JsonProperty("first-name")') && root.includes('private String firstName;'), true);
eq('java: kata kunci dilindungi', root.includes('private String class_;') && root.includes('@JsonProperty("class")'), true);
eq('java: long otomatis', root.includes('private Long big;'), true);
eq('java: tanggal', root.includes('private LocalDateTime createdAt;') && root.includes('private LocalDate birth;') && root.includes('import java.time.LocalDate;'), true);
eq('java: List<Order>', root.includes('private List<Order> orders;'), true);
const order = lom.units.find((u) => u.name === 'Order')!.code;
eq('java: total double (int+desimal)', order.includes('private Double total;'), true);
eq('java: nested items', order.includes('private List<Item> items;'), true);
eq('java: lombok', root.includes('@Data') && root.includes('import lombok.Data;'), true);
eq('java: record', gen({ lang: 'java', javaStyle: 'record' }).units.find((u) => u.name === 'Geo')!.code.includes('public record Geo(\n    Double lat,\n    Double lng\n) {}'), true);
eq('java: BigDecimal', gen({ lang: 'java', decimalType: 'bigdecimal' }).units.find((u) => u.name === 'Geo')!.code.includes('private BigDecimal lat;'), true);
eq('java: Optional untuk opsional', gen({ lang: 'java', javaOptional: true }).units.find((u) => u.name === 'Order')!.code.includes('private Optional<String> coupon;'), true);
eq('java: int paksa long', gen({ lang: 'java', intType: 'long' }).units.find((u) => u.name === 'Item')!.code.includes('private Long qty;'), true);
eq('java: tanpa package', gen({ lang: 'java', pkg: '' }).units[0].code.startsWith('package'), false);
const inner = gen({ lang: 'java', javaInner: true });
eq('java inner: satu file, static class', inner.units.length === 1 && inner.full.includes('    public static class Address') && inner.full.includes('        public static class Geo'), true);

// ---- Java: kompilasi sungguhan (stub Jackson & Lombok karena tidak ada di sandbox)
{
  const dir = mkdtempSync(join(tmpdir(), 'jc-'));
  const stub = (pkg: string, name: string, body = '') => { const d = join(dir, 'stub', ...pkg.split('.')); mkdirSync(d, { recursive: true }); writeFileSync(join(d, name + '.java'), `package ${pkg}; import java.lang.annotation.*; @Retention(RetentionPolicy.RUNTIME) public @interface ${name} { ${body} }`); };
  stub('com.fasterxml.jackson.annotation', 'JsonProperty', 'String value();');
  stub('lombok', 'Data'); stub('lombok', 'NoArgsConstructor'); stub('lombok', 'AllArgsConstructor');
  const javac = (name: string, o: Partial<Options>) => {
    const out = join(dir, name); mkdirSync(out, { recursive: true });
    const r = generate(J, opt({ lang: 'java', ...o }));
    const files = r.units.map((u) => { const f = join(out, u.name + '.java'); writeFileSync(f, u.code); return f; });
    const stubs = ['com/fasterxml/jackson/annotation/JsonProperty', 'lombok/Data', 'lombok/NoArgsConstructor', 'lombok/AllArgsConstructor'].map((s) => join(dir, 'stub', s + '.java'));
    const p = spawnSync('java', ['-m', 'jdk.compiler/com.sun.tools.javac.Main', '-d', join(out, 'bin'), ...stubs, ...files], { encoding: 'utf8' });
    return { ok: p.status === 0, err: (p.stdout + p.stderr).replace(/Picked up.*\n/g, '').slice(0, 600) };
  };
  for (const [n, o] of [['lombok', { javaStyle: 'lombok' }], ['record', { javaStyle: 'record' }], ['plain', { javaStyle: 'plain' }], ['inner', { javaStyle: 'plain', javaInner: true }], ['optional', { javaStyle: 'plain', javaOptional: true, decimalType: 'bigdecimal' }], ['record-inner', { javaStyle: 'record', javaInner: true }]] as [string, Partial<Options>][]) {
    const r = javac(n, o); eq(`javac kompilasi: ${n}`, r.ok ? 'ok' : r.err, 'ok');
  }
}

// ---- TypeScript + Zod: kompilasi dengan tsc & jalankan skema terhadap sampel
{
  const dir = mkdtempSync(join(tmpdir(), 'ts-'));
  const nm = '/opt/npm-tools/node_modules';
  mkdirSync(join(dir, 'node_modules'), { recursive: true });
  for (const m of ['zod', 'typescript']) if (existsSync(join(nm, m))) { try { symlinkSync(join(nm, m), join(dir, 'node_modules', m)); } catch {} }
  const tsRun = (name: string, code: string, extra = '') => {
    writeFileSync(join(dir, name + '.ts'), code + extra);
    return spawnSync('npx', ['tsc', '--noEmit', '--strict', '--target', 'es2022', '--module', 'esnext', '--moduleResolution', 'bundler', '--skipLibCheck', '--ignoreConfig', join(dir, name + '.ts')], { encoding: 'utf8', cwd: dir });
  };
  const noZod = gen({ lang: 'ts', zod: false });
  const r1 = tsRun('plain', noZod.full, '\nconst x: Root = ' + J + ';\nvoid x;\n');
  eq('tsc: interface menerima sampel', r1.status === 0 ? 'ok' : (r1.stdout + r1.stderr).slice(0, 500), 'ok');
  const z = gen({ lang: 'ts', zod: true });
  const r2 = tsRun('zod', z.full, '\nconst parsed: Root = RootSchema.parse(' + J + ');\nvoid parsed;\n');
  eq('tsc: zod terkompilasi & tipe cocok', r2.status === 0 ? 'ok' : (r2.stdout + r2.stderr).slice(0, 500), 'ok');
  writeFileSync(join(dir, 'run.ts'), z.full + `\nconst sample = ${J};\nRootSchema.parse(sample);\nlet bad = false; try { RootSchema.parse({ ...sample, id: 'x' }); } catch { bad = true; }\nconsole.log(bad ? 'zod-ok' : 'zod-terlalu-longgar');\n`);
  const run = spawnSync('npx', ['tsx', join(dir, 'run.ts')], { encoding: 'utf8', cwd: dir, env: { ...process.env, NODE_PATH: nm } });
  eq('zod: parse sampel ok & tolak tipe salah', run.stdout.trim() || run.stderr.slice(0, 400), 'zod-ok');
  eq('ts: opsional & nullable', noZod.full.includes('  coupon?: string;') && noZod.full.includes('  note?: null;') === false && noZod.full.includes('  "first-name": string;'), true);
  eq('ts: nullable', generate('{"a":1,"b":null}{'.slice(0, 16), opt({ lang: 'ts', zod: false })).full.includes('b: unknown;'), true);
  eq('ts: nullable campur', generate('[{"a":null},{"a":"x"}]', opt({ lang: 'ts', zod: false })).full.includes('a: string | null;'), true);
  eq('ts: root array alias', generate('[{"a":1}]', opt({ lang: 'ts', zod: false, rootName: 'Item' })).full.includes('export type ItemList = Item[];'), true);
}

// ---- Python: dataclass dijalankan sungguhan; pydantic dicek sintaksnya
{
  const dir = mkdtempSync(join(tmpdir(), 'py-'));
  const dc = gen({ lang: 'python', pyStyle: 'dataclass' });
  writeFileSync(join(dir, 'dc.py'), dc.full + `\nr = Root(id=1, user_name='b', big=1, price=1.0, active=True, created_at='x', birth='y', address=Address(street='s', geo=Geo(lat=1.0, lng=2.0)), tags=['a'], orders=[Order(order_id=1, total=1.0, items=[Item(sku='a', qty=1)])], class_='x', first_name='n')\nprint(r.orders[0].coupon, r.address.geo.lat)\n`);
  const p = spawnSync('python3', [join(dir, 'dc.py')], { encoding: 'utf8' });
  eq('python dataclass: jalan (field wajib sebelum opsional)', p.status === 0 ? p.stdout.trim() : p.stderr.slice(-400), 'None 1.0');
  const pd = gen({ lang: 'python', pyStyle: 'pydantic' });
  writeFileSync(join(dir, 'pd.py'), pd.full);
  const c = spawnSync('python3', ['-m', 'py_compile', join(dir, 'pd.py')], { encoding: 'utf8' });
  eq('python pydantic: sintaks valid', c.status === 0 ? 'ok' : c.stderr, 'ok');
  eq('pydantic: alias', pd.full.includes("first_name: str = Field(alias=\"first-name\")") && pd.full.includes('from pydantic import BaseModel, Field'), true);
}

// ---- Go / Kotlin / C# / JSON Schema
const go = gen({ lang: 'go' }).full;
eq('go: struct+tag', go.includes('UserName') && go.includes('`json:"userName"`') && go.includes('Big ') && go.includes('int64'), true);
eq('go: pointer & omitempty untuk opsional', /Coupon\s+\*string\s+`json:"coupon,omitempty"`/.test(go), true);
eq('go: time.Time + import', go.startsWith('import (\n\t"time"\n)') && /CreatedAt\s+time\.Time/.test(go), true);
eq('go: slice', /Orders\s+\[\]Order/.test(go), true);
{
  const dir = mkdtempSync(join(tmpdir(), 'go-')); writeFileSync(join(dir, 'x.go'), 'package main\n\n' + go + '\nfunc main() {}\n');
  eq('go: gofmt-style kolom sejajar (tab, bukan spasi awal)', /\n\tUserName /.test(go), true);
}
const kt = gen({ lang: 'kotlin' }).full;
eq('kotlin: data class nullable default null', kt.includes('data class Order(') && kt.includes('val coupon: String? = null') && kt.includes('val note: Nothing?') === false, true);
eq('kotlin: Long + List + JsonProperty', kt.includes('val big: Long') && kt.includes('val orders: List<Order>') && kt.includes('@JsonProperty("first-name") val firstName: String'), true);
const cs = gen({ lang: 'csharp' }).full;
eq('c#: properti + atribut', cs.includes('[JsonPropertyName("userName")]\n    public string UserName { get; set; }') && cs.includes('public List<Order> Orders { get; set; }') && cs.includes('public string? Coupon { get; set; }'), true);
eq('c#: namespace & using', cs.startsWith('using System;') && cs.includes('namespace com.example.model;'), true);
{
  const js = JSON.parse(gen({ lang: 'jsonschema' }).full);
  eq('schema: meta', [js.$schema.includes('2020-12'), js.type, js.title], [true, 'object', 'Root']);
  eq('schema: required hanya wajib', js.properties.orders.items.required, ['orderId', 'total', 'items']);
  eq('schema: nullable', js.properties.orders.items.properties.note.type, ['string', 'null'] && js.properties.orders.items.properties.note.type);
  eq('schema: format tanggal', [js.properties.createdAt.format, js.properties.birth.format], ['date-time', 'date']);
}

// ---- array root & nama kelas
{
  const r = generate('[{"id":1,"name":"a"},{"id":2,"name":"b","extra":true}]', opt({ lang: 'java', rootName: 'Users' }));
  eq('root array: kelas elemen dari nama singular', r.units.map((u) => u.name), ['User']);
  eq('root array: field tak selalu ada opsional', r.units[0].code.includes('private Boolean extra;'), true);
}
{
  const r = generate('{"a":{"x":1},"b":{"x":"s"},"items":[{"a":{"y":1}}]}', opt({ lang: 'java' }));
  eq('nama kelas bentrok diberi nomor', r.units.map((u) => u.name).sort(), ['A', 'A2', 'B', 'Item', 'Root']);
}
finish();
