// Menyiapkan harness uji browser: membundel komponen tool dengan esbuild (bukan build Next.js),
// membuat CSS dari app/globals.css, dan fixture gambar. Butuh: npm install, python3 + Pillow.
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url)), BUILD = join(HERE, '.build'), ROOT = join(HERE, '..', '..');
mkdirSync(join(BUILD, 'fixtures'), { recursive: true });

// 1) stub lucide-react: hanya ikon yang dipakai kode kita (tampilan ikon tidak diuji)
const icons = new Set();
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (f === 'node_modules' || f === '.next' || f === 'tests') continue; if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(f)) for (const m of readFileSync(p, 'utf8').matchAll(/import\s*\{([^}]*)\}\s*from\s*'lucide-react'/g)) m[1].split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach((n) => icons.add(n)); } };
for (const d of ['components', 'tools', 'app']) walk(join(ROOT, d));
writeFileSync(join(BUILD, 'lucide-stub.js'), `import React from 'react';\nconst mk = (n) => (p) => React.createElement('svg', { 'data-icon': n, width: p.size || 16, height: p.size || 16 });\n${[...icons].map((n) => `export const ${n} = mk('${n}');`).join('\n')}\nexport default {};\n`);

// 2) entry
const tools = { generator: 'generator/Generator', regex: 'regex/Regex', diff: 'diff/Diff', jsoncode: 'json-code/JsonCode', curl: 'curl/Curl', livecode: 'livecode/Livecode', color: 'color/Color', url: 'url/Url', qr: 'qr/Qr', scratchpad: 'scratchpad/Scratchpad', coret: 'coret/Coret', image: 'image/Image', diagram: 'diagram/Diagram', codesnap: 'codesnap/Codesnap', settings: '../components/SettingsView' };
const imp = Object.entries(tools).map(([k, p]) => `import ${k} from '${join(ROOT, 'tools', p).replace(/\\/g, '/')}';`).join('\n');
writeFileSync(join(BUILD, 'entry.jsx'), `import React from 'react';\nimport { createRoot } from 'react-dom/client';\n${imp}\nimport * as colorLib from '${join(ROOT, 'tools/color/lib/color').replace(/\\/g, '/')}';\nimport { NAMED } from '${join(ROOT, 'tools/color/lib/names').replace(/\\/g, '/')}';\nwindow.__color = { ...colorLib, NAMED };\nimport * as idbLib from '${join(ROOT, 'lib/idb').replace(/\\/g, '/')}';\nimport * as historyLib from '${join(ROOT, 'lib/history').replace(/\\/g, '/')}';\nimport * as quotaLib from '${join(ROOT, 'lib/quota').replace(/\\/g, '/')}';\nwindow.__lib = { idb: idbLib, history: historyLib, quota: quotaLib };\nconst C = { ${Object.keys(tools).join(', ')} };\nconst Comp = C[new URLSearchParams(location.search).get('t')];\ncreateRoot(document.getElementById('root')).render(<Comp />);\n`);
writeFileSync(join(BUILD, 'entry-pwa.jsx'), `import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport PwaRegister from '${join(ROOT, 'components/PwaRegister').replace(/\\/g, '/')}';\ncreateRoot(document.getElementById('root')).render(<PwaRegister />);\n`);

// zustand asli dipakai bila terpasang; bila tidak (sandbox offline) pakai shim minimal di tests/browser/zustand-shim.js
const hasZustand = (() => { try { createRequire(join(ROOT, 'package.json')).resolve('zustand'); return true; } catch { return false; } })();
const zshim = hasZustand ? {} : { zustand: join(ROOT, 'tests', 'browser', 'zustand-shim.js'), 'zustand/middleware': join(ROOT, 'tests', 'browser', 'zustand-shim.js') };
if (!hasZustand) console.log('(zustand tidak terpasang: memakai shim uji)');
const common = { bundle: true, format: 'iife', jsx: 'automatic', loader: { '.tsx': 'tsx', '.ts': 'ts' }, alias: { 'lucide-react': join(BUILD, 'lucide-stub.js'), '@': ROOT, ...zshim }, nodePaths: [join(ROOT, 'node_modules')], logLevel: 'error' };
await build({ ...common, entryPoints: [join(BUILD, 'entry.jsx')], outfile: join(BUILD, 'out.js'), define: { 'process.env.NODE_ENV': '"development"' } });
await build({ ...common, entryPoints: [join(BUILD, 'entry-pwa.jsx')], outfile: join(BUILD, 'pwa.js'), define: { 'process.env.NODE_ENV': '"production"' } });

// 3) CSS (hilangkan direktif Tailwind & fungsi theme())
writeFileSync(join(BUILD, 'app.css'), readFileSync(join(ROOT, 'app/globals.css'), 'utf8').replace(/@tailwind[^\n]*\n/g, '').replace(/theme\('fontFamily\.mono'\)/g, 'ui-monospace, monospace').replace(/theme\('fontFamily\.sans'\)/g, 'system-ui, sans-serif'));
writeFileSync(join(BUILD, 'page.html'), '<!doctype html><html><head><link rel="stylesheet" href="app.css"></head><body><div id="root"></div><script src="out.js"></script></body></html>');

// 4) fixture gambar (foto 2000x1500 ber-EXIF + GPS + orientasi 6; PNG transparan)
execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw
import numpy as np
rng = np.random.default_rng(3)
y, x = np.mgrid[0:1500, 0:2000]
arr = np.dstack([(x / 2000 * 255), (y / 1500 * 255), ((x + y) / 3500 * 255)]).astype('uint8')
arr = np.clip(arr.astype(int) + rng.integers(-12, 12, arr.shape), 0, 255).astype('uint8')
ex = Image.Exif(); ex[0x0112] = 6; ex[0x010f] = 'KameraMerk'; ex[0x0110] = 'Model X1'
g = ex.get_ifd(0x8825); g[1] = 'S'; g[2] = (6.0, 12.0, 30.0); g[3] = 'E'; g[4] = (106.0, 49.0, 12.0)
Image.fromarray(arr).save(r'${join(BUILD, 'fixtures', 'foto.jpg')}', quality=95, exif=ex)
tr = Image.new('RGBA', (300, 200), (0, 0, 0, 0)); ImageDraw.Draw(tr).ellipse((20, 20, 280, 180), fill=(255, 0, 0, 255)); tr.save(r'${join(BUILD, 'fixtures', 'trans.png')}')
`], { stdio: 'inherit' });
console.log('harness siap di', BUILD);
