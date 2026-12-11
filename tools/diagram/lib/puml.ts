// Sequence diagram PlantUML (SUBSET) ditulis sendiri, tanpa dependensi dan tanpa Java/server.
// Bukan mesin PlantUML resmi: hanya sintaks di bawah yang dikenali; baris lain dilaporkan sebagai error (nomor baris).
// Didukung: participant/actor/boundary/control/entity/database/collections/queue, pesan (-> --> ->> -->> ->x <- ...),
// ++ ** !! (ke penerima) dan -- (ke pengirim, untuk balasan), activate/deactivate/destroy, return, alt/opt/loop/par/break/critical/group + else/also/end,
// note/rnote/hnote/ref (left of / right of / over, satu atau banyak baris), == pemisah ==, ... jeda ..., |||, autonumber, title, hide footbox.
// Warna: participant ... #warna, panah A -[#warna]> B, note ... #warna, blok alt #warna (latar). Warna = hex 3/6 digit atau nama warna CSS.
// skinparam, !pragma/!theme, hide/show lain, scale, header/footer, legend hanya diabaikan.

import { parseColor } from './colors';

export type Kind = 'participant' | 'actor' | 'boundary' | 'control' | 'entity' | 'database' | 'collections' | 'queue';
export const KINDS: Kind[] = ['participant', 'actor', 'boundary', 'control', 'entity', 'database', 'collections', 'queue'];
export type Head = 'filled' | 'open' | 'lost';
export type BlockType = 'alt' | 'opt' | 'loop' | 'par' | 'break' | 'critical' | 'group';
export const BLOCKS: BlockType[] = ['alt', 'opt', 'loop', 'par', 'break', 'critical', 'group'];
export type Act = '++' | '--' | '**' | '!!';

export interface Part { id: string; label: string; kind: Kind; color?: string }
export interface Msg { k: 'msg'; from: string; to: string; dashed: boolean; head: Head; text: string; act?: Act; color?: string }
export type Stmt =
  | Msg
  | { k: 'note'; shape: 'note' | 'ref'; side: 'left' | 'right' | 'over'; on: string[]; text: string; color?: string }
  | { k: 'block'; type: BlockType; label: string; color?: string }
  | { k: 'else'; word: 'else' | 'also'; label: string }
  | { k: 'end' }
  | { k: 'activate' | 'deactivate' | 'destroy'; who: string }
  | { k: 'divider'; text: string }
  | { k: 'delay'; text: string }
  | { k: 'space'; px: number }
  | { k: 'autonumber'; start: number; step: number };
export interface Ast { title: string; parts: Part[]; stmts: Stmt[]; footbox: boolean }
export interface PErr { line: number; msg: string }
export interface ParseResult { ast: Ast; errors: PErr[] }

export const MAX_CODE_CHARS = 200_000;
const ID = '[\\p{L}\\p{N}_.$]+';
const NAME = `(?:"[^"]+"|${ID})`;
const ARROW = '(?:[xo]?<{1,2}-{1,2}|-{1,2}>{1,2}[xo]?|-{1,2}x)';
const MSG = new RegExp(`^(${NAME})\\s*(${ARROW})\\s*(${NAME})(?:\\s*(\\+\\+|--|\\*\\*|!!))?\\s*(?::\\s*(.*))?$`, 'u');
const DECL = new RegExp(`^(${KINDS.join('|')})\\s+(.+)$`, 'iu');
const IDRE = new RegExp(`^${ID}$`, 'u');
const NOTE = new RegExp(`^(note|rnote|hnote|ref)\\s+(left|right|over)\\s*(?:of\\s+)?(.*?)\\s*(?::\\s*(.*))?$`, 'iu');
const unq = (s: string) => (s.startsWith('"') ? s.slice(1, -1) : s);
const sameId = (s: string) => IDRE.test(s);
export const q = (s: string) => (sameId(s) ? s : `"${s}"`);

