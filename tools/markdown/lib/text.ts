// Fungsi teks murni untuk editor Markdown: front matter, daftar isi, dan operasi toolbar.

export interface FrontMatter { entries: [string, string][]; body: string }

/** Memisahkan blok front matter YAML sederhana (---) dari isi dokumen. Hanya pasangan `kunci: nilai` tingkat atas yang ditampilkan. */
export function splitFrontMatter(src: string): FrontMatter {
  const m = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(src);
  if (!m) return { entries: [], body: src };
  const entries: [string, string][] = [];
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_.-]+)\s*:\s*(.*)$/.exec(line);
    if (kv) entries.push([kv[1], kv[2].replace(/^(['"])(.*)\1$/, '$2')]);
  }
  return { entries, body: src.slice(m[0].length) };
}

export function slugify(s: string): string {
  const base = s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s+/g, '-');
  return base || 'bagian';
}

export interface Heading { level: number; text: string; id: string }

/** Menandai id unik untuk daftar judul (mis. dua judul "Contoh" menjadi contoh dan contoh-1). */
export function uniqueIds(texts: string[]): string[] {
  const seen = new Map<string, number>();
  return texts.map((t) => {
    const s = slugify(t);
    const n = seen.get(s) ?? 0;
    seen.set(s, n + 1);
    return n ? `${s}-${n}` : s;
  });
}

/** Mengambil judul dari teks Markdown (mengabaikan blok kode berpagar). Dipakai untuk nama file dan uji. */
export function extractHeadings(md: string): Heading[] {
  const raw: { level: number; text: string }[] = [];
  let fence: string | null = null;
  for (const line of md.split(/\r?\n/)) {
    const f = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (f) { fence = fence === null ? f[1][0] : fence === f[1][0] ? null : fence; continue; }
    if (fence) continue;
    const h = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (h) raw.push({ level: h[1].length, text: h[2].replace(/[*_`]/g, '') });
  }
  const ids = uniqueIds(raw.map((r) => r.text));
  return raw.map((r, i) => ({ ...r, id: ids[i] }));
}

export function tocHtml(headings: Heading[], escape: (s: string) => string, maxLevel = 3): string {
  const list = headings.filter((h) => h.level <= maxLevel);
  if (!list.length) return '';
  const min = Math.min(...list.map((h) => h.level));
  const items = list.map((h) => `<li style="margin-left:${(h.level - min) * 16}px"><a href="#${escape(h.id)}">${escape(h.text)}</a></li>`).join('');
  return `<nav class="md-toc" aria-label="Daftar isi"><b>Daftar isi</b><ul>${items}</ul></nav>`;
}

// ---- Operasi toolbar: semuanya mengembalikan teks baru dan posisi seleksi ----
export interface Edit { text: string; start: number; end: number }

export function wrapSelection(text: string, start: number, end: number, before: string, after = before, placeholder = 'teks'): Edit {
  const sel = text.slice(start, end);
  // Bila sudah terbungkus, lepaskan (toggle).
  if (sel.startsWith(before) && sel.endsWith(after) && sel.length >= before.length + after.length) {
    const inner = sel.slice(before.length, sel.length - after.length);
    return { text: text.slice(0, start) + inner + text.slice(end), start, end: start + inner.length };
  }
  if (text.slice(start - before.length, start) === before && text.slice(end, end + after.length) === after && sel) {
    return { text: text.slice(0, start - before.length) + sel + text.slice(end + after.length), start: start - before.length, end: end - before.length };
  }
  const body = sel || placeholder;
  const out = text.slice(0, start) + before + body + after + text.slice(end);
  return { text: out, start: start + before.length, end: start + before.length + body.length };
}

/** Menambah/menghapus awalan di tiap baris yang terseleksi (heading, kutipan, daftar). */
export function prefixLines(text: string, start: number, end: number, prefix: string | ((i: number) => string)): Edit {
  const ls = text.lastIndexOf('\n', start - 1) + 1;
  let le = text.indexOf('\n', end);
  if (le === -1) le = text.length;
  const lines = text.slice(ls, le).split('\n');
  const pf = (i: number) => (typeof prefix === 'function' ? prefix(i) : prefix);
  const allHave = lines.every((l, i) => l.startsWith(pf(i)));
  const next = lines.map((l, i) => (allHave ? l.slice(pf(i).length) : pf(i) + l.replace(/^#{1,6}\s+/, typeof prefix === 'string' && prefix.startsWith('#') ? '' : '$&')));
  const joined = next.join('\n');
  return { text: text.slice(0, ls) + joined + text.slice(le), start: ls, end: ls + joined.length };
}

export function insertSnippet(text: string, start: number, end: number, snippet: string): Edit {
  const needNl = start > 0 && text[start - 1] !== '\n' && snippet.includes('\n');
  const ins = (needNl ? '\n\n' : '') + snippet;
  return { text: text.slice(0, start) + ins + text.slice(end), start: start + ins.length, end: start + ins.length };
}

export const docTitle = (src: string): string => {
  const fm = splitFrontMatter(src);
  const t = fm.entries.find(([k]) => k.toLowerCase() === 'title')?.[1] ?? extractHeadings(fm.body)[0]?.text ?? 'dokumen';
  return slugify(t) || 'dokumen';
};
