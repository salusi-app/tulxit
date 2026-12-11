// Uji Generator favicon. Jalankan: npm run check:favicon
import { eq, throws, finish } from '../formatter/check-util';
import { DEFAULT_MANIFEST, ICON_SPECS, buildIco, buildManifest, contentBox, cornerRadius, htmlSnippet } from './lib/favicon';

eq('rencana berkas', ICON_SPECS.map((s) => s.file), ['favicon-16x16.png', 'favicon-32x32.png', 'favicon-48x48.png', 'apple-touch-icon.png', 'android-chrome-192x192.png', 'android-chrome-512x512.png', 'maskable-icon-512x512.png']);
eq('ukuran ico = 16,32,48', ICON_SPECS.filter((s) => s.inIco).map((s) => s.size), [16, 32, 48]);
eq('kotak penuh persegi', contentBox(100, 0, 'any', 50, 50), { x: 0, y: 0, w: 100, h: 100 });
eq('kotak dengan padding 10%', contentBox(100, 10, 'any', 50, 50), { x: 10, y: 10, w: 80, h: 80 });
eq('kotak rasio dijaga (lebar 2:1)', contentBox(100, 0, 'any', 200, 100), { x: 0, y: 25, w: 100, h: 50 });
eq('maskable min 10%', contentBox(100, 0, 'maskable', 10, 10), { x: 10, y: 10, w: 80, h: 80 });
eq('maskable padding lebih besar dihormati', contentBox(100, 20, 'maskable', 10, 10).w, 60);
eq('padding dibatasi 45%', contentBox(100, 99, 'any', 10, 10).w, 10);
eq('radius', [cornerRadius(100, 'square', 'any'), cornerRadius(100, 'rounded', 'any'), cornerRadius(100, 'circle', 'any'), cornerRadius(100, 'circle', 'maskable'), cornerRadius(100, 'rounded', 'apple')], [0, 22, 50, 0, 0]);
const a = new Uint8Array([1, 2, 3]), b = new Uint8Array([9, 8, 7, 6, 5]);
const ico = buildIco([{ size: 16, png: a }, { size: 256, png: b }]);
const dv = new DataView(ico.buffer);
eq('ico header', [dv.getUint16(0, true), dv.getUint16(2, true), dv.getUint16(4, true)], [0, 1, 2]);
eq('ico entri 1', [ico[6], ico[7], dv.getUint16(10, true), dv.getUint16(12, true), dv.getUint32(14, true), dv.getUint32(18, true)], [16, 16, 1, 32, 3, 38]);
eq('ico entri 2 (256 → 0)', [ico[22], ico[23], dv.getUint32(30, true), dv.getUint32(34, true)], [0, 0, 5, 41]);
eq('ico data & panjang', [Array.from(ico.slice(38)), ico.length], [[1, 2, 3, 9, 8, 7, 6, 5], 46]);
throws('ico kosong', () => buildIco([]), /minimal satu/);
const mf = JSON.parse(buildManifest({ ...DEFAULT_MANIFEST, name: 'Tulxit', shortName: '', themeColor: '#3069e0', description: 'Tool developer' }));
eq('manifest', [mf.name, mf.short_name, mf.display, mf.theme_color, mf.description, mf.icons.length, mf.icons[2].purpose], ['Tulxit', 'Tulxit', 'standalone', '#3069e0', 'Tool developer', 3, 'maskable']);
eq('manifest default tanpa nama', JSON.parse(buildManifest(DEFAULT_MANIFEST)).name, 'My App');
eq('manifest basePath', JSON.parse(buildManifest(DEFAULT_MANIFEST, '/app/')).icons[0].src, '/app/android-chrome-192x192.png');
eq('short_name dipotong 12', JSON.parse(buildManifest({ ...DEFAULT_MANIFEST, name: 'Aplikasi Sangat Panjang Sekali' })).short_name, 'Aplikasi San');
eq('snippet', htmlSnippet({ themeColor: '#fff' }).split('\n').length, 6);
eq('snippet basePath', htmlSnippet({ themeColor: '#fff' }, '/x').includes('href="/x/favicon.ico"'), true);
finish();
