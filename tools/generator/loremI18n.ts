import type { Lang } from '@/lib/context';

const id = {
  tabs: { text: 'Teks', image: 'Gambar placeholder' },
  text: {
    language: 'Bahasa', latin: 'Latin (klasik)', indonesian: 'Indonesia', unit: 'Satuan', paragraphs: 'Paragraf', sentences: 'Kalimat', words: 'Kata', count: 'Jumlah', countAria: 'Jumlah satuan teks',
    classic: 'Mulai dengan kalimat pembuka standar', html: 'Bungkus dengan <p>', regenerate: 'Buat ulang', out: 'Teks contoh', stats: (w: number, c: number) => `${w} kata · ${c} karakter`,
    note: 'Teks acak dibuat di browser dan tidak berarti apa-apa; pilih Indonesia bila ingin tata letak diuji dengan teks berbahasa Indonesia.',
  },
  image: {
    width: 'Lebar', height: 'Tinggi', bg: 'Warna latar', fg: 'Warna teks', label: 'Teks (kosong = ukuran)', sizes: 'Ukuran umum', preview: 'Pratinjau', svg: 'Kode SVG', uri: 'Data URI', tag: 'Tag <img>', download: 'Unduh SVG',
    note: 'Placeholder berupa SVG: ringan, tajam di ukuran berapa pun, dan tidak memanggil layanan luar.',
  },
};
export type LoremDict = typeof id;
const en: LoremDict = {
  tabs: { text: 'Text', image: 'Placeholder image' },
  text: {
    language: 'Language', latin: 'Latin (classic)', indonesian: 'Indonesian', unit: 'Unit', paragraphs: 'Paragraphs', sentences: 'Sentences', words: 'Words', count: 'Count', countAria: 'Number of text units',
    classic: 'Start with the standard opening sentence', html: 'Wrap in <p>', regenerate: 'Regenerate', out: 'Sample text', stats: (w: number, c: number) => `${w} words · ${c} characters`,
    note: 'Random text is generated in the browser and means nothing; pick Indonesian to test layouts with Indonesian copy.',
  },
  image: {
    width: 'Width', height: 'Height', bg: 'Background', fg: 'Text color', label: 'Text (empty = size)', sizes: 'Common sizes', preview: 'Preview', svg: 'SVG code', uri: 'Data URI', tag: '<img> tag', download: 'Download SVG',
    note: 'Placeholders are SVG: tiny, sharp at any size, and they never call an outside service.',
  },
};
export const loremDict: Record<Lang, LoremDict> = { id, en };
