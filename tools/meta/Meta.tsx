'use client';
import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Tabs from '@/components/Tabs';
import Sel from '@/components/Sel';
import DetailNote from '@/components/DetailNote';
import { CodeOut, ColorInput } from '@/components/Field';
import { useApp } from '@/lib/context';
import { CHANGEFREQ, DEFAULT_META, buildMeta, buildRobots, buildSitemap, checkMeta, clip, crumbOf, hostOf, robotsPreset, splitLines, type MetaForm, type RobotsPreset, type RobotsRule } from './lib/meta';
import { metaDict } from './i18n';

type Tab = 'meta' | 'robots' | 'sitemap';
const isHttp = (u: string) => /^https?:\/\//i.test(u.trim());

function Txt({ label, value, onChange, ph, mono }: { label: string; value: string; onChange: (v: string) => void; ph?: string; mono?: boolean }) {
  return <label className="fld"><span>{label}</span><input className={`input${mono ? ' mono' : ''}`} value={value} placeholder={ph} spellCheck={false} onChange={(e) => onChange(e.target.value)} /></label>;
}

function MetaPanel() {
  const d = metaDict[useApp().lang].meta;
  const [f, setF] = useState<MetaForm>({ ...DEFAULT_META, title: 'Tulxit — Kumpulan Tool Developer', description: 'Hash, JSON, regex, CSS generator, dan puluhan tool lain yang jalan penuh di browser Anda, tanpa server.', canonical: 'https://tulxit.example/', siteName: 'Tulxit', ogImage: '', twitterSite: '' });
  const set = <K extends keyof MetaForm>(k: K, v: MetaForm[K]) => setF((p) => ({ ...p, [k]: v }));
  const code = useMemo(() => buildMeta(f), [f]);
  const warns = useMemo(() => checkMeta(f), [f]);
  const title = f.ogTitle.trim() || f.title.trim(), desc = f.ogDescription.trim() || f.description.trim(), url = f.ogUrl.trim() || f.canonical.trim();
  const img = f.ogImage.trim();
  const [imgBad, setImgBad] = useState('');
  const showImg = isHttp(img) && imgBad !== img;
  return (
    <div className="tool-split split-meta">
      <div className="tool-col">
        <div className="tool-box">
          <h3>{d.basic}</h3>
          <Txt label={d.title} value={f.title} onChange={(v) => set('title', v)} />
          <label className="fld"><span>{d.description}</span><textarea className="input" rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
          <Txt label={d.canonical} value={f.canonical} onChange={(v) => set('canonical', v)} ph="https://contoh.id/halaman" mono />
          <div className="row2"><Txt label={d.author} value={f.author} onChange={(v) => set('author', v)} /><Txt label={d.lang} value={f.lang} onChange={(v) => set('lang', v)} mono /></div>
          <Txt label={d.keywords} value={f.keywords} onChange={(v) => set('keywords', v)} />
          <ColorInput label={d.themeColor} value={f.themeColor || '#ffffff'} onChange={(v) => set('themeColor', v)} />
          <div className="form-row" style={{ gap: 12 }}>
            <label className="chk"><input type="checkbox" checked={f.index} onChange={(e) => set('index', e.target.checked)} /> {d.index}</label>
            <label className="chk"><input type="checkbox" checked={f.follow} onChange={(e) => set('follow', e.target.checked)} /> {d.follow}</label>
            <label className="chk"><input type="checkbox" checked={f.viewport} onChange={(e) => set('viewport', e.target.checked)} /> {d.viewport}</label>
            <label className="chk"><input type="checkbox" checked={f.favicons} onChange={(e) => set('favicons', e.target.checked)} /> {d.favicons}</label>
          </div>
        </div>
        <div className="tool-box">
          <h3>{d.social}</h3>
          <div className="row2">
            <label className="fld"><span>{d.ogType}</span><Sel value={f.ogType} onChange={(e) => set('ogType', e.target.value as MetaForm['ogType'])}>{['website', 'article', 'product', 'profile'].map((x) => <option key={x}>{x}</option>)}</Sel></label>
            <Txt label={d.siteName} value={f.siteName} onChange={(v) => set('siteName', v)} />
          </div>
          <Txt label={d.ogTitle} value={f.ogTitle} onChange={(v) => set('ogTitle', v)} />
          <Txt label={d.ogDescription} value={f.ogDescription} onChange={(v) => set('ogDescription', v)} />
          <Txt label={d.ogUrl} value={f.ogUrl} onChange={(v) => set('ogUrl', v)} mono />
          <Txt label={d.ogImage} value={f.ogImage} onChange={(v) => set('ogImage', v)} ph="https://contoh.id/og.png" mono />
          <Txt label={d.ogImageAlt} value={f.ogImageAlt} onChange={(v) => set('ogImageAlt', v)} />
          <div className="row2">
            <Txt label={d.ogLocale} value={f.ogLocale} onChange={(v) => set('ogLocale', v)} mono />
            <label className="fld"><span>{d.twitterCard}</span><Sel value={f.twitterCard} onChange={(e) => set('twitterCard', e.target.value as MetaForm['twitterCard'])}><option value="summary_large_image">{d.cardLarge}</option><option value="summary">{d.cardSummary}</option><option value="none">{d.cardNone}</option></Sel></label>
          </div>
          <div className="row2"><Txt label={d.twitterSite} value={f.twitterSite} onChange={(v) => set('twitterSite', v)} ph="@tulxit" mono /><Txt label={d.twitterCreator} value={f.twitterCreator} onChange={(v) => set('twitterCreator', v)} ph="@nama" mono /></div>
        </div>
      </div>
      <div className="tool-col">
        <CodeOut label={d.code} code={code} filename="head.html" mime="text/html" />
        <div className="tool-box">
          <h3>{d.checks}</h3>
          {warns.length ? <ul style={{ margin: 0, paddingLeft: 18, lineHeight: 1.6, fontSize: 13.5 }}>{warns.map((w, i) => <li key={i}>{d.warn(w)}</li>)}</ul> : <p className="text-mut small" style={{ margin: 0 }}>{d.allGood}</p>}
          <small className="text-mut">{d.chars(f.title.trim().length, 60)} · {d.chars(f.description.trim().length, 160)}</small>
        </div>
        <div className="tool-box">
          <h3>{d.google}</h3>
          <div className="mp-serp">
            <div className="mp-crumb">{url ? crumbOf(url) : 'contoh.id'}</div>
            <div className="mp-title">{clip(f.title.trim() || d.titlePlaceholder, 60)}</div>
            <div className="mp-desc">{clip(f.description.trim() || d.descPlaceholder, 160)}</div>
          </div>
        </div>
        <div className="tool-box">
          <h3>{d.share}</h3>
          <div className="mp-card">
            <div className="mp-img">{showImg ? <img src={img} alt="" onError={() => setImgBad(img)} /> : <span>{d.noImagePrev}</span>}</div>
            <div className="mp-body"><div className="mp-host">{hostOf(url || 'contoh.id').toUpperCase()}</div><div className="mp-ct">{clip(title || d.titlePlaceholder, 70)}</div><div className="mp-cd">{clip(desc || d.descPlaceholder, 120)}</div></div>
          </div>
        </div>
        {f.twitterCard !== 'none' && (
          <div className="tool-box">
            <h3>{d.twitter}</h3>
            <div className={`mp-card mp-x ${f.twitterCard === 'summary' ? 'small' : ''}`}>
              <div className="mp-img">{showImg ? <img src={img} alt="" onError={() => setImgBad(img)} /> : <span>{d.noImagePrev}</span>}</div>
              <div className="mp-body"><div className="mp-ct">{clip(title || d.titlePlaceholder, 70)}</div><div className="mp-cd">{clip(desc || d.descPlaceholder, 120)}</div><div className="mp-host">{hostOf(url || 'contoh.id')}</div></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function RobotsPanel() {
  const d = metaDict[useApp().lang].robots;
  const [sm, setSm] = useState('https://contoh.id/sitemap.xml');
  const [rules, setRules] = useState<RobotsRule[]>(robotsPreset('standard', sm).rules);
  const [host, setHost] = useState('');
  const setRule = (i: number, p: Partial<RobotsRule>) => setRules(rules.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const code = buildRobots({ rules, sitemaps: splitLines(sm), host });
  return (
    <div className="tool-split">
      <div className="tool-col">
        <div className="tool-box">
          <div className="text-mut small">{d.presets}</div>
          <div className="chips">{(Object.keys(d.preset) as RobotsPreset[]).map((k) => <button key={k} type="button" className="chip" onClick={() => setRules(robotsPreset(k, '').rules)}>{d.preset[k]}</button>)}</div>
        </div>
        {rules.map((r, i) => (
          <div key={i} className="tool-box">
            <div className="row2">
              <Txt label={d.agent} value={r.agent} onChange={(v) => setRule(i, { agent: v })} mono />
              <label className="fld"><span>{d.crawlDelay}</span><input className="input" type="number" min={0} value={r.crawlDelay ?? 0} onChange={(e) => setRule(i, { crawlDelay: Number(e.target.value) })} /></label>
            </div>
            <label className="fld"><span>{d.allow}</span><textarea className="input mono" rows={2} value={r.allow.join('\n')} onChange={(e) => setRule(i, { allow: e.target.value.split('\n') })} /></label>
            <label className="fld"><span>{d.disallow}</span><textarea className="input mono" rows={2} value={r.disallow.join('\n')} onChange={(e) => setRule(i, { disallow: e.target.value.split('\n') })} /></label>
            {rules.length > 1 && <button type="button" className="link-btn" onClick={() => setRules(rules.filter((_, j) => j !== i))}><Trash2 size={14} /> {d.removeRule}</button>}
          </div>
        ))}
        {rules.length < 20 && <button type="button" className="link-btn" onClick={() => setRules([...rules, { agent: '', allow: [], disallow: [] }])}><Plus size={14} /> {d.addRule}</button>}
        <label className="fld"><span>{d.sitemaps}</span><textarea className="input mono" rows={2} value={sm} onChange={(e) => setSm(e.target.value)} /></label>
        <Txt label={d.host} value={host} onChange={setHost} mono />
      </div>
      <div className="tool-col">
        <CodeOut label={d.output} code={code} filename="robots.txt" />
        <p className="warn" style={{ margin: 0 }}>{d.note}</p>
      </div>
    </div>
  );
}

function SitemapPanel() {
  const d = metaDict[useApp().lang].sitemap;
  const [base, setBase] = useState('https://contoh.id');
  const [lines, setLines] = useState('/\n/blog\n/blog/artikel-pertama\n/kontak');
  const [lastmod, setLastmod] = useState(new Date().toISOString().slice(0, 10));
  const [changefreq, setChangefreq] = useState('weekly');
  const [priority, setPriority] = useState('');
  const r = useMemo(() => { try { return buildSitemap({ base, lines, lastmod, changefreq, priority }); } catch (e) { return e instanceof Error ? e.message : String(e); } }, [base, lines, lastmod, changefreq, priority]);
  return (
    <div className="tool-split">
      <div className="tool-box">
        <Txt label={d.base} value={base} onChange={setBase} mono />
        <label className="fld"><span>{d.urls}</span><textarea className="input mono" rows={10} value={lines} placeholder={d.urlsPlaceholder} onChange={(e) => setLines(e.target.value)} /></label>
        <div className="row2">
          <label className="fld"><span>{d.lastmod}</span><input className="input" type="date" value={lastmod} onChange={(e) => setLastmod(e.target.value)} /></label>
          <label className="fld"><span>{d.changefreq}</span><Sel value={changefreq} onChange={(e) => setChangefreq(e.target.value)}>{CHANGEFREQ.map((c) => <option key={c} value={c}>{c || d.none}</option>)}</Sel></label>
        </div>
        <Txt label={d.priority} value={priority} onChange={setPriority} ph="0.8" mono />
      </div>
      <div className="tool-col">
        {typeof r === 'string' ? <p className="status err" role="alert">{r}</p> : (
          <>
            <p className="text-mut small" style={{ margin: 0 }}>{d.summary(r.count, r.duplicates, r.skipped.length)}</p>
            <CodeOut label={d.output} code={r.xml} filename="sitemap.xml" mime="application/xml" />
          </>
        )}
        <p className="text-mut small" style={{ margin: 0 }}>{d.note}</p>
      </div>
    </div>
  );
}

export default function Meta() {
  const { lang } = useApp();
  const d = metaDict[lang];
  const [tab, setTab] = useState<Tab>('meta');
  return (
    <div>
      <Tabs tabs={(Object.keys(d.tabs) as Tab[]).map((id) => ({ id, label: d.tabs[id] }))} value={tab} onChange={setTab} />
      {tab === 'meta' ? <MetaPanel /> : tab === 'robots' ? <RobotsPanel /> : <SitemapPanel />}
      <DetailNote>{d.note}</DetailNote>
    </div>
  );
}
