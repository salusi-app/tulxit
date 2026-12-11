// XML tanpa dependensi: parser dengan pesan error baris:kolom, beautify, minify, dan konversi dari/ke objek JS.

export type XNode =
  | { t: 'el'; name: string; attrs: [string, string][]; children: XNode[] }
  | { t: 'text'; v: string }
  | { t: 'cdata'; v: string }
  | { t: 'comment'; v: string }
  | { t: 'pi'; v: string }
  | { t: 'doctype'; v: string };

export class XmlError extends Error {
  constructor(msg: string, readonly line: number, readonly col: number) {
    super(`${msg} (baris ${line}, kolom ${col})`);
  }
}

const NAME = /^[A-Za-z_:][\w:.\-]*/;
const ENTITY_OK = /^&(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z_][\w.-]*);/;

export function parseXml(src: string): XNode[] {
  if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
  const at = (i: number): [number, number] => {
    const before = src.slice(0, i).split('\n');
    return [before.length, before[before.length - 1].length + 1];
  };
  const err = (msg: string, i: number): never => { const [l, c] = at(i); throw new XmlError(msg, l, c); };
  const top: XNode[] = [];
  const stack: { node: Extract<XNode, { t: 'el' }>; pos: number }[] = [];
  const add = (n: XNode) => (stack.length ? stack[stack.length - 1].node.children : top).push(n);
  let i = 0, roots = 0;

  while (i < src.length) {
    if (src[i] !== '<') {
      let j = src.indexOf('<', i);
      if (j === -1) j = src.length;
      const text = src.slice(i, j);
      if (!stack.length) { if (text.trim()) err('Teks di luar elemen root', i + text.search(/\S/)); }
      else {
        for (let k = text.indexOf('&'); k !== -1; k = text.indexOf('&', k + 1)) {
          if (!ENTITY_OK.test(text.slice(k))) err('Karakter "&" harus ditulis &amp; (atau entity yang valid)', i + k);
        }
        add({ t: 'text', v: text });
      }
      i = j;
      continue;
    }
    if (src.startsWith('<!--', i)) {
      const j = src.indexOf('-->', i + 4);
      if (j === -1) err('Komentar belum ditutup dengan -->', i);
      add({ t: 'comment', v: src.slice(i + 4, j) });
      i = j + 3;
    } else if (src.startsWith('<![CDATA[', i)) {
      if (!stack.length) err('CDATA di luar elemen root', i);
      const j = src.indexOf(']]>', i + 9);
      if (j === -1) err('CDATA belum ditutup dengan ]]>', i);
      add({ t: 'cdata', v: src.slice(i + 9, j) });
      i = j + 3;
    } else if (src.startsWith('<?', i)) {
      const j = src.indexOf('?>', i + 2);
      if (j === -1) err('Instruksi pemrosesan belum ditutup dengan ?>', i);
      add({ t: 'pi', v: src.slice(i + 2, j) });
      i = j + 2;
    } else if (src.startsWith('<!', i)) {
      let depth = 0, j = i + 2;
      for (; j < src.length; j++) { const c = src[j]; if (c === '[') depth++; else if (c === ']') depth--; else if (c === '>' && depth <= 0) break; }
      if (j >= src.length) err('Deklarasi <! belum ditutup', i);
      add({ t: 'doctype', v: src.slice(i + 2, j) });
      i = j + 1;
    } else if (src.startsWith('</', i)) {
      const m = /^<\/([^\s>]+)\s*>/.exec(src.slice(i));
      if (!m) err('Tag penutup tidak valid', i);
      const open = stack.pop();
      if (!open) err(`Tag penutup </${m![1]}> tanpa tag pembuka`, i);
      if (open!.node.name !== m![1]) {
        const [l] = at(open!.pos);
        err(`Tag penutup </${m![1]}> tidak cocok dengan <${open!.node.name}> yang dibuka di baris ${l}`, i);
      }
      i += m![0].length;
    } else {
      const nm = NAME.exec(src.slice(i + 1));
      if (!nm) err('Nama tag tidak valid setelah "<"', i);
      const el: Extract<XNode, { t: 'el' }> = { t: 'el', name: nm![0], attrs: [], children: [] };
      let j = i + 1 + nm![0].length;
      for (;;) {
        const ws = /^\s*/.exec(src.slice(j))![0].length;
        j += ws;
        if (j >= src.length) err(`Tag <${el.name}> belum ditutup dengan >`, i);
        if (src[j] === '>' || src.startsWith('/>', j)) break;
        const an = NAME.exec(src.slice(j));
        if (!an) err(`Karakter tak terduga "${src[j]}" di dalam tag <${el.name}>`, j);
        if (!ws) err('Atribut harus dipisahkan spasi', j);
        j += an![0].length;
        const eq = /^\s*=\s*/.exec(src.slice(j));
        if (!eq) err(`Atribut "${an![0]}" harus punya nilai (${an![0]}="...")`, j);
        j += eq![0].length;
        const q = src[j];
        if (q !== '"' && q !== "'") err(`Nilai atribut "${an![0]}" harus dalam tanda kutip`, j);
        const end = src.indexOf(q, j + 1);
        if (end === -1) err(`Nilai atribut "${an![0]}" belum ditutup`, j);
        const val = src.slice(j + 1, end);
        if (val.includes('<')) err(`Nilai atribut "${an![0]}" tidak boleh memuat "<"`, j + 1 + val.indexOf('<'));
        if (el.attrs.some(([k]) => k === an![0])) err(`Atribut "${an![0]}" muncul dua kali`, j);
        el.attrs.push([an![0], val]);
        j = end + 1;
      }
      if (!stack.length) { if (++roots > 1) err('Dokumen XML hanya boleh punya satu elemen root', i); }
      add(el);
      if (src[j] === '>') { stack.push({ node: el, pos: i }); i = j + 1; } else i = j + 2;
    }
  }
  if (stack.length) {
    const open = stack[stack.length - 1];
    const [l] = at(open.pos);
    err(`Tag <${open.node.name}> yang dibuka di baris ${l} belum ditutup`, src.length);
  }
  if (!roots) err('Tidak ada elemen root', 0);
  return top;
}

