import type { Lang } from '@/lib/context';

export interface MarkdownDict {
  tabs: {
    edit: string;
    guide: string;
    templates: string;
  };
  toolbar: {
    formatAria: string;
    bold: string;
    italic: string;
    strike: string;
    heading: string;
    link: string;
    code: string;
    quote: string;
    bulletList: string;
    numberedList: string;
    taskList: string;
    table: string;
    divider: string;
    openMd: string;
    saveMd: string;
    exportHtml: string;
    exportPdf: string;
    newDoc: string;
    autoToc: string;
    views: {
      split: string;
      editor: string;
      preview: string;
    };
  };
  panes: {
    editorAria: string;
    editorLabel: string;
    previewLabel: string;
  };
  messages: {
    autosaveFailed: string;
    renderFailed: (err: string) => string;
    unsupportedFile: string;
    fileTooLarge: string;
    fileOpened: (name: string) => string;
    printPdfOpened: string;
    confirmClear: string;
    confirmTemplateReplace: string;
  };
  guideHint: string;
  stats: (words: number, chars: number, lines: number) => string;
  footnote: string;
}

export const markdownDict: Record<Lang, MarkdownDict> = {
  id: {
    tabs: {
      edit: 'Editor',
      guide: 'Panduan sintaks',
      templates: 'Template',
    },
    toolbar: {
      formatAria: 'Format',
      bold: 'Tebal (Ctrl+B)',
      italic: 'Miring (Ctrl+I)',
      strike: 'Coret',
      heading: 'Judul',
      link: 'Tautan (Ctrl+K)',
      code: 'Kode (Ctrl+E)',
      quote: 'Kutipan',
      bulletList: 'Daftar bullet',
      numberedList: 'Daftar bernomor',
      taskList: 'Task list',
      table: 'Tabel',
      divider: 'Garis pemisah',
      openMd: 'Buka .md',
      saveMd: 'Simpan .md',
      exportHtml: 'Ekspor HTML',
      exportPdf: 'Ekspor PDF',
      newDoc: 'Baru',
      autoToc: 'Daftar isi otomatis',
      views: {
        split: 'Dua panel',
        editor: 'Editor',
        preview: 'Pratinjau',
      },
    },
    panes: {
      editorAria: 'Editor Markdown',
      editorLabel: 'Markdown',
      previewLabel: 'Pratinjau',
    },
    messages: {
      autosaveFailed: 'Autosave gagal: penyimpanan browser penuh atau diblokir. Simpan dokumen sebagai file .md.',
      renderFailed: (err) => `Gagal merender: ${err}`,
      unsupportedFile: 'Format tidak didukung. Buka file .md, .markdown, atau .txt.',
      fileTooLarge: 'File lebih dari 5 MB, terlalu besar untuk editor ini.',
      fileOpened: (name) => `Membuka ${name}`,
      printPdfOpened: 'Dialog cetak dibuka. Pilih "Simpan sebagai PDF" sebagai printer.',
      confirmClear: 'Kosongkan dokumen?',
      confirmTemplateReplace: 'Ganti isi dokumen saat ini dengan template ini? Dokumen lama akan hilang dari editor.',
    },
    guideHint: 'Klik contoh untuk menyisipkannya ke editor di posisi kursor.',
    stats: (w, c, l) => `${w.toLocaleString('id-ID')} kata · ${c.toLocaleString('id-ID')} karakter · ${l} baris · tersimpan otomatis di browser ini. Seret file .md ke area ini untuk membukanya.`,
    footnote: 'HTML hasil render disanitasi dengan DOMPurify. File HTML hasil ekspor mandiri; bila berisi rumus, CSS KaTeX dimuat dari CDN.',
  },
  en: {
    tabs: {
      edit: 'Editor',
      guide: 'Syntax guide',
      templates: 'Templates',
    },
    toolbar: {
      formatAria: 'Formatting',
      bold: 'Bold (Ctrl+B)',
      italic: 'Italic (Ctrl+I)',
      strike: 'Strikethrough',
      heading: 'Heading',
      link: 'Link (Ctrl+K)',
      code: 'Code (Ctrl+E)',
      quote: 'Blockquote',
      bulletList: 'Bulleted list',
      numberedList: 'Numbered list',
      taskList: 'Task list',
      table: 'Table',
      divider: 'Horizontal rule',
      openMd: 'Open .md',
      saveMd: 'Save .md',
      exportHtml: 'Export HTML',
      exportPdf: 'Export PDF',
      newDoc: 'New',
      autoToc: 'Auto table of contents',
      views: {
        split: 'Split view',
        editor: 'Editor only',
        preview: 'Preview only',
      },
    },
    panes: {
      editorAria: 'Markdown editor',
      editorLabel: 'Markdown',
      previewLabel: 'Preview',
    },
    messages: {
      autosaveFailed: 'Autosave failed: browser storage is full or restricted. Save your document as an .md file.',
      renderFailed: (err) => `Render error: ${err}`,
      unsupportedFile: 'Unsupported file format. Please open .md, .markdown, or .txt files.',
      fileTooLarge: 'File exceeds 5 MB limit, which is too large for this editor.',
      fileOpened: (name) => `Opened ${name}`,
      printPdfOpened: 'Print dialog opened. Select "Save as PDF" as destination printer.',
      confirmClear: 'Clear document?',
      confirmTemplateReplace: 'Replace current document with this template? Existing content will be lost.',
    },
    guideHint: 'Click an example snippet to insert it at your cursor position in the editor.',
    stats: (w, c, l) => `${w.toLocaleString('en-US')} words · ${c.toLocaleString('en-US')} characters · ${l} lines · autosaved in this browser. Drag and drop .md files to open.`,
    footnote: 'Rendered HTML is sanitized with DOMPurify. Exported HTML is fully standalone; KaTeX CSS is loaded via CDN when formulas are present.',
  },
};
