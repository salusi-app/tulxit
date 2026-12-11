// Uji fungsi teks Markdown (tanpa markdown-it). Jalankan: npm run check:markdown
import { splitFrontMatter, extractHeadings, uniqueIds, wrapSelection, prefixLines, insertSnippet, docTitle, tocHtml } from './lib/text';
let fail = 0;
const eq = (n: string, a: unknown, b: unknown) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) fail++; console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `\n  got ${JSON.stringify(a)}\n  exp ${JSON.stringify(b)}`); };

const fm = splitFrontMatter('---\ntitle: "Halo Dunia"\ntags: [a, b]\n---\n# Isi\n');
eq('front matter entries', fm.entries, [['title', 'Halo Dunia'], ['tags', '[a, b]']]);
eq('front matter body', fm.body, '# Isi\n');
eq('tanpa front matter', splitFrontMatter('# A').entries, []);
eq('--- di tengah bukan front matter', splitFrontMatter('teks\n---\nx\n---\n').entries, []);

const h = extractHeadings('# Satu\n```\n# bukan judul\n```\n## Dua\n## Dua\n### **Tiga** `x`\n');
eq('judul', h.map((x) => [x.level, x.text, x.id]), [[1, 'Satu', 'satu'], [2, 'Dua', 'dua'], [2, 'Dua', 'dua-1'], [3, 'Tiga x', 'tiga-x']]);
eq('id unik', uniqueIds(['A', 'A', 'A']), ['a', 'a-1', 'a-2']);
eq('toc', tocHtml(h, (s) => s, 2).includes('href="#dua-1"'), true);
eq('toc tanpa tingkat 3', tocHtml(h, (s) => s, 2).includes('tiga'), false);

eq('bold', wrapSelection('halo dunia', 5, 10, '**'), { text: 'halo **dunia**', start: 7, end: 12 });
eq('bold toggle (seleksi dalam)', wrapSelection('halo **dunia**', 7, 12, '**'), { text: 'halo dunia', start: 5, end: 10 });
eq('bold toggle (seleksi luar)', wrapSelection('halo **dunia**', 5, 14, '**'), { text: 'halo dunia', start: 5, end: 10 });
eq('bold kosong', wrapSelection('', 0, 0, '**', '**', 'tebal'), { text: '**tebal**', start: 2, end: 7 });
eq('link', wrapSelection('situs', 0, 5, '[', '](https://)').text, '[situs](https://)');
eq('heading', prefixLines('judul', 0, 5, '## ').text, '## judul');
eq('heading ganti level', prefixLines('# judul', 0, 7, '## ').text, '## judul');
eq('heading toggle', prefixLines('## judul', 0, 8, '## ').text, 'judul');
eq('daftar multi baris', prefixLines('a\nb\nc', 0, 5, '- ').text, '- a\n- b\n- c');
eq('daftar bernomor', prefixLines('a\nb', 0, 3, (i) => `${i + 1}. `).text, '1. a\n2. b');
eq('kutipan baris tengah', prefixLines('x\ny\nz', 2, 2, '> ').text, 'x\n> y\nz');
eq('snippet di tengah baris', insertSnippet('abc', 3, 3, '| a |\n| - |').text, 'abc\n\n| a |\n| - |');
eq('snippet awal baris', insertSnippet('abc\n', 4, 4, '---').text, 'abc\n---');
eq('judul file dari front matter', docTitle('---\ntitle: Notulen Rapat Q4\n---\n# x'), 'notulen-rapat-q4');
eq('judul file dari heading', docTitle('\n# Catatan Saya!\n'), 'catatan-saya');
eq('judul file kosong', docTitle(''), 'dokumen');
console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus'); if (fail) process.exit(1);