const attrOut = (v: string) => v.replace(/"/g, '&quot;');
const isWs = (n: XNode) => n.t === 'text' && !n.v.trim();
const hasText = (n: XNode) => (n.t === 'text' && !!n.v.trim()) || n.t === 'cdata';

function inline(n: XNode): string {
  switch (n.t) {
    case 'text': return n.v;
    case 'cdata': return `<![CDATA[${n.v}]]>`;
    case 'comment': return `<!--${n.v}-->`;
    case 'pi': return `<?${n.v}?>`;
    case 'doctype': return `<!${n.v}>`;
    case 'el': {
      const open = `<${n.name}${n.attrs.map(([k, v]) => ` ${k}="${attrOut(v)}"`).join('')}`;
      return n.children.length ? `${open}>${n.children.map(inline).join('')}</${n.name}>` : `${open}/>`;
    }
  }
}

export function beautifyXml(nodes: XNode[], indent: string): string {
  const lines: string[] = [];
  const walk = (n: XNode, d: number) => {
    const pad = indent.repeat(d);
    if (n.t !== 'el') { if (!isWs(n)) lines.push(pad + (n.t === 'text' ? n.v.trim() : inline(n))); return; }
    const kids = n.children;
    const mixed = kids.some(hasText) && kids.some((k) => k.t === 'el' || k.t === 'comment');
    const onlyText = kids.length > 0 && kids.every((k) => k.t === 'text' || k.t === 'cdata');
    if (!kids.length || kids.every(isWs)) lines.push(pad + inline({ ...n, children: [] }));
    else if (mixed) lines.push(pad + inline(n));
    else if (onlyText) {
      const txt = kids.map((k) => (k.t === 'text' ? k.v : inline(k))).join('').trim();
      lines.push(`${pad}${inline({ ...n, children: [] }).replace(/\/>$/, '>')}${txt}</${n.name}>`);
    } else {
      lines.push(`${pad}${inline({ ...n, children: [] }).replace(/\/>$/, '>')}`);
      for (const k of kids) walk(k, d + 1);
      lines.push(`${pad}</${n.name}>`);
    }
  };
  nodes.forEach((n) => walk(n, 0));
  return lines.join('\n');
}

export function minifyXml(nodes: XNode[]): string {
  const strip = (n: XNode): XNode | null => {
    if (n.t === 'comment') return null;
    if (n.t !== 'el') return n;
    const kids = n.children;
    const mixed = kids.some(hasText) && kids.some((k) => k.t === 'el');
    const kept = (mixed || kids.every((k) => k.t === 'text' || k.t === 'cdata') ? kids : kids.filter((k) => !isWs(k))).map(strip).filter((k): k is XNode => !!k);
    return { ...n, children: kept };
  };
  return nodes.map(strip).filter((n): n is XNode => !!n && !isWs(n)).map(inline).join('');
}

// ---------- Konversi XML <-> objek JS ----------
const decode = (s: string) => s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (m, g: string) =>
  g[0] === '#' ? String.fromCodePoint(g[1] === 'x' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10)) : ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" } as Record<string, string>)[g]);
