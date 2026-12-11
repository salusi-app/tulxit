// Penjaga kinerja/konsistensi (statis, tanpa Next): peta komponen = registry, preloader memakai chunk yang sama,
// font tidak lagi memblokir render, contoh Markdown tidak memuat Mermaid otomatis, dan SW menunggu jaringan tenang.
// Jalankan: npm run check:components
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { eq, finish } from './formatter/check-util';

const R = join(__dirname, '..'); const rd = (p: string) => readFileSync(join(R, p), 'utf8');
const comp = rd('tools/components.ts'), reg = rd('tools/registry.ts');
const [dynPart, preloadPart] = comp.split('export const toolPreloaders');
const keyOf = (l: string) => /^\s*'?([a-z-]+)'?:/.exec(l)![1];
const dyn = [...dynPart.matchAll(/^\s*'?([a-z-]+)'?: dynamic\(\(\) => import\('([^']+)'\)(.*)\),?$/gm)];
const pre = [...preloadPart.matchAll(/^\s*'?([a-z-]+)'?: \(\) => import\('([^']+)'\),$/gm)];
const ready = [...reg.matchAll(/slug: '([a-z-]+)'.*?ready: (true|false)/g)].filter((m) => m[2] === 'true').map((m) => m[1]);

eq('semua tool ready ada di toolComponents (dan sebaliknya)', dyn.map((m) => m[1]).sort(), [...ready].sort());
eq('toolPreloaders memuat slug yang sama', pre.map((m) => m[1]).sort(), [...ready].sort());
eq('jalur import preloader = jalur dynamic() (chunk yang sama, tidak menggandakan)', pre.map((m) => `${m[1]}:${m[2]}`).sort(), dyn.map((m) => `${m[1]}:${m[2]}`).sort());
eq('setiap dynamic() punya loading: ToolSkeleton', dyn.every((m) => /loading: ToolSkeleton/.test(m[3])), true);
eq('tidak ada baris dynamic()/import yang tidak terbaca (jumlah baris = jumlah tool)', [(dynPart.match(/: dynamic\(/g) ?? []).length, (preloadPart.match(/=> import\(/g) ?? []).length], [ready.length, ready.length]);
eq('import() literal (SSR perlu melihat jalur untuk menyertakan chunk di HTML)', /dynamic\(\(\) => import\('\.\//.test(dynPart) && !/import\(\s*[a-zA-Z_`]/.test(comp), true);

const explorer = rd('components/Explorer.tsx');
eq('Explorer memanaskan chunk saat hover/fokus/sentuh (satu daftar file untuk favorit dan folder)', [(explorer.match(/onMouseEnter=\{\(\) => preloadTool/g) ?? []).length, (explorer.match(/onFocus=\{\(\) => preloadTool/g) ?? []).length, (explorer.match(/onTouchStart=\{\(\) => preloadTool/g) ?? []).length], [1, 1, 1]);

const css = rd('app/globals.css'), layout = rd('app/layout.tsx');
eq('CSS tanpa @import eksternal (memblokir render)', /@import\s+url\(\s*['"]?https?:/.test(css), false);
eq('font memakai next/font (self-host) dan var(--font-inter) dipasang di <html>', [/from 'next\/font\/google'/.test(layout), /\$\{inter\.variable\}/.test(layout), /var\(--font-inter\)/.test(css)], [true, true, true]);
eq('Comic Neue (cadangan Comic Sans) di-host sendiri, tidak di-preload, variabelnya dipasang di <html>', [/Comic_Neue/.test(layout), /preload: false/.test(layout), /\$\{comic\.variable\}/.test(layout)], [true, true, true]);

const md = rd('tools/markdown/Markdown.tsx'); const sample = [...md.matchAll(/const SAMPLE(?:_ID|_EN)? = `([\s\S]*?)`;/g)].map((m) => m[1]).join('\n');
eq('contoh bawaan Markdown tidak memicu Mermaid (±1 MB gzip) saat dibuka', sample.length > 0 && !/mermaid/i.test(sample), true);
eq('Mermaid tetap tersedia lewat contoh/templat dan tetap lazy', [/Diagram Mermaid/.test(rd('tools/markdown/lib/content.ts')), /import\('mermaid'\)/.test(rd('tools/markdown/lib/render.ts')), /^import .*from 'mermaid'/m.test(rd('tools/markdown/lib/render.ts'))], [true, true, false]);

const sw = rd('public/sw.js');
eq('SW: precache menunggu jaringan tenang (quiet() per halaman dan per aset) dan mencatat aktivitas halaman', [(sw.match(/await quiet\(\)/g) ?? []).length >= 2, /lastActivity = Date\.now\(\)/.test(sw), /QUIET_MS = 2500/.test(sw)], [true, true, true]);
eq('PwaRegister melewati 2G dan Hemat Data', /effectiveType === 'slow-2g'/.test(rd('components/PwaRegister.tsx')) && /saveData/.test(rd('components/PwaRegister.tsx')), true);
void keyOf;
finish();
