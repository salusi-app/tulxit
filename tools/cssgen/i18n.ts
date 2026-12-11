import type { Lang } from '@/lib/context';

const id = {
  tabs: { shadow: 'Box-shadow', gradient: 'Gradient', radius: 'Border-radius', glass: 'Glassmorphism', layout: 'Flexbox / Grid' },
  selector: 'Selector', css: 'Kode CSS', previewBg: 'Latar pratinjau', bgLight: 'Terang', bgDark: 'Gelap', bgChecker: 'Kotak',
  sample: 'Pratinjau',
  shadow: {
    layers: 'Lapisan', add: 'Tambah lapisan', remove: 'Hapus lapisan', layer: (n: number) => `Lapisan ${n}`, x: 'Offset X', y: 'Offset Y', blur: 'Blur', spread: 'Spread', color: 'Warna', alpha: 'Opasitas', inset: 'Inset (bayangan dalam)',
    presets: 'Preset', preset: { soft: 'Lembut', layered: 'Berlapis', sharp: 'Tajam', inner: 'Dalam', neon: 'Neon' },
  },
  gradient: {
    type: 'Jenis', linear: 'Linear', radial: 'Radial', conic: 'Conic', angle: 'Sudut', shape: 'Bentuk', circle: 'Lingkaran', ellipse: 'Elips', stops: 'Titik warna', addStop: 'Tambah titik', removeStop: 'Hapus titik', pos: 'Posisi', alpha: 'Opasitas', color: 'Warna',
    presets: 'Preset', preset: { sunset: 'Senja', ocean: 'Laut', mint: 'Mint', aurora: 'Aurora', mono: 'Monokrom' },
  },
  radius: { linked: 'Samakan semua sudut', unit: 'Satuan', tl: 'Kiri atas', tr: 'Kanan atas', br: 'Kanan bawah', bl: 'Kiri bawah', all: 'Semua sudut', presets: 'Preset', preset: { none: 'Siku', soft: 'Lembut', pill: 'Pil', leaf: 'Daun', blob: 'Blob' } },
  glass: { color: 'Warna kaca', alpha: 'Opasitas latar', blur: 'Blur', saturate: 'Saturasi', border: 'Opasitas garis tepi', radius: 'Radius', shadow: 'Bayangan halus', title: 'Kartu kaca', body: 'Latar di belakang terlihat buram.', note: 'backdrop-filter butuh latar yang tampak di belakang elemen; didukung semua browser modern.' },
  layout: {
    mode: 'Mode', direction: 'Arah', wrap: 'Bungkus', justify: 'justify-content', align: 'align-items', gap: 'Jarak (gap)', items: 'Jumlah item', columns: 'Kolom', autoFit: 'Auto-fit (responsif)', minCol: 'Lebar kolom min.',
    dir: { row: 'row', 'row-reverse': 'row-reverse', column: 'column', 'column-reverse': 'column-reverse' },
  },
  note: 'Semua dihitung di browser. Salin kode CSS ke stylesheet Anda; pratinjau memakai deklarasi yang sama persis.',
};
export type CssGenDict = typeof id;
const en: CssGenDict = {
  tabs: { shadow: 'Box-shadow', gradient: 'Gradient', radius: 'Border-radius', glass: 'Glassmorphism', layout: 'Flexbox / Grid' },
  selector: 'Selector', css: 'CSS code', previewBg: 'Preview background', bgLight: 'Light', bgDark: 'Dark', bgChecker: 'Checker',
  sample: 'Preview',
  shadow: {
    layers: 'Layers', add: 'Add layer', remove: 'Remove layer', layer: (n: number) => `Layer ${n}`, x: 'Offset X', y: 'Offset Y', blur: 'Blur', spread: 'Spread', color: 'Color', alpha: 'Opacity', inset: 'Inset (inner shadow)',
    presets: 'Presets', preset: { soft: 'Soft', layered: 'Layered', sharp: 'Sharp', inner: 'Inner', neon: 'Neon' },
  },
  gradient: {
    type: 'Type', linear: 'Linear', radial: 'Radial', conic: 'Conic', angle: 'Angle', shape: 'Shape', circle: 'Circle', ellipse: 'Ellipse', stops: 'Color stops', addStop: 'Add stop', removeStop: 'Remove stop', pos: 'Position', alpha: 'Opacity', color: 'Color',
    presets: 'Presets', preset: { sunset: 'Sunset', ocean: 'Ocean', mint: 'Mint', aurora: 'Aurora', mono: 'Mono' },
  },
  radius: { linked: 'Link all corners', unit: 'Unit', tl: 'Top left', tr: 'Top right', br: 'Bottom right', bl: 'Bottom left', all: 'All corners', presets: 'Presets', preset: { none: 'Square', soft: 'Soft', pill: 'Pill', leaf: 'Leaf', blob: 'Blob' } },
  glass: { color: 'Glass color', alpha: 'Background opacity', blur: 'Blur', saturate: 'Saturation', border: 'Border opacity', radius: 'Radius', shadow: 'Soft shadow', title: 'Glass card', body: 'The background shows through, blurred.', note: 'backdrop-filter needs something visible behind the element; supported by all modern browsers.' },
  layout: {
    mode: 'Mode', direction: 'Direction', wrap: 'Wrap', justify: 'justify-content', align: 'align-items', gap: 'Gap', items: 'Item count', columns: 'Columns', autoFit: 'Auto-fit (responsive)', minCol: 'Min column width',
    dir: { row: 'row', 'row-reverse': 'row-reverse', column: 'column', 'column-reverse': 'column-reverse' },
  },
  note: 'Everything is computed in the browser. Copy the CSS into your stylesheet; the preview uses exactly the same declarations.',
};
export const cssgenDict: Record<Lang, CssGenDict> = { id, en };
