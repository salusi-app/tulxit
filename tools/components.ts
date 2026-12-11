// Peta slug -> komponen tool. Dimuat lazy supaya tiap tool jadi chunk sendiri.
// Setelah menambah baris di sini, ubah `ready: true` di registry.ts.
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import ToolSkeleton from '@/components/ToolSkeleton';

export const toolComponents: Record<string, ComponentType> = {
  crypto: dynamic(() => import('./crypto/Crypto'), { loading: ToolSkeleton }),
  formatter: dynamic(() => import('./formatter/Formatter'), { loading: ToolSkeleton }),
  markdown: dynamic(() => import('./markdown/Markdown'), { loading: ToolSkeleton }),
  time: dynamic(() => import('./time/Time'), { loading: ToolSkeleton }),
  generator: dynamic(() => import('./generator/Generator'), { loading: ToolSkeleton }),
  regex: dynamic(() => import('./regex/Regex'), { loading: ToolSkeleton }),
  diff: dynamic(() => import('./diff/Diff'), { loading: ToolSkeleton }),
  'json-code': dynamic(() => import('./json-code/JsonCode'), { loading: ToolSkeleton }),
  livecode: dynamic(() => import('./livecode/Livecode'), { loading: ToolSkeleton }),
  url: dynamic(() => import('./url/Url'), { loading: ToolSkeleton }),
  qr: dynamic(() => import('./qr/Qr'), { loading: ToolSkeleton }),
  image: dynamic(() => import('./image/Image'), { loading: ToolSkeleton }),
  color: dynamic(() => import('./color/Color'), { loading: ToolSkeleton }),
  doodle: dynamic(() => import('./coret/Coret'), { loading: ToolSkeleton }),
  curl: dynamic(() => import('./curl/Curl'), { loading: ToolSkeleton }),
  diagram: dynamic(() => import('./diagram/Diagram'), { loading: ToolSkeleton }),
  ocr: dynamic(() => import('./ocr/Ocr'), { loading: ToolSkeleton }),
  codesnap: dynamic(() => import('./codesnap/Codesnap'), { loading: ToolSkeleton }),
  git: dynamic(() => import('./git/Git'), { loading: ToolSkeleton }),
  gitignore: dynamic(() => import('./gitignore/Gitignore'), { loading: ToolSkeleton }),
  cssgen: dynamic(() => import('./cssgen/CssGen'), { loading: ToolSkeleton }),
  svg: dynamic(() => import('./svg/Svg'), { loading: ToolSkeleton }),
  favicon: dynamic(() => import('./favicon/Favicon'), { loading: ToolSkeleton }),
  meta: dynamic(() => import('./meta/Meta'), { loading: ToolSkeleton }),
  seeder: dynamic(() => import('./seeder/Seeder'), { loading: ToolSkeleton }),
  devcalc: dynamic(() => import('./devcalc/DevCalc'), { loading: ToolSkeleton }),
};

// Pemanasan chunk tool (mis. saat kursor di atas menu) supaya klik pertama tidak menunggu unduhan.
// Harus tetap literal import() agar webpack memakai chunk yang SAMA dengan dynamic() di atas (tidak menggandakan).
export const toolPreloaders: Record<string, () => Promise<unknown>> = {
  crypto: () => import('./crypto/Crypto'),
  formatter: () => import('./formatter/Formatter'),
  markdown: () => import('./markdown/Markdown'),
  time: () => import('./time/Time'),
  generator: () => import('./generator/Generator'),
  regex: () => import('./regex/Regex'),
  diff: () => import('./diff/Diff'),
  'json-code': () => import('./json-code/JsonCode'),
  livecode: () => import('./livecode/Livecode'),
  url: () => import('./url/Url'),
  qr: () => import('./qr/Qr'),
  image: () => import('./image/Image'),
  color: () => import('./color/Color'),
  doodle: () => import('./coret/Coret'),
  curl: () => import('./curl/Curl'),
  diagram: () => import('./diagram/Diagram'),
  ocr: () => import('./ocr/Ocr'),
  codesnap: () => import('./codesnap/Codesnap'),
  git: () => import('./git/Git'),
  gitignore: () => import('./gitignore/Gitignore'),
  cssgen: () => import('./cssgen/CssGen'),
  svg: () => import('./svg/Svg'),
  favicon: () => import('./favicon/Favicon'),
  meta: () => import('./meta/Meta'),
  seeder: () => import('./seeder/Seeder'),
  devcalc: () => import('./devcalc/DevCalc'),
};
export const preloadTool = (slug: string) => { void toolPreloaders[slug]?.().catch(() => { /* gagal unduh: biarkan dynamic() mencoba lagi saat dibuka */ }); };
