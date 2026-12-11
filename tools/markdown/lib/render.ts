// Pipeline render Markdown: markdown-it + plugin -> sanitasi DOMPurify (wajib, cegah XSS).
// Mermaid dirender terpisah di komponen (lihat renderMermaid) karena butuh DOM.
import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import taskLists from 'markdown-it-task-lists';
import { full as emoji } from 'markdown-it-emoji';
import katex from '@traptitech/markdown-it-katex';
import hljs from 'highlight.js/lib/common';
import DOMPurify from 'dompurify';
import { extractHeadings, splitFrontMatter, tocHtml, uniqueIds } from './text';

export interface RenderOptions { autoToc: boolean }
export interface Rendered { html: string; headings: { level: number; text: string; id: string }[] }

let md: MarkdownIt | null = null;

function build(): MarkdownIt {
  const m = new MarkdownIt({
    html: true, // HTML mentah diizinkan, tetapi seluruh hasil disanitasi DOMPurify sebelum ditampilkan
    linkify: true,
    breaks: false,
    highlight: (code: string, lang: string) => {
      if (lang && hljs.getLanguage(lang)) {
        try { return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value; } catch { /* jatuh ke escape biasa */ }
      }
      return ''; // markdown-it akan meng-escape sendiri
    },
  });
  m.use(footnote).use(taskLists, { enabled: false }).use(emoji).use(katex, { throwOnError: false });

  const defaultFence = m.renderer.rules.fence!;
  m.renderer.rules.fence = (tokens: any[], idx: number, options: any, env: any, self: any) => {
    const t = tokens[idx];
    if (t.info.trim().split(/\s+/)[0] === 'mermaid') {
      // Kode di-encode agar lolos DOMPurify (atribut berisi "-->" atau "</" akan dibuang oleh mode SAFE_FOR_XML).
      return `<div class="mermaid-box" data-mermaid="${encodeURIComponent(t.content)}"></div>\n`;
    }
    return defaultFence(tokens, idx, options, env, self);
  };
  return m;
}

let hookInstalled = false;
function installHook() {
  if (hookInstalled) return;
  hookInstalled = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node: Element) => {
    if (node.tagName === 'A' && node.getAttribute('href')?.startsWith('http')) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
    if (node.tagName === 'INPUT') { node.setAttribute('disabled', ''); } // checkbox task list hanya tampilan
  });
}

export function renderMarkdown(src: string, opt: RenderOptions): Rendered {
  md ??= build();
  installHook();
  const { entries, body } = splitFrontMatter(src);
  const tokens = md.parse(body, {});
  // Beri id unik pada tiap judul agar tautan daftar isi bekerja.
  const hs: { level: number; text: string; open: any }[] = [];
  tokens.forEach((t: any, i: number) => {
    if (t.type === 'heading_open') hs.push({ level: Number(t.tag.slice(1)), text: (tokens[i + 1].children ?? []).filter((c: any) => c.type === 'text' || c.type === 'code_inline').map((c: any) => c.content).join(''), open: t });
  });
  const ids = uniqueIds(hs.map((h) => h.text));
  hs.forEach((h, i) => h.open.attrSet('id', ids[i]));
  const headings = hs.map((h, i) => ({ level: h.level, text: h.text, id: ids[i] }));

  let html = md.renderer.render(tokens, md.options, {});
  const toc = tocHtml(headings, md.utils.escapeHtml);
  if (html.includes('<p>[TOC]</p>')) html = html.replace('<p>[TOC]</p>', toc);
  else if (opt.autoToc) html = toc + html;
  if (entries.length) {
    const rows = entries.map(([k, v]) => `<tr><td>${md!.utils.escapeHtml(k)}</td><td>${md!.utils.escapeHtml(v)}</td></tr>`).join('');
    html = `<table class="md-front"><tbody>${rows}</tbody></table>` + html;
  }
  const clean = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, svg: true, svgFilters: true, mathMl: true },
    ADD_ATTR: ['data-mermaid', 'target'],
  });
  return { html: clean, headings };
}

let mermaidInit: Promise<any> | null = null;
let counter = 0;

/** Render semua blok ```mermaid di dalam elemen preview. Dimuat lazy; gagal di satu diagram tidak merusak yang lain. */
export async function renderMermaid(root: HTMLElement, dark: boolean): Promise<void> {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>('.mermaid-box[data-mermaid]'));
  if (!nodes.length) return;
  mermaidInit ??= import('mermaid').then((m) => m.default);
  const mermaid = await mermaidInit;
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: dark ? 'dark' : 'default' });
  for (const el of nodes) {
    let code = '';
    try { code = decodeURIComponent(el.getAttribute('data-mermaid') ?? ''); } catch { code = ''; }
    try {
      const { svg } = await mermaid.render(`mmd-${++counter}`, code);
      el.innerHTML = svg;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      el.innerHTML = '';
      const p = document.createElement('div');
      p.className = 'mermaid-err';
      p.textContent = `Diagram Mermaid tidak valid: ${msg.split('\n')[0]}`;
      el.appendChild(p);
    }
    el.removeAttribute('data-mermaid');
  }
}

export { extractHeadings };
