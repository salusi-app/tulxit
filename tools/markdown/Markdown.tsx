'use client';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Bold, Code, Columns2, Download, Eye, FilePlus, FileUp, Heading2, Italic, Link, List, ListChecks, ListOrdered, ListTree, Minus, Printer, Quote, Save, SquarePen, Strikethrough, Table } from 'lucide-react';
import 'katex/dist/katex.min.css';
import Tabs from '@/components/Tabs';
import { useApp } from '@/lib/context';
import { renderMarkdown, renderMermaid } from './lib/render';
import { docTitle, insertSnippet, prefixLines, wrapSelection, type Edit } from './lib/text';
import { getCheatSheet, getTemplates } from './lib/content';
import { EXPORT_CSS, KATEX_CSS_URL } from './lib/exportCss';
import { markdownDict } from './i18n';

const KEY = 'tulxit:markdown:doc';
type Tab = 'edit' | 'guide' | 'templates';
type View = 'split' | 'editor' | 'preview';

const SAMPLE_ID = `# Halo, Markdown

Ketik di kiri, hasilnya muncul di kanan. Coba **tebal**, *miring*, dan \`kode\`.

- [x] Editor dan pratinjau
- [ ] Tulis dokumenmu

| Fitur | Status |
| --- | --- |
| Tabel | :white_check_mark: |

Rumus: $a^2 + b^2 = c^2$
`;

const SAMPLE_EN = `# Hello, Markdown

Type on the left, live preview appears on the right. Try **bold**, *italic*, and \`code\`.

- [x] Editor and preview
- [ ] Write your document

| Feature | Status |
| --- | --- |
| Table | :white_check_mark: |

Formula: $a^2 + b^2 = c^2$
`;

