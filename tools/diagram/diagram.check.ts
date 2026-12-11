// Uji Diagram (parser/serializer/renderer PlantUML subset). Jalankan: npm run check:diagram  (butuh python3 untuk uji XML)
import { execFileSync } from 'node:child_process';
import { eq, throws, finish } from '../formatter/check-util';
import { parse, serialize, toMermaid, type Ast } from './lib/puml';
import { renderSvg, textWidth } from './lib/render';
import { TEMPLATES } from './lib/templates';
import { addPart, apply, blockPair, insertStmts, moveStmt, movePart, removePart, removeStmt, renameId, newMsg, blockSpan } from './lib/builder';

const P = (c: string) => parse(c);
const msgs = (c: string) => P(c).ast.stmts.filter((s) => s.k === 'msg');

// --- pesan: arah, kepala, garis putus
eq('panah dasar', msgs('A -> B : hai'), [{ k: 'msg', from: 'A', to: 'B', dashed: false, head: 'filled', text: 'hai' }]);
eq('panah putus-putus + open', msgs('A -->> B'), [{ k: 'msg', from: 'A', to: 'B', dashed: true, head: 'open', text: '' }]);
eq('panah kiri membalik pengirim', msgs('A <- B : x').map((m: any) => [m.from, m.to]), [['B', 'A']]);
eq('panah kiri putus', msgs('A <-- B').map((m: any) => [m.from, m.to, m.dashed]), [['B', 'A', true]]);
eq('lost ->x', msgs('A ->x B').map((m: any) => m.head), ['lost']);
eq('lost -x', msgs('A -x B').map((m: any) => m.head), ['lost']);
eq('lost x<-', msgs('A x<- B').map((m: any) => [m.from, m.to, m.head]), [['B', 'A', 'lost']]);
eq('tanpa spasi + titik dua dalam teks', msgs('A->B:GET /x?a=1:2').map((m: any) => [m.from, m.to, m.text]), [['A', 'B', 'GET /x?a=1:2']]);
eq('nama dikutip dengan spasi', P('"Web App" -> API').ast.parts.map((p) => p.id), ['Web App', 'API']);
eq('urutan participant mengikuti kemunculan pertama', P('C -> A\nB -> C').ast.parts.map((p) => p.id), ['C', 'A', 'B']);
eq('shorthand ++ -- ke aktivasi', msgs('A -> B ++\nB --> A --').map((m: any) => m.act), ['++', '--']);

// --- deklarasi
eq('deklarasi bentuk', P('actor "Pengguna Akhir" as U\nparticipant Svc as "Layanan"\ndatabase "DB 1"\nqueue Q').ast.parts, [
  { id: 'U', label: 'Pengguna Akhir', kind: 'actor' }, { id: 'Svc', label: 'Layanan', kind: 'participant' }, { id: 'DB 1', label: 'DB 1', kind: 'database' }, { id: 'Q', label: 'Q', kind: 'queue' }]);
eq('deklarasi setelah pemakaian memperbarui jenis tanpa mengubah urutan', P('A -> B\nactor A').ast.parts, [{ id: 'A', label: 'A', kind: 'actor' }, { id: 'B', label: 'B', kind: 'participant' }]);
eq('warna/order/stereotype diabaikan', P('participant A #red order 10\nactor B <<x>>').ast.parts.map((p) => p.id), ['A', 'B']);

