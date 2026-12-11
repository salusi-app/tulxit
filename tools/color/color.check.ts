// Uji Warna. Jalankan: npm run check:color
import { eq, finish } from '../formatter/check-util';
import { parseColor, toHex, formats, rgbToHsl, rgbToHsv, rgbToHwb, rgbToOklch, contrast, wcag, fixContrast, scheme, tailwindScale, nearestName, luminance, type RGBA } from './lib/color';
import { NAMED } from './lib/names';

const c = (s: string) => parseColor(s)!;
const near = (a: number, b: number, e = 0.01) => Math.abs(a - b) <= e;

// parsing
eq('hex 3/4/6/8', ['#f00', '#f008', '#ff0000', '#ff000080', 'FF0000'].map((x) => toHex(c(x), true)), ['#ff0000ff', '#ff000088', '#ff0000ff', '#ff000080', '#ff0000ff']);
eq('"f00" tanpa # ditolak (ambigu)', parseColor('f00'), null);
eq('rgb koma/spasi/persen/alfa', ['rgb(255, 0, 0)', 'rgb(255 0 0)', 'rgb(100% 0% 0%)', 'rgba(255,0,0,0.5)', 'rgb(255 0 0 / 50%)'].map((x) => toHex(c(x), true)), ['#ff0000ff', '#ff0000ff', '#ff0000ff', '#ff000080', '#ff000080']);
eq('hsl', [toHex(c('hsl(0 100% 50%)')), toHex(c('hsl(120, 100%, 25%)')), toHex(c('hsla(240deg 100% 50% / 1)')), toHex(c('hsl(0.5turn 100% 50%)'))], ['#ff0000', '#008000', '#0000ff', '#00ffff']);
eq('hwb', [toHex(c('hwb(0 0% 0%)')), toHex(c('hwb(0 100% 0%)')), toHex(c('hwb(0 50% 50%)'))], ['#ff0000', '#ffffff', '#808080']);
eq('oklch merah', toHex(c('oklch(0.628 0.2577 29.23)')), '#ff0000');
eq('transparent', c('transparent').a, 0);
eq('nama warna', [toHex(c('rebeccapurple')), toHex(c('Tomato')), toHex(c('navy'))], ['#663399', '#ff6347', '#000080']);
eq('rebeccapurple ada', NAMED.rebeccapurple, '#663399');
eq('ditolak', ['', 'merah', 'rgb(1,2)', 'rgb(a,b,c)', '#12', '#ggg', 'hsl(x 1% 1%)', 'rgb(1 2 3 4 5)'].map(parseColor), Array(8).fill(null));
eq('clamp rgb di luar rentang', toHex(c('rgb(300, -5, 0)')), '#ff0000');

// konversi: nilai acuan
eq('hsl merah/abu/putih', [rgbToHsl(c('#f00')), rgbToHsl(c('#808080')).s, rgbToHsl(c('#fff')).l], [{ h: 0, s: 100, l: 50 }, 0, 100]);
eq('hsl #336699', ((x) => [Math.round(x.h), Math.round(x.s), Math.round(x.l)])(rgbToHsl(c('#336699'))), [210, 50, 40]);
eq('hsv #336699', ((x) => [Math.round(x.h), Math.round(x.s), Math.round(x.v)])(rgbToHsv(c('#336699'))), [210, 67, 60]);
eq('hwb #336699', ((x) => [Math.round(x.h), Math.round(x.w), Math.round(x.b)])(rgbToHwb(c('#336699'))), [210, 20, 40]);
{ const o = rgbToOklch(c('#ff0000')); eq('oklch merah (acuan CSS Color 4)', [near(o.L, 0.6279, 0.001), near(o.C, 0.2577, 0.001), near(o.h, 29.23, 0.05)], [true, true, true]); }
{ const o = rgbToOklch(c('#ffffff')); eq('oklch putih', [near(o.L, 1, 0.001), near(o.C, 0, 0.001)], [true, true]); }
// round-trip 2000 warna acak: HEX/RGB persis; HSL/HWB (dibulatkan ke integer) dan OKLCH (4 desimal) dalam toleransi
{ let bad = 0, worst = 0; let s = 7; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  const tol: Record<string, number> = { HEX: 0, RGB: 0, HSL: 4.2, HWB: 3.1, OKLCH: 1 };
  for (let i = 0; i < 2000; i++) { const x: RGBA = { r: Math.floor(rnd() * 256), g: Math.floor(rnd() * 256), b: Math.floor(rnd() * 256), a: 1 };
    for (const f of formats(x)) { if (f.label === 'HSV') continue; const y = c(f.value); const d = Math.max(Math.abs(y.r - x.r), Math.abs(y.g - x.g), Math.abs(y.b - x.b)); worst = Math.max(worst, f.label === 'HSL' ? d : 0); if (d > tol[f.label] + 1e-9) { bad++; if (bad < 4) console.log('  gagal', f, x); } } }
  eq('bolak-balik 2000 warna (HEX/RGB persis, HSL ±4, HWB ±3, OKLCH ±1; terukur 20.000 warna: 4.11 / 3.07 / 0.67)', bad, 0); }
