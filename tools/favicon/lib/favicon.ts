// Generator favicon & app icon: rencana berkas, geometri gambar, ICO (berisi PNG), manifest, dan cuplikan HTML.
// Penggambaran ke canvas ada di komponen; di sini semua murni supaya bisa diuji.
export type Shape = 'square' | 'rounded' | 'circle';
export type IconKind = 'any' | 'apple' | 'maskable';
export interface IconSpec { file: string; size: number; kind: IconKind; inIco?: boolean }

export const ICON_SPECS: IconSpec[] = [
  { file: 'favicon-16x16.png', size: 16, kind: 'any', inIco: true },
  { file: 'favicon-32x32.png', size: 32, kind: 'any', inIco: true },
  { file: 'favicon-48x48.png', size: 48, kind: 'any', inIco: true },
  { file: 'apple-touch-icon.png', size: 180, kind: 'apple' },
  { file: 'android-chrome-192x192.png', size: 192, kind: 'any' },
  { file: 'android-chrome-512x512.png', size: 512, kind: 'any' },
  { file: 'maskable-icon-512x512.png', size: 512, kind: 'maskable' },
];

export interface Box { x: number; y: number; w: number; h: number }
/** Kotak tempat gambar sumber digambar (dipusatkan, rasio dijaga). Maskable minimal 10% safe-zone tiap sisi. */
export function contentBox(size: number, paddingPct: number, kind: IconKind, srcW: number, srcH: number): Box {
  const pad = Math.min(45, Math.max(kind === 'maskable' ? 10 : 0, paddingPct)) / 100 * size;
  const room = size - pad * 2, s = Math.min(room / srcW, room / srcH);
  const w = srcW * s, h = srcH * s;
  return { x: (size - w) / 2, y: (size - h) / 2, w, h };
}
/** Radius sudut latar. apple/maskable selalu persegi penuh (OS yang memotong). */
export function cornerRadius(size: number, shape: Shape, kind: IconKind): number {
  if (kind !== 'any') return 0;
  return shape === 'circle' ? size / 2 : shape === 'rounded' ? size * 0.22 : 0;
}

/** Bangun berkas .ico dari PNG (format ICO modern boleh berisi PNG langsung). */
export function buildIco(images: { size: number; png: Uint8Array }[]): Uint8Array {
  if (!images.length) throw new Error('ICO butuh minimal satu gambar.');
  const n = images.length, head = 6 + 16 * n;
  const total = head + images.reduce((s, i) => s + i.png.length, 0);
  const out = new Uint8Array(total), dv = new DataView(out.buffer);
  dv.setUint16(0, 0, true); dv.setUint16(2, 1, true); dv.setUint16(4, n, true);
  let off = head;
  images.forEach((img, i) => {
    const p = 6 + 16 * i, dim = img.size >= 256 ? 0 : img.size;
    out[p] = dim; out[p + 1] = dim; out[p + 2] = 0; out[p + 3] = 0;
    dv.setUint16(p + 4, 1, true); dv.setUint16(p + 6, 32, true);
    dv.setUint32(p + 8, img.png.length, true); dv.setUint32(p + 12, off, true);
    out.set(img.png, off); off += img.png.length;
  });
  return out;
}

export interface ManifestForm { name: string; shortName: string; themeColor: string; backgroundColor: string; display: 'standalone' | 'minimal-ui' | 'fullscreen' | 'browser'; startUrl: string; description: string }
export const DEFAULT_MANIFEST: ManifestForm = { name: '', shortName: '', themeColor: '#ffffff', backgroundColor: '#ffffff', display: 'standalone', startUrl: '/', description: '' };
export function buildManifest(f: ManifestForm, basePath = ''): string {
  const base = basePath.replace(/\/+$/, '');
  const m: Record<string, unknown> = {
    name: f.name.trim() || 'My App', short_name: f.shortName.trim() || f.name.trim().slice(0, 12) || 'App',
    ...(f.description.trim() ? { description: f.description.trim() } : {}),
    start_url: f.startUrl.trim() || '/', display: f.display, theme_color: f.themeColor, background_color: f.backgroundColor,
    icons: [
      { src: `${base}/android-chrome-192x192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${base}/android-chrome-512x512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${base}/maskable-icon-512x512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return JSON.stringify(m, null, 2) + '\n';
}
export function htmlSnippet(f: { themeColor: string }, basePath = ''): string {
  const b = basePath.replace(/\/+$/, '');
  return [
    `<link rel="icon" href="${b}/favicon.ico" sizes="48x48">`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${b}/favicon-32x32.png">`,
    `<link rel="icon" type="image/png" sizes="16x16" href="${b}/favicon-16x16.png">`,
    `<link rel="apple-touch-icon" href="${b}/apple-touch-icon.png">`,
    `<link rel="manifest" href="${b}/site.webmanifest">`,
    `<meta name="theme-color" content="${f.themeColor}">`,
  ].join('\n');
}
