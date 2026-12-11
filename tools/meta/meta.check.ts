// Uji generator meta tag / robots / sitemap. Jalankan: npm run check:meta
import { eq, throws, finish } from '../formatter/check-util';
import { DEFAULT_META, buildMeta, buildRobots, buildSitemap, checkMeta, clip, crumbOf, hostOf, robotsPreset, type MetaForm } from './lib/meta';

const f: MetaForm = { ...DEFAULT_META, title: 'Tulxit — Tool Developer', description: 'Kumpulan tool harian developer, jalan di browser.', canonical: 'https://tulxit.dev/', ogImage: 'https://tulxit.dev/og.png', ogImageAlt: 'Logo "Tulxit"', siteName: 'Tulxit', twitterSite: '@tulxit', themeColor: '#3069e0' };
const html = buildMeta(f);
eq('meta dasar', html.split('\n').slice(0, 4), ['<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">', '<title>Tulxit — Tool Developer</title>', '<meta name="description" content="Kumpulan tool harian developer, jalan di browser.">']);
eq('canonical + theme', [html.includes('<link rel="canonical" href="https://tulxit.dev/">'), html.includes('<meta name="theme-color" content="#3069e0">')], [true, true]);
eq('og memakai fallback title/desc/url', [html.includes('<meta property="og:title" content="Tulxit — Tool Developer">'), html.includes('<meta property="og:url" content="https://tulxit.dev/">'), html.includes('<meta property="og:image:alt" content="Logo &quot;Tulxit&quot;">')], [true, true, true]);
eq('twitter card default', [html.includes('<meta name="twitter:card" content="summary_large_image">'), html.includes('<meta name="twitter:site" content="@tulxit">')], [true, true]);
eq('robots default tidak ditulis', html.includes('name="robots"'), false);
eq('noindex ditulis', buildMeta({ ...f, index: false, follow: false }).includes('<meta name="robots" content="noindex, nofollow">'), true);
eq('twitter none', buildMeta({ ...f, twitterCard: 'none' }).includes('twitter:'), false);
eq('favicon link', buildMeta({ ...f, favicons: true }).includes('rel="apple-touch-icon"'), true);
eq('escape atribut', buildMeta({ ...DEFAULT_META, description: 'a "b" <c> & d' }).includes('content="a &quot;b&quot; &lt;c&gt; &amp; d"'), true);
eq('form kosong hanya charset+viewport', buildMeta(DEFAULT_META), '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">');
eq('peringatan form kosong', checkMeta(DEFAULT_META).map((w) => w.code), ['titleEmpty', 'descEmpty', 'noCanonical', 'noImage']);
eq('peringatan panjang & relatif', checkMeta({ ...f, title: 'x'.repeat(70), description: 'y'.repeat(200), ogImage: '/og.png', index: false, twitterSite: 'tulxit' }).map((w) => w.code), ['titleLong', 'descLong', 'imageRelative', 'noindex', 'twitterHandle']);
eq('form bagus tanpa peringatan', checkMeta({ ...f, title: 'Tulxit — Tool Developer Harian', description: 'Kumpulan tool harian developer yang berjalan penuh di browser tanpa server, aman dan cepat.' }), []);
eq('clip', [clip('abcdef', 4), clip('abc', 4)], ['abc…', 'abc']);
eq('host & crumb', [hostOf('https://a.dev/x/y'), crumbOf('https://a.dev/x/y')], ['a.dev', 'a.dev › x › y']);
// robots
eq('robots allow', buildRobots(robotsPreset('allow', 'https://a.dev/sitemap.xml')), 'User-agent: *\nAllow: /\n\nSitemap: https://a.dev/sitemap.xml\n');
eq('robots block', buildRobots(robotsPreset('block', 'x')), 'User-agent: *\nDisallow: /\n');
eq('robots disallow kosong', buildRobots({ rules: [{ agent: '*', allow: [], disallow: [] }], sitemaps: [] }), 'User-agent: *\nDisallow:\n');
eq('robots standard', buildRobots(robotsPreset('standard', '')).split('\n').slice(0, 5), ['User-agent: *', 'Allow: /', 'Disallow: /admin/', 'Disallow: /api/', 'Disallow: /tmp/']);
const noai = buildRobots(robotsPreset('noai', ''));
eq('robots noai memuat GPTBot dan ClaudeBot', [noai.includes('User-agent: GPTBot\nDisallow: /'), noai.includes('User-agent: ClaudeBot')], [true, true]);
eq('crawl-delay & host', buildRobots({ rules: [{ agent: 'Bingbot', allow: [], disallow: ['/x'], crawlDelay: 5 }], sitemaps: [], host: 'a.dev' }), 'User-agent: Bingbot\nDisallow: /x\nCrawl-delay: 5\n\nHost: a.dev\n');
// sitemap
const sm = buildSitemap({ base: 'https://a.dev/', lines: '/\n/blog\nblog/post-1\nhttps://a.dev/blog\n\nhttps://a.dev/x?a=1&b=2', lastmod: '2026-12-07', changefreq: 'weekly', priority: '0.8' });
eq('sitemap hitung', [sm.count, sm.duplicates, sm.skipped], [4, 1, []]);
eq('sitemap isi', sm.xml.includes('<loc>https://a.dev/blog/post-1</loc>\n    <lastmod>2026-12-07</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>'), true);
eq('sitemap escape &', sm.xml.includes('a=1&amp;b=2'), true);
eq('sitemap kepala', sm.xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), true);
eq('sitemap tanpa base: path dilewati', buildSitemap({ base: '', lines: '/a\nhttps://x.dev/b', lastmod: '', changefreq: '', priority: '' }).skipped, ['/a']);
eq('sitemap kosong valid', buildSitemap({ base: '', lines: '', lastmod: '', changefreq: '', priority: '' }).xml.endsWith('</urlset>\n'), true);
throws('lastmod salah', () => buildSitemap({ base: 'https://a.dev', lines: '/', lastmod: '7/12/2026', changefreq: '', priority: '' }), /YYYY-MM-DD/);
throws('priority salah', () => buildSitemap({ base: 'https://a.dev', lines: '/', lastmod: '', changefreq: '', priority: '2' }), /0\.0–1\.0/);
finish();