function arrowInfo(a: string): { left: boolean; dashed: boolean; head: Head } {
  const left = a.includes('<');
  const dashed = a.includes('--');
  let head: Head = 'filled';
  if (left) { if (a[0] === 'x') head = 'lost'; else if (a.startsWith('<<') || a.startsWith('x<<') || a.startsWith('o<<')) head = 'open'; }
  else { if (/x$/.test(a)) head = 'lost'; else if (/>>[xo]?$/.test(a)) head = 'open'; }
  return { left, dashed, head };
}

export function parse(code: string): ParseResult {
  const errors: PErr[] = [];
  const ast: Ast = { title: '', parts: [], stmts: [], footbox: true };
  if (code.length > MAX_CODE_CHARS) { errors.push({ line: 1, msg: `Kode terlalu panjang (maksimal ${MAX_CODE_CHARS} karakter).` }); return { ast, errors }; }
  const L = code.replace(/\r\n?/g, '\n').split('\n');
  const err = (line: number, msg: string) => errors.push({ line, msg });
  const ensure = (id: string) => { if (!ast.parts.some((p) => p.id === id)) ast.parts.push({ id, label: id, kind: 'participant' }); return id; };
  const calls: { from: string; to: string }[] = [];
  let depth = 0, inBlockComment = false, skinBlock = false, started = false, ended = false, last: Stmt | null = null;
  const push = (s: Stmt) => { ast.stmts.push(s); last = s; };

  for (let i = 0; i < L.length; i++) {
    const no = i + 1; let s = L[i].trim();
    if (inBlockComment) { if (s.includes("'/")) inBlockComment = false; continue; }
    if (s.startsWith("/'")) { if (!s.includes("'/")) inBlockComment = true; continue; }
    if (!s || s.startsWith("'")) continue;
    if (skinBlock) { if (s.startsWith('}')) skinBlock = false; continue; }
    if (/^@startuml\b/i.test(s)) { if (started) err(no, '@startuml kedua: hanya satu diagram per kode.'); started = true; continue; }
    if (/^@enduml\b/i.test(s)) { ended = true; continue; }
    if (ended) { err(no, 'Ada isi setelah @enduml.'); break; }
    if (/^(skinparam|!|hide\s+(?!footbox)|show\s+(?!footbox)|scale|header|footer|legend|newpage|mainframe|caption)/i.test(s)) { if (/^skinparam\b.*\{\s*$/i.test(s)) skinBlock = true; continue; }
    let m: RegExpMatchArray | null;
    if ((m = s.match(/^(hide|show)\s+footbox$/i))) { ast.footbox = m[1].toLowerCase() === 'show'; continue; }
    if ((m = s.match(/^title\s+(.+)$/i))) { ast.title = m[1].trim(); continue; }
    if ((m = s.match(/^autonumber(?:\s+(\d+))?(?:\s+(\d+))?$/i))) { push({ k: 'autonumber', start: m[1] ? +m[1] : 1, step: m[2] ? +m[2] : 1 }); continue; }
    if (/^autonumber\s+(stop|resume|inc)/i.test(s)) continue;
    if ((m = s.match(DECL))) {
      const kind = m[1].toLowerCase() as Kind;
      let rest = m[2].replace(/\s+order\s+\d+/i, '').trim();
      let color: string | undefined, badColor = '';
      for (let k = 0; k < 3; k++) { // warna dan stereotype boleh berurutan di akhir baris
        const cm = rest.match(/\s+#([0-9A-Za-z]+)$/);
        if (cm) { const c = parseColor(cm[1]); if (c) color = color ?? c; else badColor = badColor || cm[1]; rest = rest.slice(0, cm.index).trim(); continue; }
        const sm = rest.match(/\s*<<.*>>$/);
        if (sm) { rest = rest.slice(0, sm.index).trim(); continue; }
        break;
      }
      if (badColor) err(no, `Warna tidak dikenal: #${badColor}`);
      let id = '', label = '', r: RegExpMatchArray | null;
      if ((r = rest.match(new RegExp(`^"([^"]+)"\\s+as\\s+(${ID})$`, 'u')))) { id = r[2]; label = r[1]; }
      else if ((r = rest.match(new RegExp(`^(${ID})\\s+as\\s+"([^"]+)"$`, 'u')))) { id = r[1]; label = r[2]; }
      else if ((r = rest.match(/^"([^"]+)"$/))) { id = label = r[1]; }
      else if (IDRE.test(rest)) { id = label = rest; }
      else { err(no, `Deklarasi ${kind} tidak valid: ${s}`); continue; }
      const ex = ast.parts.find((p) => p.id === id);
      if (ex) { ex.kind = kind; ex.label = label; if (color) ex.color = color; } else ast.parts.push(color ? { id, label, kind, color } : { id, label, kind });
      continue;
    }
    if ((m = s.match(/^==\s*(.*?)\s*==$/))) { push({ k: 'divider', text: m[1] }); continue; }
    if ((m = s.match(/^\.\.\.\s*(.*?)\s*(?:\.\.\.)?$/)) && s.startsWith('...')) { push({ k: 'delay', text: m[1] }); continue; }
    if ((m = s.match(/^\|\|\|$/))) { push({ k: 'space', px: 25 }); continue; }
    if ((m = s.match(/^\|\|(\d+)\|\|$/))) { push({ k: 'space', px: Math.min(400, +m[1]) }); continue; }
    if (/^end$/i.test(s)) { if (depth <= 0) err(no, '"end" tanpa blok yang dibuka.'); else depth--; push({ k: 'end' }); continue; }
    if ((m = s.match(/^(else|also)\b\s*(.*)$/i))) { if (depth <= 0) err(no, `"${m[1]}" di luar blok.`); push({ k: 'else', word: m[1].toLowerCase() as 'else' | 'also', label: m[2].trim() }); continue; }
    if ((m = s.match(/^(alt|opt|loop|par|break|critical|group)\b(#[0-9A-Za-z]+)?\s*(.*)$/i))) {
      depth++; let label = m[3].trim(), color: string | undefined; // alt#Garis #Latar label: warna garis dikenali tetapi diabaikan
      if (m[2] && !parseColor(m[2])) err(no, `Warna tidak dikenal: ${m[2]}`);
      const bm = label.match(/^#([0-9A-Za-z]+)(?:\s+(.*))?$/);
      if (bm && parseColor(bm[1])) { color = parseColor(bm[1])!; label = (bm[2] ?? '').trim(); }
      const blk: Stmt = { k: 'block', type: m[1].toLowerCase() as BlockType, label }; if (color) blk.color = color;
      push(blk); continue;
    }
    if ((m = s.match(new RegExp(`^(activate|deactivate|destroy)\\s+(${NAME})(?:\\s+#\\w+)?$`, 'iu')))) {
      const who = ensure(unq(m[2])); const k = m[1].toLowerCase() as 'activate' | 'deactivate' | 'destroy';
      const lm = last as Stmt | null;
      if (k === 'activate' && lm && lm.k === 'msg' && lm.to === who && lm.act !== '++') calls.push({ from: lm.from, to: lm.to });
      push({ k, who }); continue;
    }
    if ((m = s.match(/^return\b\s*(.*)$/i))) {
      const c = calls.pop();
      if (!c) { err(no, '"return" tanpa pemanggilan yang diaktifkan (pakai ++ atau activate).'); continue; }
      push({ k: 'msg', from: c.to, to: c.from, dashed: true, head: 'filled', text: m[1].trim() });
      push({ k: 'deactivate', who: c.to }); continue;
    }
    if ((m = s.match(NOTE))) {
      const shape = m[1].toLowerCase() === 'ref' ? 'ref' : 'note';
      const side = m[2].toLowerCase() as 'left' | 'right' | 'over';
      let target = m[3], ncolor: string | undefined;
      const nc = target.match(/\s+#([0-9A-Za-z]+)$/);
      if (nc) { ncolor = parseColor(nc[1]) ?? undefined; if (!ncolor) err(no, `Warna tidak dikenal: #${nc[1]}`); target = target.slice(0, nc.index); }
      const on = target.split(',').map((x) => unq(x.trim())).filter(Boolean);
      if (!on.length) { err(no, 'Catatan perlu target, mis. "note left of A : teks".'); continue; }
      if (shape === 'ref' && side !== 'over') { err(no, '"ref" hanya mendukung "over".'); continue; }
      let text = m[4];
      if (text === undefined) {
        const buf: string[] = []; let j = i + 1, closed = false;
        for (; j < L.length; j++) { if (/^\s*(end\s*note|endnote|end\s*ref|endref)\s*$/i.test(L[j])) { closed = true; break; } buf.push(L[j].trim()); }
        if (!closed) { err(no, 'Catatan banyak baris tidak ditutup ("end note").'); break; }
        text = buf.join('\\n'); i = j;
      }
      on.forEach(ensure);
      if (side !== 'over' && on.length > 1) { err(no, 'Catatan left/right hanya untuk satu participant.'); continue; }
      push(ncolor ? { k: 'note', shape, side, on, text: text.trim(), color: ncolor } : { k: 'note', shape, side, on, text: text.trim() }); continue;
    }
    let arrowColor: string | undefined, ms = s;
    { // warna panah: A -[#red]> B (garis putus: --[#red]> atau -[#red]-->)
      const ci = s.indexOf(':'), head = ci < 0 ? s : s.slice(0, ci);
      const cm = head.match(/(-{1,2})\[#([0-9A-Za-z]+)\](-{0,2})(?=[>x])/);
      if (cm) {
        arrowColor = parseColor(cm[2]) ?? undefined;
        if (!arrowColor) { err(no, `Warna tidak dikenal: #${cm[2]}`); continue; }
        ms = head.replace(cm[0], cm[1].length >= 2 || cm[3].length >= 2 ? '--' : '-') + (ci < 0 ? '' : s.slice(ci));
      }
    }
    if ((m = ms.match(MSG))) {
      const ai = arrowInfo(m[2]); const a = ensure(unq(m[1])), b = ensure(unq(m[3]));
      const msg: Msg = { k: 'msg', from: ai.left ? b : a, to: ai.left ? a : b, dashed: ai.dashed, head: ai.head, text: (m[5] ?? '').trim() };
      if (m[4]) msg.act = m[4] as Act;
      if (arrowColor) msg.color = arrowColor;
      if (msg.act === '++' || msg.act === '**') calls.push({ from: msg.from, to: msg.to });
      push(msg); continue;
    }
    err(no, `Sintaks tidak dikenali: ${s.length > 60 ? s.slice(0, 57) + '…' : s}`);
  }
  if (depth > 0) err(L.length, `${depth} blok belum ditutup dengan "end".`);
  return { ast, errors };
}

const arrowStr = (m: Msg) => {
  const tail = m.head === 'filled' ? '>' : m.head === 'open' ? '>>' : '>x';
  return m.color ? `-[${m.color}]${m.dashed ? '--' : ''}${tail}` : (m.dashed ? '--' : '-') + tail;
};

/** Kode kanonik dari AST; parse(serialize(ast)) menghasilkan AST yang setara. Semua participant dideklarasikan eksplisit. */
export function serialize(ast: Ast): string {
  const out: string[] = ['@startuml'];
  if (ast.title) out.push(`title ${ast.title}`);
  if (!ast.footbox) out.push('hide footbox');
  for (const p of ast.parts) {
    const col = p.color ? ` ${p.color}` : '';
    if (p.label === p.id) out.push(`${p.kind} ${q(p.id)}${col}`);
    else if (sameId(p.id)) out.push(`${p.kind} "${p.label}" as ${p.id}${col}`);
    else out.push(`${p.kind} ${q(p.id)}${col}`); // id tak valid: label mengikuti id
  }
  let d = 0; const ind = () => '  '.repeat(d);
  for (const s of ast.stmts) {
    switch (s.k) {
      case 'msg': out.push(`${ind()}${q(s.from)} ${arrowStr(s)} ${q(s.to)}${s.act ? ' ' + s.act : ''}${s.text ? ' : ' + s.text : ''}`); break;
      case 'note': out.push(`${ind()}${s.shape} ${s.side}${s.side === 'over' ? '' : ' of'} ${s.on.map(q).join(', ')}${s.color ? ' ' + s.color : ''} : ${s.text}`); break;
      case 'block': out.push(`${ind()}${s.type}${s.color ? ' ' + s.color : ''}${s.label ? ' ' + s.label : ''}`); d++; break;
      case 'else': out.push(`${'  '.repeat(Math.max(0, d - 1))}${s.word}${s.label ? ' ' + s.label : ''}`); break;
      case 'end': d = Math.max(0, d - 1); out.push(`${ind()}end`); break;
      case 'activate': case 'deactivate': case 'destroy': out.push(`${ind()}${s.k} ${q(s.who)}`); break;
      case 'divider': out.push(`${ind()}== ${s.text} ==`); break;
      case 'delay': out.push(`${ind()}...${s.text ? s.text + '...' : ''}`); break;
      case 'space': out.push(`${ind()}||${s.px}||`); break;
      case 'autonumber': out.push(`${ind()}autonumber ${s.start} ${s.step}`); break;
    }
  }
  out.push('@enduml');
  return out.join('\n');
}

/** Teks Mermaid (sequenceDiagram) dari AST, untuk disalin ke tool yang mendukung Mermaid. */
export function toMermaid(ast: Ast): string {
  const mid = (s: string) => s.replace(/[^\p{L}\p{N}_]/gu, '_').replace(/^(\d)/, '_$1') || '_';
  const tx = (s: string) => s.replace(/\\n/g, '<br/>').replace(/;/g, '#59;');
  const out: string[] = ['sequenceDiagram'];
  if (ast.title) out.push(`  title ${tx(ast.title)}`);
  for (const p of ast.parts) out.push(`  ${p.kind === 'actor' ? 'actor' : 'participant'} ${mid(p.id)}${mid(p.id) === p.label ? '' : ' as ' + tx(p.label)}`);
  const first = mid(ast.parts[0]?.id ?? 'A'), lastP = mid(ast.parts[ast.parts.length - 1]?.id ?? 'A');
  for (const s of ast.stmts) {
    switch (s.k) {
      case 'autonumber': out.push('  autonumber'); break;
      case 'msg': {
        const a = s.dashed ? '--' : '-'; const arrow = s.head === 'lost' ? a + 'x' : s.head === 'open' ? a + ')' : a + '>>';
        out.push(`  ${mid(s.from)}${arrow}${s.act === '++' ? '+' : s.act === '--' ? '-' : ''}${mid(s.to)}: ${tx(s.text)}`); break;
      }
      case 'note': out.push(`  Note ${s.side === 'over' ? 'over' : s.side + ' of'} ${s.on.map(mid).join(',')}: ${tx(s.text)}`); break;
      case 'block': out.push(`  ${s.type === 'group' ? 'opt' : s.type}${s.label ? ' ' + tx(s.label) : ''}`); break;
      case 'else': out.push(`  ${s.word === 'also' ? 'and' : 'else'}${s.label ? ' ' + tx(s.label) : ''}`); break;
      case 'end': out.push('  end'); break;
      case 'activate': case 'deactivate': out.push(`  ${s.k} ${mid(s.who)}`); break;
      case 'divider': case 'delay': if (s.text) out.push(`  Note over ${first},${lastP}: ${tx(s.text)}`); break;
      case 'destroy': case 'space': break;
    }
  }
  return out.join('\n');
}