// --- blok, catatan, lain-lain
eq('blok bersarang valid', P('alt a\n loop b\n A -> B\n end\nelse c\n A -> B\nend').errors, []);
eq('end tanpa blok', P('A -> B\nend').errors, [{ line: 2, msg: '"end" tanpa blok yang dibuka.' }]);
eq('blok tidak ditutup', P('alt x\nA -> B').errors.map((e) => e.msg), ['1 blok belum ditutup dengan "end".']);
eq('else di luar blok', P('else x').errors.length, 1);
eq('note satu baris', P('A -> B\nnote right of B : catatan').ast.stmts[1], { k: 'note', shape: 'note', side: 'right', on: ['B'], text: 'catatan' });
eq('note over dua participant', (P('note over A, B : x').ast.stmts[0] as any).on, ['A', 'B']);
eq('note banyak baris', (P('A -> B\nnote left of A\n baris 1\n baris 2\nend note\nB -> A').ast.stmts[1] as any).text, 'baris 1\\nbaris 2');
eq('note banyak baris tidak ditutup', P('note left of A\nx').errors.length, 1);
eq('ref over', (P('ref over A, B : sub proses').ast.stmts[0] as any).shape, 'ref');
eq('divider, delay, spasi, autonumber', P('== Fase 1 ==\n...\n...5 menit...\n|||\n||45||\nautonumber 5 2').ast.stmts, [
  { k: 'divider', text: 'Fase 1' }, { k: 'delay', text: '' }, { k: 'delay', text: '5 menit' }, { k: 'space', px: 25 }, { k: 'space', px: 45 }, { k: 'autonumber', start: 5, step: 2 }]);
eq('hide footbox + title', ((a) => [a.footbox, a.title])(P('hide footbox\ntitle Judul Saya').ast), [false, 'Judul Saya']);
eq('komentar, skinparam (juga blok), @startuml/@enduml diabaikan', P("@startuml\n' komentar\n/' blok\nbanyak baris '/\nskinparam sequence {\n ArrowColor red\n}\nskinparam x y\nA -> B\n@enduml").errors, []);
eq('sintaks tak dikenal: nomor baris', P('A -> B\nngawur banget di sini').errors, [{ line: 2, msg: 'Sintaks tidak dikenali: ngawur banget di sini' }]);
eq('isi setelah @enduml', P('@startuml\nA -> B\n@enduml\nC -> D').errors.length, 1);
eq('kode terlalu panjang', P('A -> B\n'.repeat(40000)).errors.length, 1);

// --- return
eq('return -> balasan putus + deactivate', P('A -> B ++ : minta\nreturn ok').ast.stmts.slice(1), [
  { k: 'msg', from: 'B', to: 'A', dashed: true, head: 'filled', text: 'ok' }, { k: 'deactivate', who: 'B' }]);
eq('return setelah activate manual', P('A -> B : x\nactivate B\nreturn y').errors, []);
eq('return tanpa pemanggilan', P('return x').errors.length, 1);

// --- serializer: bolak-balik stabil
for (const t of TEMPLATES) {
  const a = P(t.code); eq(`template ${t.id}: tanpa error`, a.errors, []);
  const s1 = serialize(a.ast), b = P(s1);
  eq(`template ${t.id}: round-trip AST`, b.ast, a.ast); eq(`template ${t.id}: serialize idempoten`, serialize(b.ast), s1);
}
{
  const a = P('actor "Pengguna" as U\nparticipant "Web App"\nU -> "Web App" ++ : a\\nb\nnote over U, "Web App" : x\nalt k\nelse l\nend\nreturn ok\nautonumber 3 2\n== f ==\n...t...\n||60||\nU ->x U\nU <<-- "Web App"');
  eq('serialize: kasus campuran valid', P(serialize(a.ast)).errors, []); eq('serialize: kasus campuran round-trip', P(serialize(a.ast)).ast, a.ast);
}