const escText = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s: string) => escText(s).replace(/"/g, '&quot;');

export function inferType(s: string): string | number | boolean {
  if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(s) && Number.isFinite(Number(s))) return Number(s);
  if (s === 'true') return true;
  if (s === 'false') return false;
  return s;
}

function elToJs(el: Extract<XNode, { t: 'el' }>, infer: boolean): unknown {
  const val = (s: string) => (infer ? inferType(s) : s);
  const obj: Record<string, unknown> = {};
  for (const [k, v] of el.attrs) obj[`@${k}`] = val(decode(v));
  let text = '';
  let hasEl = false;
  for (const c of el.children) {
    if (c.t === 'text') text += c.v;
    else if (c.t === 'cdata') text += c.v;
    else if (c.t === 'el') {
      hasEl = true;
      const v = elToJs(c, infer);
      if (c.name in obj) obj[c.name] = Array.isArray(obj[c.name]) && (obj as any)[`__arr_${c.name}`] ? [...(obj[c.name] as unknown[]), v] : [obj[c.name], v];
      else obj[c.name] = v;
      if (Array.isArray(obj[c.name])) Object.defineProperty(obj, `__arr_${c.name}`, { value: true, enumerable: false, configurable: true });
    }
  }
  const t = decode(text).trim();
  if (!el.attrs.length && !hasEl) return t ? val(t) : '';
  if (t) obj['#text'] = val(t);
  return obj;
}

export function xmlToJs(nodes: XNode[], infer = false): unknown {
  const root = nodes.find((n): n is Extract<XNode, { t: 'el' }> => n.t === 'el');
  if (!root) throw new Error('Tidak ada elemen root.');
  return { [root.name]: elToJs(root, infer) };
}

const safeName = (k: string) => {
  const s = k.replace(/[^\w:.\-]/g, '_');
  return /^[A-Za-z_:]/.test(s) ? s : `_${s}`;
};

function jsToEl(name: string, v: unknown): XNode[] {
  if (Array.isArray(v)) return v.flatMap((x) => jsToEl(name, x));
  const el: Extract<XNode, { t: 'el' }> = { t: 'el', name: safeName(name), attrs: [], children: [] };
  if (v === null || v === undefined) return [el];
  if (typeof v !== 'object') { el.children.push({ t: 'text', v: escText(String(v)) }); return [el]; }
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
    if (k.startsWith('@')) el.attrs.push([safeName(k.slice(1)), escAttr(String(x ?? ''))]);
    else if (k === '#text') el.children.push({ t: 'text', v: escText(String(x ?? '')) });
    else el.children.push(...jsToEl(k, x));
  }
  return [el];
}

/** Nilai JS -> pohon XML. Objek satu kunci menjadi root; selain itu dibungkus <root>. */
export function jsToXml(value: unknown): XNode[] {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const keys = Object.keys(value as object);
    if (keys.length === 1 && !keys[0].startsWith('@') && keys[0] !== '#text' && !Array.isArray((value as any)[keys[0]])) return jsToEl(keys[0], (value as any)[keys[0]]);
  }
  if (Array.isArray(value)) return jsToEl('root', { item: value });
  return jsToEl('root', value);
}

export const xmlDeclaration = '<?xml version="1.0" encoding="UTF-8"?>';
