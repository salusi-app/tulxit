// Generator meta tag / Open Graph / Twitter Card, robots.txt, dan sitemap.xml. Murni, tanpa dependensi.
const attr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export interface MetaForm {
  lang: string; title: string; description: string; canonical: string; keywords: string; author: string; themeColor: string;
  index: boolean; follow: boolean; viewport: boolean;
  ogType: 'website' | 'article' | 'product' | 'profile'; siteName: string; ogTitle: string; ogDescription: string; ogUrl: string; ogImage: string; ogImageAlt: string; ogLocale: string;
  twitterCard: 'summary' | 'summary_large_image' | 'none'; twitterSite: string; twitterCreator: string;
  favicons: boolean;
}
export const DEFAULT_META: MetaForm = {
  lang: 'id', title: '', description: '', canonical: '', keywords: '', author: '', themeColor: '',
  index: true, follow: true, viewport: true,
  ogType: 'website', siteName: '', ogTitle: '', ogDescription: '', ogUrl: '', ogImage: '', ogImageAlt: '', ogLocale: 'id_ID',
  twitterCard: 'summary_large_image', twitterSite: '', twitterCreator: '', favicons: false,
};

export function buildMeta(f: MetaForm): string {
  const L: string[] = [];
  const m = (name: string, content: string) => content.trim() && L.push(`<meta name="${name}" content="${attr(content.trim())}">`);
  const p = (prop: string, content: string) => content.trim() && L.push(`<meta property="${prop}" content="${attr(content.trim())}">`);
  L.push('<meta charset="utf-8">');
  if (f.viewport) L.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
  if (f.title.trim()) L.push(`<title>${attr(f.title.trim())}</title>`);
  m('description', f.description);
  m('keywords', f.keywords);
  m('author', f.author);
  const robots = `${f.index ? 'index' : 'noindex'}, ${f.follow ? 'follow' : 'nofollow'}`;
  if (robots !== 'index, follow') m('robots', robots);
  m('theme-color', f.themeColor);
  if (f.canonical.trim()) L.push(`<link rel="canonical" href="${attr(f.canonical.trim())}">`);
  if (f.favicons) L.push('<link rel="icon" href="/favicon.ico" sizes="any">', '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">', '<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '<link rel="manifest" href="/site.webmanifest">');
  const t = f.ogTitle.trim() || f.title.trim(), d = f.ogDescription.trim() || f.description.trim(), u = f.ogUrl.trim() || f.canonical.trim();
  if (t || d || f.ogImage.trim()) {
    L.push('');
    p('og:type', f.ogType); p('og:site_name', f.siteName); p('og:title', t); p('og:description', d); p('og:url', u);
    p('og:image', f.ogImage); if (f.ogImage.trim()) p('og:image:alt', f.ogImageAlt); p('og:locale', f.ogLocale);
  }
  if (f.twitterCard !== 'none' && (t || d || f.ogImage.trim())) {
    L.push('');
    m('twitter:card', f.twitterCard); m('twitter:site', f.twitterSite); m('twitter:creator', f.twitterCreator);
    m('twitter:title', t); m('twitter:description', d); m('twitter:image', f.ogImage);
  }
  return L.join('\n');
}

export interface MetaWarning { code: 'titleEmpty' | 'titleLong' | 'titleShort' | 'descEmpty' | 'descLong' | 'descShort' | 'noCanonical' | 'imageRelative' | 'noImage' | 'urlRelative' | 'noindex' | 'twitterHandle'; detail?: string }
export function checkMeta(f: MetaForm): MetaWarning[] {
  const w: MetaWarning[] = [];
  const title = f.title.trim(), desc = f.description.trim();
  if (!title) w.push({ code: 'titleEmpty' }); else if (title.length > 60) w.push({ code: 'titleLong', detail: String(title.length) }); else if (title.length < 20) w.push({ code: 'titleShort', detail: String(title.length) });
  if (!desc) w.push({ code: 'descEmpty' }); else if (desc.length > 160) w.push({ code: 'descLong', detail: String(desc.length) }); else if (desc.length < 70) w.push({ code: 'descShort', detail: String(desc.length) });
  if (!f.canonical.trim()) w.push({ code: 'noCanonical' }); else if (!/^https?:\/\//i.test(f.canonical.trim())) w.push({ code: 'urlRelative', detail: 'canonical' });
  if (!f.ogImage.trim()) w.push({ code: 'noImage' }); else if (!/^https?:\/\//i.test(f.ogImage.trim())) w.push({ code: 'imageRelative' });
  if (!f.index) w.push({ code: 'noindex' });
  for (const h of [f.twitterSite, f.twitterCreator]) if (h.trim() && !/^@\w{1,15}$/.test(h.trim())) { w.push({ code: 'twitterHandle', detail: h.trim() }); break; }
  return w;
}
export const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
export function hostOf(url: string): string { try { return new URL(url).host; } catch { return url.replace(/^https?:\/\//, '').split('/')[0]; } }
export function crumbOf(url: string): string { try { const u = new URL(url); return [u.host, ...u.pathname.split('/').filter(Boolean)].join(' › '); } catch { return url; } }

// ---------- robots.txt ----------
export interface RobotsRule { agent: string; allow: string[]; disallow: string[]; crawlDelay?: number }
export interface RobotsForm { rules: RobotsRule[]; sitemaps: string[]; host?: string }
export const AI_BOTS = ['GPTBot', 'ChatGPT-User', 'CCBot', 'Google-Extended', 'anthropic-ai', 'ClaudeBot', 'PerplexityBot', 'Bytespider', 'Applebot-Extended'];
export type RobotsPreset = 'allow' | 'block' | 'standard' | 'noai';
export function robotsPreset(p: RobotsPreset, sitemap: string): RobotsForm {
  const sm = sitemap.trim() ? [sitemap.trim()] : [];
  if (p === 'block') return { rules: [{ agent: '*', allow: [], disallow: ['/'] }], sitemaps: [] };
  if (p === 'standard') return { rules: [{ agent: '*', allow: ['/'], disallow: ['/admin/', '/api/', '/tmp/', '/*?*sort='] }], sitemaps: sm };
  if (p === 'noai') return { rules: [{ agent: '*', allow: ['/'], disallow: [] }, ...AI_BOTS.map((a) => ({ agent: a, allow: [], disallow: ['/'] }))], sitemaps: sm };
  return { rules: [{ agent: '*', allow: ['/'], disallow: [] }], sitemaps: sm };
}
export function buildRobots(f: RobotsForm): string {
  const blocks = f.rules.filter((r) => r.agent.trim()).map((r) => {
    const l = [`User-agent: ${r.agent.trim()}`];
    for (const a of r.allow.map((x) => x.trim()).filter(Boolean)) l.push(`Allow: ${a}`);
    if (!r.disallow.some((x) => x.trim()) && !r.allow.some((x) => x.trim())) l.push('Disallow:');
    for (const d of r.disallow.map((x) => x.trim()).filter(Boolean)) l.push(`Disallow: ${d}`);
    if (r.crawlDelay && r.crawlDelay > 0) l.push(`Crawl-delay: ${r.crawlDelay}`);
    return l.join('\n');
  });
  const tail = [...(f.host?.trim() ? [`Host: ${f.host.trim()}`] : []), ...f.sitemaps.map((s) => s.trim()).filter(Boolean).map((s) => `Sitemap: ${s}`)];
  return [...blocks, ...(tail.length ? [tail.join('\n')] : [])].join('\n\n') + '\n';
}
export const splitLines = (s: string) => s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

// ---------- sitemap.xml ----------
export interface SitemapForm { base: string; lines: string; lastmod: string; changefreq: string; priority: string }
export const CHANGEFREQ = ['', 'always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'] as const;
export function buildSitemap(f: SitemapForm): { xml: string; count: number; skipped: string[]; duplicates: number } {
  const base = f.base.trim().replace(/\/+$/, '');
  const seen = new Set<string>(), urls: string[] = [], skipped: string[] = [];
  let duplicates = 0;
  for (const raw of splitLines(f.lines)) {
    let u: string;
    if (/^https?:\/\//i.test(raw)) u = raw;
    else if (base) u = base + (raw.startsWith('/') ? raw : '/' + raw);
    else { skipped.push(raw); continue; }
    try { new URL(u); } catch { skipped.push(raw); continue; }
    if (seen.has(u)) { duplicates++; continue; }
    seen.add(u); urls.push(u);
  }
  if (f.lastmod && !/^\d{4}-\d{2}-\d{2}(T[\d:.+Zz-]+)?$/.test(f.lastmod)) throw new Error('Format lastmod harus YYYY-MM-DD.');
  const pr = f.priority.trim() ? Number(f.priority) : null;
  if (pr !== null && (!(pr >= 0 && pr <= 1))) throw new Error('Priority harus 0.0–1.0.');
  if (urls.length > 50000) throw new Error('Sitemap maksimal 50.000 URL per berkas (pecah dan pakai sitemap index).');
  const body = urls.map((u) => `  <url>\n    <loc>${xml(u)}</loc>${f.lastmod ? `\n    <lastmod>${f.lastmod}</lastmod>` : ''}${f.changefreq ? `\n    <changefreq>${f.changefreq}</changefreq>` : ''}${pr !== null ? `\n    <priority>${pr.toFixed(1)}</priority>` : ''}\n  </url>`).join('\n');
  return { xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}${body ? '\n' : ''}</urlset>\n`, count: urls.length, skipped, duplicates };
}