// --- renderer
const dir = (c: string) => renderSvg(P(c).ast);
const bad = /NaN|Infinity|undefined|\[object/;
for (const t of TEMPLATES) { const s = renderSvg(P(t.code).ast); eq(`svg ${t.id}: tanpa NaN/undefined`, bad.test(s), false); }
eq('diagram kosong tidak error', /Diagram kosong/.test(renderSvg(P('').ast)), true);
{
  const all = ['A -> B : x', 'A <-- B : y', 'A ->x B', 'A -> A : self', 'A ->> A', 'alt a\nA -> B\nelse b\nA -> B\nend', 'note left of A : l\nnote right of B : r\nnote over A, B : o\nref over A, B : r', 'actor U\ndatabase D\nqueue Q\ncollections C\nentity E\nboundary Bd\ncontrol Ct\nU -> D\nD -> Q', 'A -> B ++\nB -> C ++\nC --> B --\nB --> A --\nA -> B !!', '== s ==\n...\n||30||\nautonumber\nA -> B'];
  for (const c of all) { const s = dir(c); eq(`svg valid: ${c.split('\n')[0]}`, [bad.test(s), /^<svg[\s\S]*<\/svg>$/.test(s)], [false, true]); }
  const fs = TEMPLATES.map((t) => renderSvg(P(t.code).ast)).concat(all.map(dir)); require('node:fs').writeFileSync('/tmp/diagram-svgs.json', JSON.stringify(fs));
  try { execFileSync('python3', ['-c', 'import json,sys,xml.dom.minidom as m\nfor s in json.load(open("/tmp/diagram-svgs.json")): m.parseString(s)']); eq('semua SVG XML well-formed', true, true); }
  catch (e) { eq('semua SVG XML well-formed', String(e).slice(0, 200), true); }
}
{
  // injeksi: label/teks berbahaya harus ter-escape, karakter kontrol dibuang
  const s = renderSvg(P('participant "<script>alert(1)</script>" as X\nactor "a&b\u0001" as Y\nX -> Y : "><img src=x onerror=alert(1)> & \u0007\ntitle <b>x</b>').ast);
  eq('tidak ada tag aktif dari input', [/<script/i.test(s), /<img/i.test(s), /<b>/.test(s), /[\u0000-\u0008]/.test(s)], [false, false, false, false]);
  eq('entitas ter-escape', [s.includes('&lt;script&gt;'), s.includes('a&amp;b')], [true, true]);
  require('node:fs').writeFileSync('/tmp/diagram-inj.json', JSON.stringify([s]));
  try { execFileSync('python3', ['-c', 'import json,xml.dom.minidom as m\nfor s in json.load(open("/tmp/diagram-inj.json")): m.parseString(s)']); eq('SVG injeksi tetap well-formed', true, true); } catch (e) { eq('SVG injeksi tetap well-formed', String(e).slice(0, 200), true); }
}
{
  const w = (s: string) => Number(/viewBox="\S+ \S+ (\S+)/.exec(s)![1]);
  const narrow = w(dir('A -> B : x')), wide = w(dir('A -> B : ' + 'pesan yang sangat panjang sekali '.repeat(4)));
  eq('label panjang melebarkan kolom', wide > narrow + 200, true);
  eq('lebar teks monoton', [textWidth('i'), textWidth('W'), textWidth('abc') < textWidth('abcdef')], [textWidth('i'), textWidth('W'), true]);
  eq('i lebih sempit dari W', textWidth('i') < textWidth('W'), true);
  eq('tema gelap beda warna', dir('A -> B') !== renderSvg(P('A -> B').ast, { theme: 'dark' }), true);
  eq('tanpa latar: tidak ada rect latar penuh', /<rect[^>]*fill="#ffffff"/.test(renderSvg(P('A -> B').ast, { background: false })), false);
  eq('hide footbox: kotak lebih sedikit', (renderSvg(P('hide footbox\nA -> B').ast).match(/<rect/g) ?? []).length < (dir('A -> B').match(/<rect/g) ?? []).length, true);
}

// --- Mermaid
{
  const m = toMermaid(P('title T\nactor U\nparticipant "Web App" as W\nU -> W ++ : a\\nb\nW --> U -- : ok\nU ->x W\nW ->> U : z\nnote over U, W : n\nalt k\nelse l\nend\nautonumber').ast).split('\n');
  eq('mermaid', m, ['sequenceDiagram', '  title T', '  actor U', '  participant W as Web App', '  U->>+W: a<br/>b', '  W-->>-U: ok', '  U-xW: ', '  W-)U: z', '  Note over U,W: n', '  alt k', '  else l', '  end', '  autonumber']);
}
// --- builder
{
  const a = P('actor U\nparticipant W\nU -> W : a\nnote over U, W : n\nalt x\nW -> U : b\nelse y\nW -> U : c\nend\nactivate W').ast;
  const a2 = addPart(addPart(a)); eq('addPart: id unik', a2.parts.map((p) => p.id), ['U', 'W', 'P3', 'P4']);
  const r = removePart(a, 'W');
  eq('removePart: pesan/aktivasi hilang, catatan diperkecil', [r.parts.map((p) => p.id), r.stmts.map((s) => s.k), (r.stmts[0] as any).on], [['U'], ['note', 'block', 'else', 'end'], ['U']]);
  eq('removePart hasil valid', parse(serialize(r)).errors, []);
  const rn = renameId(a, 'W', 'Web')!; eq('renameId: rujukan ikut', [rn.parts[1], (rn.stmts[0] as any).to, (rn.stmts[3] as any).from], [{ id: 'Web', label: 'Web', kind: 'participant' }, 'Web', 'Web']);
  eq('renameId: id ganda / tidak valid ditolak', [renameId(a, 'W', 'U'), renameId(a, 'W', 'a b'), renameId(a, 'W', '')], [null, null, null]);
  eq('movePart', movePart(a, 'W', -1).parts.map((p) => p.id), ['W', 'U']);
  eq('movePart di tepi: tidak berubah', movePart(a, 'U', -1).parts.map((p) => p.id), ['U', 'W']);
  eq('blockSpan', blockSpan(a.stmts, 2), { start: 2, end: 6, elses: [4] });
  eq('blockSpan dari end', blockSpan(a.stmts, 6)!.start, 2);
  const u = removeStmt(a, 2); eq('removeStmt block: unwrap, isi tetap', u.stmts.map((s) => s.k), ['msg', 'note', 'msg', 'msg', 'activate']);
  eq('removeStmt end: unwrap juga', removeStmt(a, 6).stmts.map((s) => s.k), ['msg', 'note', 'msg', 'msg', 'activate']);
  eq('removeStmt msg biasa', removeStmt(a, 0).stmts.length, a.stmts.length - 1);
  eq('moveStmt: tukar pesan dan catatan', moveStmt(a, 0, 1)?.stmts.map((s) => s.k).slice(0, 2), ['note', 'msg']);
  eq('moveStmt: pesan melewati "else" (tetap valid)', moveStmt(a, 3, 1)?.stmts.map((s) => s.k).slice(2, 5), ['block', 'else', 'msg']);
  eq('moveStmt: "end" naik melewati satu pesan (pesan keluar blok, valid)', moveStmt(a, 6, -1)?.stmts.map((s) => s.k).slice(4, 7), ['else', 'end', 'msg']);
  eq('moveStmt: "else" turun melewati "end" ditolak', moveStmt(P('alt x\nA -> B\nelse y\nend').ast, 2, 1), null);
  eq('moveStmt: "end" naik di atas "block" ditolak', moveStmt(P('alt x\nend').ast, 1, -1), null);
  eq('moveStmt: blok turun melewati "end" ditolak', moveStmt(P('alt x\nend').ast, 0, 1), null);
  eq('moveStmt: batas', [moveStmt(a, 0, -1), moveStmt(a, a.stmts.length - 1, 1)], [null, null]);
  const ins = insertStmts(a, 1, blockPair('loop')); eq('insertStmts: sisip blok valid', [ins.stmts.slice(1, 3).map((s) => s.k), parse(serialize(ins)).errors], [['block', 'end'], []]);
  eq('newMsg memakai dua participant pertama', [newMsg(a).from, newMsg(a).to], ['U', 'W']);
  eq('apply menolak hasil tidak valid', apply(a, (c) => { c.stmts.splice(6, 1); }), null);
  eq('apply menerima hasil valid', apply(a, (c) => { (c.stmts[0] as any).text = 'baru'; })?.stmts[0], { k: 'msg', from: 'U', to: 'W', dashed: false, head: 'filled', text: 'baru' });
}
// --- warna per komponen
{
  const c = P('participant A #FF9900\nactor "Pengguna Akhir" as U #red\ndatabase DB #f90 order 3\nqueue Q <<x>> #lightblue\nparticipant Z');
  eq('warna participant: hex, nama, hex pendek, stereotype', c.ast.parts.map((p) => p.color), ['#ff9900', '#ff0000', '#ff9900', '#add8e6', undefined]);
  eq('warna participant: tanpa error', c.errors, []);
  eq('participant tanpa warna tidak punya properti color', 'color' in c.ast.parts[4], false);
  eq('warna tidak dikenal dilaporkan', P('participant A #notacolor').errors, [{ line: 1, msg: 'Warna tidak dikenal: #notacolor' }]);
  eq('label berisi # tidak dianggap warna', P('participant "Tim #1" as T').ast.parts[0], { id: 'T', label: 'Tim #1', kind: 'participant' });
  eq('deklarasi ulang menambah warna', P('A -> B\nactor A #blue').ast.parts[0], { id: 'A', label: 'A', kind: 'actor', color: '#0000ff' });

  const m = msgs('A -[#red]> B : x\nA --[#00f]>> B\nA -[#blue]-> B : y\nA -[#blue]--> B\nA -[#green]>x B : z\nA -> B : -[#red]> bukan warna');
  eq('warna panah: padat/putus/kepala', m.map((x: any) => [x.color, x.dashed, x.head]), [['#ff0000', false, 'filled'], ['#0000ff', true, 'open'], ['#0000ff', false, 'filled'], ['#0000ff', true, 'filled'], ['#008000', false, 'lost'], [undefined, false, 'filled']]);
  eq('warna panah: teks pesan tetap', m.map((x: any) => x.text), ['x', '', 'y', '', 'z', '-[#red]> bukan warna']);
  eq('warna panah tidak dikenal', P('A -[#zzz]> B').errors.map((e) => e.msg), ['Warna tidak dikenal: #zzz']);

  const n = P('note left of A #aqua : hai\nnote over A, B #ffcccc\nbaris\nend note\nref over A, B #pink : sub').ast.stmts as any[];
  eq('warna catatan', n.map((x) => [x.on, x.color, x.text]), [[['A'], '#00ffff', 'hai'], [['A', 'B'], '#ffcccc', 'baris'], [['A', 'B'], '#ffc0cb', 'sub']]);

  const b = P('alt #LightBlue kondisi\nA -> B\nelse x\nend\nloop#Gold #fef3c7\nend\nopt #zzz\nend').ast.stmts.filter((x) => x.k === 'block') as any[];
  eq('warna latar blok (garis diabaikan)', b.map((x) => [x.label, x.color]), [['kondisi', '#add8e6'], ['', '#fef3c7'], ['#zzz', undefined]]);
  eq('label blok berawalan # bukan warna tetap label', (P('alt #1 kasus\nend').ast.stmts[0] as any).label, '#1 kasus');

  // bolak-balik serialize -> parse
  const full = 'actor U #fde68a\nparticipant "Web App" as W #bfdbfe\nU -[#2563eb]> W : a\nW -[#dc2626]--> U : b\nW -[#00ff00]>>x U\nalt #fef3c7 ok\n  note over U, W #fecaca : n\nend';
  const ast1 = P(full).ast, out = serialize(ast1);
  eq('serialize memuat warna', [/actor U #fde68a/.test(out), /-\[#2563eb\]>/.test(out), /-\[#dc2626\]-->/.test(out), /alt #fef3c7 ok/.test(out), /note over U, W #fecaca : n/.test(out)], [true, true, true, true, true]);
  eq('round trip dengan warna', parse(out).ast, ast1);
  eq('round trip tanpa error', parse(out).errors, []);

  // renderer
  const svg = renderSvg(ast1);
  eq('render: warna dipakai', ['#fde68a', '#bfdbfe', '#2563eb', '#dc2626', '#fef3c7', '#fecaca'].map((c) => svg.includes(c)), [true, true, true, true, true, true]);
  eq('render: teks pada latar gelap jadi putih', renderSvg(P('participant A #000080').ast).includes('style="fill:#ffffff"'), true);
  eq('render: teks pada latar terang jadi gelap', renderSvg(P('participant A #ffff00').ast).includes('style="fill:#0f172a"'), true);
  eq('render tanpa warna tidak menambah style fill', renderSvg(P('A -> B\nnote over A : x').ast).includes('style="fill:'), false);
  eq('render: tidak ada atribut tak aman', /on\w+=|javascript:/i.test(svg), false);
  // builder
  const withColor = apply(ast1, (x) => { x.parts[0].color = '#112233'; });
  eq('builder: warna participant berubah', withColor?.parts[0].color, '#112233');
  eq('builder: hapus warna', apply(withColor!, (x) => { delete x.parts[0].color; })?.parts[0].color, undefined);
}
finish();
