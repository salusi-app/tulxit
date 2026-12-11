'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Coffee, ExternalLink, Heart, PanelRight, Search, Settings, X } from 'lucide-react';
import CommandPalette from './CommandPalette';
import SettingsDrawer from './SettingsDrawer';
import Explorer from './Explorer';
import DetailPanel from './DetailPanel';
import { getLocalizedTool, t } from '@/lib/i18n';
import { useApp } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { NUDGE_AFTER_MS, NUDGE_TICK_MS, advance, isDue, loadNudge, saveNudge } from '@/lib/nudge';

const DONATE_URL = 'https://sociabuzz.com/salusi/tribe';

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { theme, lang, rightOpen: rightStored, setRightOpen } = useApp();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightMobile, setRightMobile] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [coffeeDue, setCoffeeDue] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Layar sempit: kedua sidebar menjadi panel melayang dan tertutup secara bawaan.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)');
    const apply = () => { setNarrow(mq.matches); if (mq.matches) { setLeftOpen(false); setRightMobile(false); } else setLeftOpen(true); };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);
  useEffect(() => { if (narrow) { setLeftOpen(false); setRightMobile(false); } }, [pathname, narrow]);

  // Sebelum hidrasi pakai nilai bawaan agar HTML server dan klien sama.
  const rightOpen = narrow ? rightMobile : (hydrated ? rightStored : true);
  const toggleRight = () => (narrow ? setRightMobile((v) => !v) : setRightOpen(!rightStored));

  const currentLang = hydrated ? lang : 'en';
  const strings = t[currentLang];

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.lang = currentLang;
    const seg = (pathname || '/').replace(/^\/+|\/+$/g, '');
    if (!seg) {
      document.title = 'Tulxit';
    } else {
      const tool = getLocalizedTool(seg, currentLang);
      document.title = tool
        ? `${tool.name} · Tulxit`
        : `${currentLang === 'en' ? 'Page not found' : 'Halaman tidak ditemukan'} · Tulxit`;
    }
  }, [pathname, currentLang, hydrated]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setDonateOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Setelah 15 menit pemakaian aktif (tab terlihat), tandai modal "Traktir Kopi" siap tampil. Waktu tersimpan lintas muat ulang.
  useEffect(() => {
    let cur = loadNudge();
    if (cur.shown) return;
    if (isDue(cur)) { setCoffeeDue(true); return; }
    let last = Date.now(), lastSave = last, done = false;
    const tick = () => {
      const now = Date.now(), dt = now - last; last = now;
      if (document.visibilityState === 'visible') cur = advance(cur, dt);
      if (isDue(cur)) { done = true; clearInterval(id); saveNudge(cur); setCoffeeDue(true); return; }
      if (now - lastSave >= 30_000) { saveNudge(cur); lastSave = now; }
    };
    const flush = () => { if (!done) { tick(); if (!done) saveNudge(cur); } };
    const id = setInterval(tick, NUDGE_TICK_MS);
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', flush); window.removeEventListener('pagehide', flush); };
  }, []);
  // Tampilkan sekali; tunggu dulu bila palet perintah atau pengaturan sedang terbuka.
  useEffect(() => {
    if (!coffeeDue || donateOpen || paletteOpen || settingsOpen) return;
    setCoffeeDue(false); setDonateOpen(true); saveNudge({ ms: NUDGE_AFTER_MS, shown: true });
  }, [coffeeDue, donateOpen, paletteOpen, settingsOpen]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [pathname]);

  return (
    <div className="app-shell">
      {/* Title bar */}
      <header className="titlebar">
        <div className="titlebar-left">
          {/* Logo = tombol buka/tutup sidebar kiri */}
          <button
            type="button"
            className="brand-toggle"
            onClick={() => setLeftOpen((v) => !v)}
            aria-label={leftOpen ? strings.dockHide : strings.dockShow}
            aria-pressed={leftOpen}
            title={leftOpen ? strings.dockHide : strings.dockShow}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo_dark.png" alt="" className="sidebar-logo logo-light-mode" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo_light.png" alt="" className="sidebar-logo logo-dark-mode" />
            <span className="sidebar-title">TULXIT</span>
          </button>
        </div>

        <button type="button" className="search-pill" onClick={() => setPaletteOpen(true)}>
          <Search size={15} aria-hidden />
          <span>{strings.search}</span>
          <kbd>Ctrl K</kbd>
        </button>

        <div className="titlebar-right">
          <button type="button" className="dock-toggle-btn donate-btn" onClick={() => setDonateOpen(true)} title={strings.donate} aria-label={strings.donate}>
            <Heart size={18} />
          </button>
          <button type="button" className="dock-toggle-btn" onClick={() => setSettingsOpen(true)} title={strings.settings} aria-label={strings.settings}>
            <Settings size={18} />
          </button>
          <button
            type="button"
            className="dock-toggle-btn"
            onClick={toggleRight}
            aria-label={rightOpen ? strings.dockRightHide : strings.dockRightShow}
            aria-pressed={rightOpen}
            title={rightOpen ? strings.dockRightHide : strings.dockRightShow}
          >
            <PanelRight size={18} />
          </button>
        </div>
      </header>

      <div className="workbench">
        {/* Backdrop untuk panel melayang di layar sempit */}
        {narrow && (leftOpen || rightOpen) && (
          <div className="sidebar-backdrop" onClick={() => { setLeftOpen(false); setRightMobile(false); }} aria-hidden="true" />
        )}

        {/* Sidebar kiri: penjelajah file */}
        <aside className={`app-sidebar ${leftOpen ? 'open' : 'collapsed'}`} aria-label={strings.sidebarNav}>
          <Link href="/" className="pane-title" title={strings.home}>{strings.explorer}</Link>
          <Explorer />
        </aside>

        {/* Konten penuh */}
        <div className="app-main">
          <main ref={scrollRef} className="content-scroll">
            {children}
          </main>
        </div>

        {/* Sidebar kanan: judul dan penjelasan */}
        <aside className={`app-detail ${rightOpen ? 'open' : 'collapsed'}`} aria-label={strings.detailNav}>
          <DetailPanel />
        </aside>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {donateOpen && (
        <div
          className="donate-backdrop"
          onClick={() => setDonateOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="donate-modal-title"
        >
          <div className="donate-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="settings-drawer-close donate-modal-close"
              onClick={() => setDonateOpen(false)}
              aria-label={strings.close}
            >
              <X size={18} />
            </button>
            <div className="donate-modal-icon" aria-hidden="true">
              <Coffee size={28} />
            </div>
            <h2 id="donate-modal-title" className="donate-modal-title">{strings.donateTitle}</h2>
            <p className="donate-modal-msg">{strings.donateMessage}</p>
            <div className="donate-modal-actions">
              <a
                href={DONATE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary donate-cta"
                onClick={() => setDonateOpen(false)}
              >
                <Coffee size={16} />
                <span>{strings.donateCta}</span>
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
