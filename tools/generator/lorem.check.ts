// Uji Lorem ipsum + placeholder. Jalankan: npm run check:lorem
import { eq, finish } from '../formatter/check-util';
import { generateLorem, placeholderSvg, svgDataUri, WORD_COUNT } from './lib/lorem';

let seed = 42;
const rng = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const base = { lang: 'latin' as const, unit: 'words' as const, count: 5, classicStart: true, html: false };

eq('kata awal klasik', generateLorem(base, rng), 'Lorem ipsum dolor sit amet.');
eq('jumlah kata tepat', generateLorem({ ...base, count: 50, classicStart: false }, rng).replace(/\.$/, '').split(' ').length, 50);
eq('kata < pembuka dipotong', generateLorem({ ...base, count: 3 }, rng), 'Lorem ipsum dolor.');
const p = generateLorem({ ...base, unit: 'paragraphs', count: 3 }, rng);
eq('3 paragraf dipisah baris kosong', p.split('\n\n').length, 3);
eq('paragraf pertama klasik', p.startsWith('Lorem ipsum dolor sit amet consectetur'), true);
const h = generateLorem({ ...base, unit: 'paragraphs', count: 2, html: true }, rng);
eq('html membungkus <p>', h.split('\n').every((l) => /^<p>.+<\/p>$/.test(l)) && h.split('\n').length === 2, true);
const s = generateLorem({ ...base, unit: 'sentences', count: 4, classicStart: false }, rng);
eq('kalimat diakhiri titik & huruf besar', [(s.match(/\./g) ?? []).length, /^[A-Z]/.test(s)], [4, true]);
eq('teks Indonesia memakai kata Indonesia', /\b(yang|dan|di|ke|dari|untuk|dengan|pada)\b/.test(generateLorem({ ...base, lang: 'id', unit: 'paragraphs', count: 2, classicStart: false }, rng)), true);
eq('id awal standar', generateLorem({ ...base, lang: 'id', count: 4 }, rng), 'Pada suatu pagi yang.');
eq('jumlah dibatasi 1..1000', [generateLorem({ ...base, count: 0, classicStart: false }, rng).split(' ').length, generateLorem({ ...base, count: 99999, classicStart: false }, rng).split(' ').length], [1, 1000]);
eq('daftar kata tidak kosong', WORD_COUNT.latin > 50 && WORD_COUNT.id > 50, true);
eq('tidak ada kata kembar berurutan', (() => { const t = generateLorem({ ...base, count: 400, classicStart: false }, rng).toLowerCase().replace(/[.,]/g, '').split(' '); return t.every((w, i) => i === 0 || w !== t[i - 1]); })(), true);
const svg = placeholderSvg({ w: 300, h: 200, bg: '#ccc', fg: '#333', text: '' });
eq('placeholder berisi ukuran', [svg.includes('width="300"'), svg.includes('300×200')], [true, true]);
eq('placeholder escape teks', placeholderSvg({ w: 10, h: 10, bg: '#fff', fg: '#000', text: '<&>' }).includes('&lt;&amp;&gt;'), true);
eq('placeholder dibatasi', placeholderSvg({ w: 99999, h: 0, bg: '#fff', fg: '#000', text: 'x' }).includes('width="4000" height="1"'), true);
eq('data uri', svgDataUri('<svg a="b"/>').startsWith("data:image/svg+xml;charset=utf-8,%3Csvg a='b'"), true);
finish();
