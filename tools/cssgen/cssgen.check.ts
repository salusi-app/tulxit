// Uji logika CSS Generator. Jalankan: npm run check:cssgen
import { eq, finish } from '../formatter/check-util';
import { colorWithAlpha, gradientDecl, glassDecl, layoutDecl, radiusDecl, shadowDecl, toCss, toStyle, DEFAULT_GLASS, DEFAULT_LAYOUT, hexToRgb } from './lib/css';

eq('hex pendek', hexToRgb('#fa0'), [255, 170, 0]);
eq('hex salah', hexToRgb('#xyz'), null);
eq('warna alpha 1 = hex', colorWithAlpha('#ABC', 1), '#aabbcc');
eq('warna alpha 0.5 = rgba', colorWithAlpha('#000000', 0.5), 'rgba(0, 0, 0, 0.5)');
eq('shadow 2 lapis', shadowDecl([{ x: 0, y: 4, blur: 12, spread: 0, color: '#000000', alpha: 0.25, inset: false }, { x: 2, y: 2, blur: 0, spread: -1, color: '#ff0000', alpha: 1, inset: true }]),
  [['box-shadow', '0 4px 12px 0 rgba(0, 0, 0, 0.25), inset 2px 2px 0 -1px rgba(255, 0, 0, 1)']]);
eq('shadow kosong', shadowDecl([]), [['box-shadow', 'none']]);
eq('gradient linear urut', gradientDecl({ type: 'linear', angle: 90, shape: 'circle', stops: [{ color: '#ff0000', alpha: 1, pos: 100 }, { color: '#0000ff', alpha: 0.5, pos: 0 }] }),
  [['background', '#0000ff'], ['background', 'linear-gradient(90deg, rgba(0, 0, 255, 0.5) 0%, #ff0000 100%)']]);
eq('gradient radial', gradientDecl({ type: 'radial', angle: 0, shape: 'ellipse', stops: [{ color: '#000000', alpha: 1, pos: 0 }, { color: '#ffffff', alpha: 1, pos: 100 }] })[1][1], 'radial-gradient(ellipse at center, #000000 0%, #ffffff 100%)');
eq('gradient conic', gradientDecl({ type: 'conic', angle: 45, shape: 'circle', stops: [{ color: '#000000', alpha: 1, pos: 0 }, { color: '#ffffff', alpha: 1, pos: 100 }] })[1][1], 'conic-gradient(from 45deg at center, #000000 0%, #ffffff 100%)');
eq('radius sama', radiusDecl({ tl: 8, tr: 8, br: 8, bl: 8, unit: 'px' }), [['border-radius', '8px']]);
eq('radius 2 nilai', radiusDecl({ tl: 8, tr: 0, br: 8, bl: 0, unit: 'px' }), [['border-radius', '8px 0']]);
eq('radius 3 nilai', radiusDecl({ tl: 1, tr: 2, br: 3, bl: 2, unit: '%' }), [['border-radius', '1% 2% 3%']]);
eq('radius 4 nilai', radiusDecl({ tl: 1, tr: 2, br: 3, bl: 4, unit: 'rem' }), [['border-radius', '1rem 2rem 3rem 4rem']]);
const g = glassDecl(DEFAULT_GLASS);
eq('glass punya prefix webkit', g.map((x) => x[0]), ['background', 'backdrop-filter', '-webkit-backdrop-filter', 'border-radius', 'border', 'box-shadow']);
eq('glass nilai', g[1][1], 'blur(14px) saturate(160%)');
eq('layout flex default', layoutDecl(DEFAULT_LAYOUT), [['display', 'flex'], ['flex-wrap', 'wrap'], ['gap', '12px']]);
eq('layout grid', layoutDecl({ ...DEFAULT_LAYOUT, mode: 'grid', columns: 4, justify: 'center', gap: 0 }), [['display', 'grid'], ['grid-template-columns', 'repeat(4, 1fr)'], ['justify-content', 'center']]);
eq('layout grid auto-fit', layoutDecl({ ...DEFAULT_LAYOUT, mode: 'grid', autoFit: true, minCol: 200, gap: 8 })[1][1], 'repeat(auto-fit, minmax(200px, 1fr))');
eq('toCss', toCss('.box', [['color', 'red'], ['margin', '0']]), '.box {\n  color: red;\n  margin: 0;\n}');
eq('toStyle camelCase + webkit', toStyle([['border-radius', '4px'], ['-webkit-backdrop-filter', 'blur(2px)']]), { borderRadius: '4px', WebkitBackdropFilter: 'blur(2px)' });
finish();
