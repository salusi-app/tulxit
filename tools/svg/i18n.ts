import type { Lang } from '@/lib/context';
import type { SvgWarning } from './lib/svgopt';

const id = {
  input: 'SVG asli', output: 'SVG hasil', paste: 'Tempel kode SVG di sini, atau unggah / seret berkas .svg', upload: 'Unggah .svg', sample: 'Contoh', clear: 'Kosongkan',
  options: 'Opsi', precision: 'Presisi angka (desimal)',
  opt: {
    removeComments: 'Hapus komentar', removeMetadata: 'Hapus metadata & data editor (Inkscape, Sketch, <?xml>, DOCTYPE)', removeTitleDesc: 'Hapus <title> dan <desc> (aksesibilitas berkurang)', removeScripts: 'Hapus <script> dan atribut on…',
    removeUnusedIds: 'Hapus id yang tidak dirujuk', minifyColors: 'Persingkat warna (#aabbcc → #abc, rgb() → hex)', collapseGroups: 'Lebur <g> tanpa atribut', responsive: 'Buang width/height bila ada viewBox (ukuran mengikuti CSS)', minifyStyles: 'Rapatkan CSS & atribut style',
  },
  stats: (before: string, after: string, pct: number) => `${before} → ${after} (${pct >= 0 ? `hemat ${pct.toFixed(1)}%` : `naik ${(-pct).toFixed(1)}%`})`,
  preview: 'Pratinjau', before: 'Sebelum', after: 'Sesudah', bgLight: 'Terang', bgDark: 'Gelap', bgChecker: 'Kotak', info: (w: string, h: string, vb: string, n: number) => `Ukuran ${w}×${h}${vb ? ` · viewBox ${vb}` : ''} · ${n} elemen`,
  formats: { svg: 'SVG', uri: 'Data URI', base64: 'Base64', css: 'CSS background', img: 'Tag <img>' },
  warnTitle: 'Perhatian',
  warn: (w: SvgWarning) => ({
    script: 'Berisi <script>. Berkas SVG yang dipakai langsung di halaman web bisa menjalankan kode; hapus bila tidak perlu.',
    events: `Berisi atribut event (${w.detail}). Hapus bila SVG berasal dari sumber tak tepercaya.`,
    externalRef: `Merujuk sumber eksternal (${w.detail}); tidak akan tampil bila dipakai lewat <img>.`,
    foreignObject: 'Berisi <foreignObject>; dukungan berbeda antar-aplikasi.',
  })[w.code],
  note: 'Pengoptimal ini konservatif dan berjalan di browser. Hasilnya selalu perlu dilihat di pratinjau; untuk kompresi jalur yang agresif, SVGO tetap lebih lengkap. Pratinjau memakai <img>, jadi skrip tidak dijalankan.',
  invalid: 'SVG tidak dapat diparse',
};
export type SvgDict = typeof id;
const en: SvgDict = {
  input: 'Original SVG', output: 'Optimized SVG', paste: 'Paste SVG code here, or upload / drop an .svg file', upload: 'Upload .svg', sample: 'Sample', clear: 'Clear',
  options: 'Options', precision: 'Number precision (decimals)',
  opt: {
    removeComments: 'Remove comments', removeMetadata: 'Remove metadata & editor data (Inkscape, Sketch, <?xml>, DOCTYPE)', removeTitleDesc: 'Remove <title> and <desc> (less accessible)', removeScripts: 'Remove <script> and on… attributes',
    removeUnusedIds: 'Remove unreferenced ids', minifyColors: 'Shorten colors (#aabbcc → #abc, rgb() → hex)', collapseGroups: 'Merge <g> without attributes', responsive: 'Drop width/height when a viewBox exists (size follows CSS)', minifyStyles: 'Minify CSS & style attributes',
  },
  stats: (before: string, after: string, pct: number) => `${before} → ${after} (${pct >= 0 ? `saved ${pct.toFixed(1)}%` : `grew ${(-pct).toFixed(1)}%`})`,
  preview: 'Preview', before: 'Before', after: 'After', bgLight: 'Light', bgDark: 'Dark', bgChecker: 'Checker', info: (w: string, h: string, vb: string, n: number) => `Size ${w}×${h}${vb ? ` · viewBox ${vb}` : ''} · ${n} elements`,
  formats: { svg: 'SVG', uri: 'Data URI', base64: 'Base64', css: 'CSS background', img: '<img> tag' },
  warnTitle: 'Heads up',
  warn: (w: SvgWarning) => ({
    script: 'Contains <script>. SVG files used directly in web pages can run code; remove it if unneeded.',
    events: `Contains event attributes (${w.detail}). Remove them if the SVG comes from an untrusted source.`,
    externalRef: `References an external resource (${w.detail}); it will not load when used through <img>.`,
    foreignObject: 'Contains <foreignObject>; support differs between apps.',
  })[w.code],
  note: 'This optimizer is conservative and runs in your browser. Always check the preview; for aggressive path compression SVGO is still more complete. The preview uses <img>, so scripts do not run.',
  invalid: 'The SVG could not be parsed',
};
export const svgDict: Record<Lang, SvgDict> = { id, en };
