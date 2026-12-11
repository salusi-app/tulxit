// Beautify dan minify SQL/HTML/CSS/JS/TS.
// Beautify memakai prettier/standalone dan sql-formatter (dimuat lazy). Minify CSS/HTML/SQL ditulis sendiri;
// minify JS memakai terser (lazy). Minify TypeScript tidak tersedia: ubah ke JS dulu.

export type Lang = 'sql' | 'html' | 'css' | 'js' | 'ts';
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'sql', label: 'SQL' }, { id: 'html', label: 'HTML' }, { id: 'css', label: 'CSS' }, { id: 'js', label: 'JavaScript' }, { id: 'ts', label: 'TypeScript' },
];
export const SQL_DIALECTS = ['sql', 'postgresql', 'mysql', 'mariadb', 'sqlite', 'transactsql', 'plsql', 'bigquery'] as const;
export type SqlDialect = (typeof SQL_DIALECTS)[number];

export interface BeautifyOptions { indent: number | 'tab'; dialect?: SqlDialect }

function firstLine(e: unknown): string {
  const any = e as { message?: string; loc?: { start?: { line: number; column: number } } };
  const msg = (any.message ?? String(e)).split('\n')[0].replace(/\s*\(\d+:\d+\)\s*$/, '');
  return any.loc?.start ? `${msg} (baris ${any.loc.start.line}, kolom ${any.loc.start.column})` : msg;
}

export async function beautify(lang: Lang, code: string, o: BeautifyOptions): Promise<string> {
  if (!code.trim()) throw new Error('Input kosong.');
  const tabWidth = o.indent === 'tab' ? 2 : o.indent;
  const useTabs = o.indent === 'tab';
  try {
    if (lang === 'sql') {
      const { format } = (await import('sql-formatter')) as any;
      return format(code, { language: o.dialect ?? 'sql', tabWidth, useTabs, keywordCase: 'upper' });
    }
    const prettier: any = await import('prettier/standalone');
    const plugins: any[] = [];
    let parser = 'babel';
    if (lang === 'js') { plugins.push(await import('prettier/plugins/babel'), await import('prettier/plugins/estree')); parser = 'babel'; }
    else if (lang === 'ts') { plugins.push(await import('prettier/plugins/typescript'), await import('prettier/plugins/estree')); parser = 'typescript'; }
    else if (lang === 'css') { plugins.push(await import('prettier/plugins/postcss')); parser = 'css'; }
    else { plugins.push(await import('prettier/plugins/html'), await import('prettier/plugins/postcss'), await import('prettier/plugins/babel'), await import('prettier/plugins/estree')); parser = 'html'; }
    const out: string = await (prettier.default ?? prettier).format(code, { parser, plugins, tabWidth, useTabs, printWidth: 100 });
    return out.replace(/\n$/, '');
  } catch (e) {
    throw new Error(`Gagal memformat ${lang.toUpperCase()}: ${firstLine(e)}`);
  }
}

export async function minify(lang: Lang, code: string): Promise<string> {
  if (!code.trim()) throw new Error('Input kosong.');
  if (lang === 'css') return minifyCss(code);
  if (lang === 'html') return minifyHtml(code);
  if (lang === 'sql') return minifySql(code);
  if (lang === 'ts') throw new Error('Minify TypeScript belum tersedia. Kompilasi ke JavaScript dulu, lalu minify di tab JavaScript.');
  try {
    const { minify: terser } = (await import('terser')) as any;
    const r = await terser(code, { compress: true, mangle: true });
    if (!r.code) throw new Error('Hasil kosong.');
    return r.code as string;
  } catch (e) {
    const x = e as { message?: string; line?: number; col?: number };
    throw new Error(`Gagal minify JavaScript: ${x.message ?? e}${x.line ? ` (baris ${x.line}, kolom ${x.col})` : ''}`);
  }
}