eq('format alfa', formats(c('#ff000080')).map((f) => f.value).slice(0, 3), ['#ff000080', 'rgb(255 0 0 / 0.502)', 'hsl(0 100% 50% / 0.502)']);
eq('nama terdekat', [nearestName(c('#ff6347')), nearestName(c('#fe6347')).name], [{ name: 'tomato', exact: true }, 'tomato']);

// kontras WCAG: vektor terkenal
eq('hitam/putih 21:1', contrast(c('#000'), c('#fff')), 21);
eq('putih/putih 1:1', contrast(c('#fff'), c('#fff')), 1);
eq('#777 di putih = 4.48 (gagal AA)', [Math.round(contrast(c('#777'), c('#fff')) * 100) / 100, wcag(c('#777'), c('#fff')).aaNormal], [4.48, false]);
eq('#767676 di putih = 4.54 (lulus AA)', [Math.round(contrast(c('#767676'), c('#fff')) * 100) / 100, wcag(c('#767676'), c('#fff')).aaNormal], [4.54, true]);
eq('luminansi merah/hijau/biru', [luminance(c('#f00')), luminance(c('#0f0')), luminance(c('#00f'))].map((x) => Math.round(x * 10000) / 10000), [0.2126, 0.7152, 0.0722]);
eq('simetris', contrast(c('#123456'), c('#fedcba')), contrast(c('#fedcba'), c('#123456')));
eq('level AA/AAA besar & UI (#595959 di putih = 7.0)', ((v) => [Math.round(v.ratio * 10) / 10, v.aaLarge, v.aaaLarge, v.ui])(wcag(c('#595959'), c('#fff'))), [7, true, true, true]);
eq('fg semi-transparan dikomposit ke latar', near(contrast(c('rgb(0 0 0 / 50%)'), c('#fff')), 3.98, 0.01), true);
// perbaikan kontras
{ const f = fixContrast(c('#777'), c('#fff'), 4.5)!; eq('fixContrast #777 -> lulus 4.5, tetap abu', [contrast(f, c('#fff')) >= 4.5, near(rgbToOklch(f).C, rgbToOklch(c('#777')).C, 0.01)], [true, true]); }
{ const f = fixContrast(c('#445588'), c('#222233'), 7)!; eq('fixContrast ke arah lebih terang di latar gelap', [contrast(c('#445588'), c('#222233')) < 7, contrast(f, c('#222233')) >= 7, luminance(f) > luminance(c('#445588'))], [true, true, true]); }
{ let bad = 0, nul = 0, n = 0; let sd = 5; const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 1500; i++) { const f2: RGBA = { r: Math.floor(rnd() * 256), g: Math.floor(rnd() * 256), b: Math.floor(rnd() * 256), a: 1 }, b2: RGBA = { r: Math.floor(rnd() * 256), g: Math.floor(rnd() * 256), b: Math.floor(rnd() * 256), a: 1 }; const t = [3, 4.5, 7][i % 3];
    const r = fixContrast(f2, b2, t); n++; if (!r) { nul++; continue; } const viaHex = parseColor(toHex(r))!; if (contrast(viaHex, b2) < t) bad++; }
  eq(`fixContrast: hasil SETELAH dibulatkan ke HEX tetap ≥ target (1500 pasangan acak; ${nul} mustahil)`, bad, 0); }
eq('fixContrast sudah lulus -> tidak berubah', toHex(fixContrast(c('#000'), c('#fff'))!), '#000000');
eq('fixContrast mustahil -> null', fixContrast(c('#777'), c('#808080'), 21), null);

// palet
eq('komplementer', toHex(scheme(c('#ff0000'), 'complementary')[1]), '#00ffff');
eq('triadik', scheme(c('#ff0000'), 'triadic').map((x) => toHex(x)), ['#ff0000', '#00ff00', '#0000ff']);
eq('tetradik 4 warna', scheme(c('#3366ff'), 'tetradic').length, 4);
eq('split', scheme(c('#ff0000'), 'split').map((x) => rgbToHsl(x).h).map(Math.round), [0, 150, 210]);
eq('monokrom: L menurun, hue sama', ((l) => l.every((v, i) => i === 0 || v < l[i - 1]))(scheme(c('#3366ff'), 'monochrome').map((x) => rgbToOklch(x).L)), true);
{ const sc = tailwindScale(c('#3069e0')); const Ls = sc.map((s) => rgbToOklch(s.color).L);
  eq('skala 11 langkah, L menurun, 50 terang & 950 gelap', [sc.length, Ls.every((v, i) => i === 0 || v < Ls[i - 1]), Ls[0] > 0.93, Ls[10] < 0.26], [11, true, true, true]);
  eq('hue skala konsisten (±8°)', sc.slice(2, 9).every((s) => Math.abs(rgbToOklch(s.color).h - rgbToOklch(c('#3069e0')).h) < 8), true); }
finish();