const isDark = () => {
  const t = document.documentElement.getAttribute('data-theme');
  return t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function saveFile(name: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Markdown() {
  const { lang } = useApp();
  const d = markdownDict[lang];
  const cheatSheet = getCheatSheet(lang);
  const templates = getTemplates(lang);
  const sample = lang === 'en' ? SAMPLE_EN : SAMPLE_ID;

  const [src, setSrc] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [html, setHtml] = useState('');
  const [tab, setTab] = useState<Tab>('edit');
  const [view, setView] = useState<View>('split');
  const [autoToc, setAutoToc] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sel = useRef({ start: 0, end: 0 });
  const active = useRef<'editor' | 'preview'>('editor');

  useEffect(() => {
    try { setSrc(localStorage.getItem(KEY) ?? sample); } catch { setSrc(sample); }
    setLoaded(true);
  }, [sample]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      try { localStorage.setItem(KEY, src); setMsg((m) => (m && !m.ok ? null : m)); }
      catch { setMsg({ ok: false, text: d.messages.autosaveFailed }); }
    }, 600);
    return () => clearTimeout(t);
  }, [src, loaded, d]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      try { setHtml(renderMarkdown(src, { autoToc }).html); }
      catch (e) { setMsg({ ok: false, text: d.messages.renderFailed(e instanceof Error ? e.message : String(e)) }); }
    }, 250);
    return () => clearTimeout(t);
  }, [src, autoToc, loaded, d]);

  useEffect(() => { if (previewRef.current) renderMermaid(previewRef.current, isDark()); }, [html]);

  const edit = useCallback((fn: (t: string, s: number, e: number) => Edit) => {
    const ta = taRef.current;
    const s = ta?.selectionStart ?? sel.current.start, e = ta?.selectionEnd ?? sel.current.end;
    const r = fn(src, s, e);
    setSrc(r.text);
    requestAnimationFrame(() => { taRef.current?.focus(); taRef.current?.setSelectionRange(r.start, r.end); });
  }, [src]);

  const bold = () => edit((t, s, e) => wrapSelection(t, s, e, '**', '**', lang === 'en' ? 'bold' : 'tebal'));
  const italic = () => edit((t, s, e) => wrapSelection(t, s, e, '*', '*', lang === 'en' ? 'italic' : 'miring'));
  const strike = () => edit((t, s, e) => wrapSelection(t, s, e, '~~', '~~', lang === 'en' ? 'strikethrough' : 'coret'));
  const code = () => edit((t, s, e) => (t.slice(s, e).includes('\n') ? wrapSelection(t, s, e, '```\n', '\n```', lang === 'en' ? 'code' : 'kode') : wrapSelection(t, s, e, '`', '`', lang === 'en' ? 'code' : 'kode')));
  const link = () => edit((t, s, e) => wrapSelection(t, s, e, '[', '](https://)', lang === 'en' ? 'link text' : 'teks tautan'));
  const heading = () => edit((t, s, e) => prefixLines(t, s, e, '## '));
  const quote = () => edit((t, s, e) => prefixLines(t, s, e, '> '));
  const ul = () => edit((t, s, e) => prefixLines(t, s, e, '- '));
  const ol = () => edit((t, s, e) => prefixLines(t, s, e, (i) => `${i + 1}. `));
  const task = () => edit((t, s, e) => prefixLines(t, s, e, '- [ ] '));
  const table = () => edit((t, s, e) => insertSnippet(t, s, e, lang === 'en' ? '| Column A | Column B |\n| --- | --- |\n| content | content |' : '| Kolom A | Kolom B |\n| --- | --- |\n| isi | isi |'));
  const hr = () => edit((t, s, e) => insertSnippet(t, s, e, '---\n'));

  function onKeyDown(ev: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const k = ev.key.toLowerCase();
    const map: Record<string, () => void> = { b: bold, i: italic, k: link, e: code };
    if (map[k] && !ev.shiftKey) { ev.preventDefault(); map[k](); }
  }

  const trackSel = () => { const ta = taRef.current; if (ta) sel.current = { start: ta.selectionStart, end: ta.selectionEnd }; };

  function syncScroll(from: HTMLElement, to: HTMLElement | null, who: 'editor' | 'preview') {
    if (active.current !== who || !to) return;
    const max = from.scrollHeight - from.clientHeight;
    to.scrollTop = max > 0 ? (from.scrollTop / max) * (to.scrollHeight - to.clientHeight) : 0;
  }

  async function openFile(f?: File) {
    if (!f) return;
    if (!/\.(md|markdown|txt)$/i.test(f.name)) return setMsg({ ok: false, text: d.messages.unsupportedFile });
    if (f.size > 5 * 1024 * 1024) return setMsg({ ok: false, text: d.messages.fileTooLarge });
    setSrc(await f.text());
    setMsg({ ok: true, text: d.messages.fileOpened(f.name) });
  }

  const name = docTitle(src);
  const standalone = () => {
    const body = previewRef.current?.innerHTML ?? html;
    const katexLink = body.includes('class="katex') ? `<link rel="stylesheet" href="${KATEX_CSS_URL}">` : '';
    return `<!doctype html>\n<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)}</title>${katexLink}<style>${EXPORT_CSS}</style></head><body><main>${body}</main></body></html>`;
  };

  function printPdf() {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.onload = () => {
      const w = f.contentWindow;
      if (!w) return;
      w.focus(); w.print();
      setTimeout(() => f.remove(), 2000);
    };
    f.srcdoc = standalone();
    document.body.appendChild(f);
    setMsg({ ok: true, text: d.messages.printPdfOpened });
  }

  const words = src.trim() ? src.trim().split(/\s+/).length : 0;
  const ToolBtn = ({ onClick, label, children, pressed }: { onClick: () => void; label: string; children: ReactNode; pressed?: boolean }) => (
    <button type="button" className="md-ico" onClick={onClick} aria-label={label} title={label} aria-pressed={pressed}>{children}</button>
  );
  const Sep = () => <span className="md-sep" aria-hidden="true" />;

  return (
    <div>
      <Tabs
        tabs={[
          { id: 'edit', label: d.tabs.edit },
          { id: 'guide', label: d.tabs.guide },
          { id: 'templates', label: d.tabs.templates },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'guide' && (
        <div className="stack wide">
          <p className="text-mut small" style={{ marginTop: 0 }}>{d.guideHint}</p>
          {cheatSheet.map((g) => (
            <section key={g.title}>
              <h3>{g.title}</h3>
              <div className="grid2" style={{ marginTop: 8 }}>
                {g.items.map((it) => (
                  <button type="button" key={it.label} className="snippet" onClick={() => { edit((t) => insertSnippet(t, sel.current.start, sel.current.end, it.code)); setTab('edit'); }}>
                    <b>{it.label}</b>{it.note && <span className="text-mut small"> · {it.note}</span>}
                    <pre>{it.code}</pre>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {tab === 'templates' && (
        <div className="grid2 wide">
          {templates.map((t) => (
            <button type="button" key={t.id} className="snippet" onClick={() => {
              if (src.trim() && src !== SAMPLE_ID && src !== SAMPLE_EN && !window.confirm(d.messages.confirmTemplateReplace)) return;
              setSrc(t.body); setTab('edit');
            }}>
              <b>{t.name}</b><span className="text-mut small"> · {t.desc}</span>
              <pre>{t.body.split('\n').slice(0, 8).join('\n')}</pre>
            </button>
          ))}
        </div>
      )}

      {tab === 'edit' && (
        <div
          className={drag ? 'drop-on' : ''}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); openFile(e.dataTransfer.files?.[0]); }}
        >
          <div className="md-bar" role="toolbar" aria-label={d.toolbar.formatAria}>
            <ToolBtn onClick={bold} label={d.toolbar.bold}><Bold size={15} /></ToolBtn>
            <ToolBtn onClick={italic} label={d.toolbar.italic}><Italic size={15} /></ToolBtn>
            <ToolBtn onClick={strike} label={d.toolbar.strike}><Strikethrough size={15} /></ToolBtn>
            <ToolBtn onClick={heading} label={d.toolbar.heading}><Heading2 size={15} /></ToolBtn>
            <Sep />
            <ToolBtn onClick={link} label={d.toolbar.link}><Link size={15} /></ToolBtn>
            <ToolBtn onClick={code} label={d.toolbar.code}><Code size={15} /></ToolBtn>
            <ToolBtn onClick={quote} label={d.toolbar.quote}><Quote size={15} /></ToolBtn>
            <ToolBtn onClick={ul} label={d.toolbar.bulletList}><List size={15} /></ToolBtn>
            <ToolBtn onClick={ol} label={d.toolbar.numberedList}><ListOrdered size={15} /></ToolBtn>
            <ToolBtn onClick={task} label={d.toolbar.taskList}><ListChecks size={15} /></ToolBtn>
            <ToolBtn onClick={table} label={d.toolbar.table}><Table size={15} /></ToolBtn>
            <ToolBtn onClick={hr} label={d.toolbar.divider}><Minus size={15} /></ToolBtn>
            <Sep />
            <ToolBtn onClick={() => fileRef.current?.click()} label={d.toolbar.openMd}><FileUp size={15} /></ToolBtn>
            <input ref={fileRef} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" hidden onChange={(e) => { openFile(e.target.files?.[0]); e.target.value = ''; }} />
            <ToolBtn onClick={() => saveFile(`${name}.md`, 'text/markdown', src)} label={d.toolbar.saveMd}><Save size={15} /></ToolBtn>
            <ToolBtn onClick={() => saveFile(`${name}.html`, 'text/html', standalone())} label={d.toolbar.exportHtml}><Download size={15} /></ToolBtn>
            <ToolBtn onClick={printPdf} label={d.toolbar.exportPdf}><Printer size={15} /></ToolBtn>
            <ToolBtn onClick={() => { if (!src.trim() || window.confirm(d.messages.confirmClear)) setSrc(''); }} label={d.toolbar.newDoc}><FilePlus size={15} /></ToolBtn>
            <span className="grow" />
            <ToolBtn onClick={() => setAutoToc((v) => !v)} label={d.toolbar.autoToc} pressed={autoToc}><ListTree size={15} /></ToolBtn>
            <Sep />
            <ToolBtn onClick={() => setView('split')} label={d.toolbar.views.split} pressed={view === 'split'}><Columns2 size={15} /></ToolBtn>
            <ToolBtn onClick={() => setView('editor')} label={d.toolbar.views.editor} pressed={view === 'editor'}><SquarePen size={15} /></ToolBtn>
            <ToolBtn onClick={() => setView('preview')} label={d.toolbar.views.preview} pressed={view === 'preview'}><Eye size={15} /></ToolBtn>
          </div>
          {msg && <div className={`status ${msg.ok ? 'ok' : 'err'}`} role="status" style={{ marginTop: 0, marginBottom: 10 }}>{msg.text}</div>}
          <div className={`md-split ${view === 'editor' ? 'only-editor' : view === 'preview' ? 'only-preview' : ''}`}>
            <div className="pane md-editor-wrap">
              <span>{d.panes.editorLabel}</span>
              <textarea
                ref={taRef}
                className="editor md-editor"
                aria-label={d.panes.editorAria}
                spellCheck={false}
                value={src}
                onChange={(e) => setSrc(e.target.value)}
                onKeyDown={onKeyDown}
                onSelect={trackSel}
                onBlur={trackSel}
                onMouseEnter={() => { active.current = 'editor'; }}
                onFocus={() => { active.current = 'editor'; }}
                onScroll={(e) => syncScroll(e.currentTarget, previewRef.current?.parentElement ?? null, 'editor')}
              />
            </div>
            <div className="pane md-preview-wrap">
              <span>{d.panes.previewLabel}</span>
              <div
                className="md-preview"
                onMouseEnter={() => { active.current = 'preview'; }}
                onTouchStart={() => { active.current = 'preview'; }}
                onScroll={(e) => syncScroll(e.currentTarget, taRef.current, 'preview')}
              >
                <div ref={previewRef} className="md-body" dangerouslySetInnerHTML={{ __html: html }} />
              </div>
            </div>
          </div>
          <p className="text-mut small">{d.stats(words, src.length, src ? src.split('\n').length : 0)}</p>
          <p className="text-mut small">{d.footnote}</p>
        </div>
      )}
    </div>
  );
}