// ---------- CSS ----------
export function minifyCss(src: string): string {
  let out = '', i = 0, depth = 0, space = false;
  const noAfter = '{};,>~(';
  const noBefore = '{};,>~)';
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') { const j = src.indexOf('*/', i + 2); i = j === -1 ? src.length : j + 2; space = out !== '' ? space || false : false; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
      if (space && out && !noAfter.includes(out[out.length - 1]) && out[out.length - 1] !== ':') out += ' ';
      space = false;
      out += src.slice(i, j + 1); i = j + 1; continue;
    }
    if (/\s/.test(c)) { space = true; i++; continue; }
    if (space && out) {
      const prev = out[out.length - 1];
      let need = true;
      if (noAfter.includes(prev) || noBefore.includes(c) || prev === ':') need = false;
      if (depth === 0 && (c === '+' || prev === '+')) need = false; // kombinator selektor; di dalam kurung (calc) spasi wajib
      if (c === ':' && need) {
        // Titik dua setelah spasi: di deklarasi ("color : red") spasi dibuang; di selektor ("a :hover") spasi bermakna dan dipertahankan.
        const next = src.slice(i).search(/[{;}]/);
        if (depth > 0 || next === -1 || src[i + next] !== '{') need = false;
      }
      if (need) out += ' ';
    }
    space = false;
    if (c === '(') depth++;
    if (c === ')') depth = Math.max(0, depth - 1);
    if (c === '}' && out.endsWith(';')) out = out.slice(0, -1);
    out += c; i++;
  }
  return out.trim();
}

// ---------- SQL ----------
export function minifySql(src: string): string {
  let out = '', i = 0, space = false;
  const push = (s: string) => {
    if (space && out) {
      const prev = out[out.length - 1];
      if (!(',;('.includes(prev) || ',;)'.includes(s[0]))) out += ' ';
    }
    space = false;
    out += s;
  };
  while (i < src.length) {
    const c = src[i];
    if (c === '-' && src[i + 1] === '-') { const j = src.indexOf('\n', i); i = j === -1 ? src.length : j; space = true; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const j = src.indexOf('*/', i + 2);
      const end = j === -1 ? src.length : j + 2;
      const block = src.slice(i, end);
      if (/^\/\*[!+]/.test(block)) push(block); else space = true;
      i = end; continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < src.length) { if (src[j] === c) { if (src[j + 1] === c) { j += 2; continue; } break; } j += src[j] === '\\' && c !== '`' ? 2 : 1; }
      push(src.slice(i, j + 1)); i = j + 1; continue;
    }
    if (/\s/.test(c)) { space = true; i++; continue; }
    push(c); i++;
  }
  return out.trim();
}

// ---------- HTML ----------
export function minifyHtml(src: string): string {
  const keep: string[] = [];
  const stash = (m: string, tag: string) => {
    let body = m;
    if (/^<style/i.test(m)) body = m.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/i, (_, a: string, b: string, c: string) => a + minifyCss(b) + c);
    else if (/^<script/i.test(m)) body = m.replace(/(<script[^>]*>)([\s\S]*?)(<\/script>)/i, (_, a: string, b: string, c: string) => a + b.trim() + c);
    void tag;
    keep.push(body);
    return `\u0000${keep.length - 1}\u0000`;
  };
  let s = src.replace(/<(pre|textarea|script|style)\b[\s\S]*?<\/\1\s*>/gi, (m, t: string) => stash(m, t));
  s = s.replace(/<!--(?!\[if|<!\[endif)[\s\S]*?-->/g, '');
  // Tag dirapikan (spasi antaratribut) tanpa menyentuh isi atribut; teks di antara tag dikompres.
  const normText = (t: string) => {
    if (!t.trim()) return /\n/.test(t) ? '' : t ? ' ' : '';
    return t.replace(/^\s*\n\s*/, '').replace(/\s*\n\s*$/, '').replace(/\s+/g, ' ');
  };
  const flush = (t: string) => t.split(/(\u0000\d+\u0000)/).map((x) => (/^\u0000\d+\u0000$/.test(x) ? x : normText(x))).join('');
  let out = '', text = '', i = 0;
  while (i < s.length) {
    if (s[i] === '<' && /[A-Za-z\/!]/.test(s[i + 1] ?? '')) {
      out += flush(text); text = '';
      let j = i + 1, tag = '<', q = '';
      while (j < s.length) {
        const c = s[j];
        if (q) { tag += c; if (c === q) q = ''; }
        else if (c === '"' || c === "'") { q = c; tag += c; }
        else if (c === '>') { tag += c; break; }
        else if (/\s/.test(c)) { if (!/\s$/.test(tag)) tag += ' '; }
        else tag += c;
        j++;
      }
      out += tag.replace(/ +\/?>$/, (m) => (m.endsWith('/>') ? '/>' : '>'));
      i = j + 1;
    } else { text += s[i]; i++; }
  }
  out = (out + flush(text)).trim();
  out = out.replace(/\u0000(\d+)\u0000/g, (_, n: string) => keep[Number(n)]);
  return out;
}
