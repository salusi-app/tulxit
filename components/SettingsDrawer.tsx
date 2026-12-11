'use client';
import { useCallback, useEffect, useState, useRef } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, Database, Download, Moon, Monitor, RefreshCw, ShieldCheck, Sun, Trash2, Upload, X } from 'lucide-react';
import { useApp, type Theme, type Lang } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { StatusLine, useStatus } from '@/tools/formatter/ui';
import { MAX_FILE_BYTES, applyBackup, backupFileName, collect, countOf, idbRows, localKV, summarize, validateBackup, wipeAll, type Backup, type Mode } from '@/lib/backup';
import { downloadText } from '@/lib/imgexport';
import { assertRoom, formatBytes, getQuota, isPersisted, requestPersist, type QuotaInfo } from '@/lib/quota';

type Sum = Awaited<ReturnType<typeof summarize>>;
type Pending = { backup: Backup; warnings: string[]; name: string; size: number };
const kb = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

// Bendera SVG presisi untuk Indonesia (ID) & Inggris (EN)
export function FlagID({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.72)}
      viewBox="0 0 24 17"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flag-icon"
      aria-hidden="true"
    >
      <rect width="24" height="8.5" fill="#E11D48" />
      <rect y="8.5" width="24" height="8.5" fill="#FFFFFF" />
    </svg>
  );
}

export function FlagEN({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.72)}
      viewBox="0 0 60 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="flag-icon"
      aria-hidden="true"
    >
      <clipPath id="uk-flag-clip">
        <rect width="60" height="30" />
      </clipPath>
      <g clipPath="url(#uk-flag-clip)">
        <path d="M0 0v30h60V0z" fill="#012169" />
        <path d="M0 0l60 30m0-30L0 30" stroke="#FFFFFF" strokeWidth="6" />
        <path d="M0 0l60 30m0-30L0 30" stroke="#C8102E" strokeWidth="2" />
        <path d="M30 0v30M0 15h60" stroke="#FFFFFF" strokeWidth="10" />
        <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export default function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  const { theme, setTheme, lang, setLang } = useApp();
  const hydrated = useHydrated();
  const l: Lang = hydrated ? lang : 'en';
  const isEn = l === 'en';
  const currentTheme = hydrated ? theme : 'system';
  const st = useStatus();

  const [sum, setSum] = useState<Sum | null>(null);
  const [idbErr, setIdbErr] = useState('');
  const [q, setQ] = useState<QuotaInfo | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [mode, setMode] = useState<Mode>('merge');
  const [confirming, setConfirming] = useState(false);
  const [phrase, setPhrase] = useState('');
  const [busy, setBusy] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const drawerRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    setIdbErr('');
    try {
      setSum(await summarize(localKV, idbRows));
    } catch (e) {
      setIdbErr(e instanceof Error ? e.message : String(e));
      setSum({
        local: localKV.keys().sort().map((key) => ({ key, chars: (localKV.get(key) ?? '').length })),
        counts: { history: 0, documents: 0, projects: 0, holidays: 0 },
      });
    }
    setQ(await getQuota());
    setPersisted(await isPersisted());
  }, []);

  useEffect(() => {
    if (open) {
      void refresh();
    }
  }, [open, refresh]);

  // Tutup dengan Escape
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const reloadSoon = () => setTimeout(() => location.reload(), 1200);
  const fail = (e: unknown) => st.err(e instanceof Error ? e.message : String(e));
  const totalRows = sum ? Object.values(sum.counts).reduce((a, b) => a + b, 0) : 0;

  async function doExport() {
    setBusy(true);
    try {
      const b = await collect(localKV, idbRows);
      const c = countOf(b);
      downloadText(backupFileName(), JSON.stringify(b, null, 1) + '\n', 'application/json');
      st.ok(isEn ? `Backup downloaded: ${c.keys} keys and ${c.rows} data rows.` : `Cadangan diunduh: ${c.keys} kunci dan ${c.rows} baris data.`);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  }

  async function pickFile(f: File | undefined) {
    setPending(null);
    st.clear();
    if (!f) return;
    if (f.size > MAX_FILE_BYTES) {
      return st.err(isEn ? `File is too large (${kb(f.size)}; max ${kb(MAX_FILE_BYTES)}).` : `Berkas terlalu besar (${kb(f.size)}; maksimal ${kb(MAX_FILE_BYTES)}).`);
    }
    let json: unknown;
    try {
      json = JSON.parse(await f.text());
    } catch {
      return st.err(isEn ? 'File is not valid JSON.' : 'Berkas bukan JSON yang valid.');
    }
    const v = validateBackup(json);
    if (!v.ok) return st.err(v.error);
    setPending({ backup: v.backup, warnings: v.warnings, name: f.name, size: f.size });
  }

  async function doImport() {
    if (!pending) return;
    setBusy(true);
    try {
      await assertRoom(pending.size);
      const r = await applyBackup(pending.backup, mode, localKV, idbRows);
      setPending(null);
      st.ok(isEn ? `Import complete: ${r.keys} keys and ${r.rows} data rows. Reloading…` : `Impor selesai: ${r.keys} kunci dan ${r.rows} baris data. Memuat ulang…`);
      reloadSoon();
    } catch (e) {
      fail(e);
      void refresh();
    } finally {
      setBusy(false);
    }
  }

  async function doWipe() {
    setBusy(true);
    try {
      const r = await wipeAll(localKV, idbRows);
      setConfirming(false);
      setPhrase('');
      st.ok(isEn ? `All data deleted (${r.keys} keys, ${r.rows} rows). Reloading…` : `Semua data dihapus (${r.keys} kunci, ${r.rows} baris). Memuat ulang…`);
      reloadSoon();
    } catch (e) {
      fail(e);
      void refresh();
    } finally {
      setBusy(false);
    }
  }

  const phraseValid = phrase === 'HAPUS' || phrase === 'DELETE';
  const pc = pending ? countOf(pending.backup) : null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`settings-backdrop ${open ? 'visible' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside
        ref={drawerRef}
        className={`settings-drawer ${open ? 'open' : ''}`}
        aria-label={isEn ? 'Settings' : 'Pengaturan'}
        aria-hidden={!open}
      >
        {/* Drawer Header */}
        <div className="settings-drawer-header">
          <div>
            <h2 className="settings-drawer-title">{isEn ? 'Settings' : 'Pengaturan'}</h2>
            <p className="settings-drawer-sub">
              {isEn
                ? 'Adjust appearance, language, and browser storage.'
                : 'Sesuaikan tampilan, bahasa antarmuka, dan data browser.'}
            </p>
          </div>
          <button
            type="button"
            className="settings-drawer-close"
            onClick={onClose}
            aria-label={isEn ? 'Close settings' : 'Tutup pengaturan'}
          >
            <X size={20} />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="settings-drawer-body">
          {/* Section: Appearance (Theme & Dark Mode) */}
          <section className="settings-section">
            <h3 className="settings-section-title">{isEn ? 'Theme' : 'Tema Tampilan'}</h3>
            <div className="theme-options-grid">
              <button
                type="button"
                className={`theme-card ${currentTheme === 'system' ? 'active' : ''}`}
                onClick={() => setTheme('system')}
              >
                <div className="theme-card-icon">
                  <Monitor size={18} />
                </div>
                <div className="theme-card-info">
                  <span className="theme-card-label">{isEn ? 'System' : 'Sistem'}</span>
                  <span className="theme-card-desc">{isEn ? 'Follows OS' : 'Ikuti sistem'}</span>
                </div>
                {currentTheme === 'system' && <Check size={16} className="theme-card-check" />}
              </button>

              <button
                type="button"
                className={`theme-card ${currentTheme === 'light' ? 'active' : ''}`}
                onClick={() => setTheme('light')}
              >
                <div className="theme-card-icon">
                  <Sun size={18} />
                </div>
                <div className="theme-card-info">
                  <span className="theme-card-label">{isEn ? 'Light' : 'Terang'}</span>
                  <span className="theme-card-desc">{isEn ? 'Bright mode' : 'Mode terang'}</span>
                </div>
                {currentTheme === 'light' && <Check size={16} className="theme-card-check" />}
              </button>

              <button
                type="button"
                className={`theme-card ${currentTheme === 'dark' ? 'active' : ''}`}
                onClick={() => setTheme('dark')}
              >
                <div className="theme-card-icon">
                  <Moon size={18} />
                </div>
                <div className="theme-card-info">
                  <span className="theme-card-label">{isEn ? 'Dark' : 'Gelap'}</span>
                  <span className="theme-card-desc">{isEn ? 'Dark mode' : 'Mode gelap'}</span>
                </div>
                {currentTheme === 'dark' && <Check size={16} className="theme-card-check" />}
              </button>
            </div>
          </section>

          {/* Section: Interface Language with Flag Toggle */}
          <section className="settings-section">
            <div className="settings-section-head">
              <h3 className="settings-section-title">{isEn ? 'Interface Language' : 'Bahasa Antarmuka'}</h3>
              <span className="settings-section-badge">{l.toUpperCase()}</span>
            </div>
            <p className="settings-section-desc">
              {isEn ? 'Select your preferred display language:' : 'Pilih bahasa tampilan yang diinginkan:'}
            </p>

            {/* Flag Switcher Button Grid */}
            <div className="flag-toggle-wrap">
              <button
                type="button"
                className={`flag-toggle-btn ${l === 'id' ? 'active' : ''}`}
                onClick={() => setLang('id')}
              >
                <FlagID size={22} />
                <span className="flag-toggle-name">Bahasa Indonesia</span>
                {l === 'id' && <Check size={16} className="flag-toggle-check" />}
              </button>

              <button
                type="button"
                className={`flag-toggle-btn ${l === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
              >
                <FlagEN size={22} />
                <span className="flag-toggle-name">English</span>
                {l === 'en' && <Check size={16} className="flag-toggle-check" />}
              </button>
            </div>
          </section>

          {/* Section: Data in this Browser */}
          <section className="settings-section">
            <div className="settings-section-head">
              <h3 className="settings-section-title">{isEn ? 'Data in this Browser' : 'Data di Browser Ini'}</h3>
              <Database size={16} className="text-mut" />
            </div>
            <p className="settings-section-desc">
              {isEn
                ? 'All data is stored locally (localStorage & IndexedDB). Nothing is sent to any server. Crypto keys, passwords, and plaintexts are never stored.'
                : 'Semua data disimpan lokal (localStorage & IndexedDB) dan tidak dikirim ke server. Kunci, password, dan teks Crypto tidak pernah disimpan.'}
            </p>

            {idbErr && <p className="status err" role="alert">{idbErr}</p>}

            {/* Quota / Storage usage card */}
            {q && (
              <div className="storage-meter-box">
                <div className="storage-meter-header">
                  <span>{isEn ? 'Storage Usage' : 'Pemakaian Penyimpanan'}</span>
                  <b>{formatBytes(q.usage)} / {formatBytes(q.quota)}</b>
                </div>
                <div className="storage-progress-bar">
                  <div
                    className="storage-progress-fill"
                    style={{
                      width: `${Math.min(100, Math.max(1, q.ratio * 100))}%`,
                      background: q.level === 'full' ? 'var(--err)' : q.level === 'warn' ? '#f59e0b' : 'var(--ac)',
                    }}
                  />
                </div>
                <div className="storage-meter-footer">
                  <span>{(q.ratio * 100).toFixed(q.ratio < 0.01 ? 2 : 1)}% {isEn ? 'used' : 'terpakai'}</span>
                  {persisted ? (
                    <span className="persist-pill ok">
                      <ShieldCheck size={13} /> {isEn ? 'Persistent' : 'Permanen'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="link-btn"
                      onClick={async () => {
                        const r = await requestPersist();
                        setPersisted(await isPersisted());
                        if (r) st.ok(isEn ? 'Persistent storage active.' : 'Penyimpanan permanen aktif.');
                        else st.err(isEn ? 'Browser denied persistent storage permission.' : 'Izin penyimpanan permanen ditolak oleh browser.');
                      }}
                    >
                      {isEn ? 'Request persist' : 'Minta permanen'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {q && q.level !== 'ok' && (
              <p
                className={q.level === 'full' ? 'status err' : 'status'}
                style={q.level === 'warn' ? { background: 'var(--warnbg)', color: '#b45309' } : undefined}
                role={q.level === 'full' ? 'alert' : 'status'}
              >
                <AlertTriangle size={15} style={{ display: 'inline', marginRight: 6, verticalAlign: -2 }} />
                {isEn
                  ? `Browser storage is ${q.level === 'full' ? 'almost full' : 'running low'} (${Math.round(q.ratio * 100)}% used).`
                  : `Penyimpanan browser ${q.level === 'full' ? 'hampir penuh' : 'mulai menipis'} (${Math.round(q.ratio * 100)}% terpakai).`}
              </p>
            )}

            {/* Collapsible Details */}
            <div className="storage-details-toggle">
              <button
                type="button"
                className="btn-details"
                onClick={() => setDetailsOpen((v) => !v)}
              >
                {detailsOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                <span>{isEn ? 'Detailed Storage Breakdown' : 'Rincian Penyimpanan'}</span>
              </button>

              {detailsOpen && sum && (
                <table className="st-table" style={{ marginTop: 8 }}>
                  <tbody>
                    {sum.local.map((r) => (
                      <tr key={r.key}>
                        <td className="mono">{r.key}</td>
                        <td>{kb(r.chars)}</td>
                      </tr>
                    ))}
                    {(['documents', 'projects', 'holidays', 'history'] as const).map((s) => (
                      <tr key={s}>
                        <td className="mono">IndexedDB · {s}</td>
                        <td>{sum.counts[s]} {isEn ? 'rows' : 'baris'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {/* Section: Export & Import */}
          <section className="settings-section">
            <h3 className="settings-section-title">{isEn ? 'Export and Import' : 'Ekspor dan Impor'}</h3>
            <p className="settings-section-desc">
              {isEn
                ? 'Backup all notes, projects, and presets to a JSON file or restore from a previous backup.'
                : 'Cadangkan seluruh catatan, proyek, dan preset ke berkas JSON atau pulihkan dari cadangan.'}
            </p>

            <div className="settings-btn-row">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={doExport}>
                <Download size={15} /> {isEn ? 'Export all data (JSON)' : 'Ekspor semua data'}
              </button>
              <label className="btn" style={{ cursor: 'pointer' }}>
                <Upload size={15} /> {isEn ? 'Select backup file…' : 'Pilih berkas…'}
                <input
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    void pickFile(f);
                  }}
                />
              </label>
            </div>

            {pending && pc && (
              <div className="st-pending" role="region" aria-label={isEn ? 'Import preview' : 'Pratinjau impor'}>
                <p>
                  <strong>{pending.name}</strong>
                  {pending.backup.exportedAt ? ` · ${isEn ? 'created' : 'dibuat'} ${new Date(pending.backup.exportedAt).toLocaleString(isEn ? 'en-US' : 'id-ID')}` : ''}
                  <br />
                  {isEn ? `Contains ${pc.keys} keys and ${pc.rows} rows of data.` : `Berisi ${pc.keys} kunci dan ${pc.rows} baris data.`}
                </p>
                {pending.warnings.length > 0 && (
                  <ul className="text-mut" style={{ fontSize: 13, paddingLeft: 18 }}>
                    {pending.warnings.slice(0, 5).map((w) => <li key={w}>{w}</li>)}
                    {pending.warnings.length > 5 && <li>{isEn ? `…and ${pending.warnings.length - 5} more.` : `…dan ${pending.warnings.length - 5} lainnya.`}</li>}
                  </ul>
                )}
                <fieldset className="st-fs">
                  <legend>{isEn ? 'Import mode' : 'Cara impor'}</legend>
                  <label className="chk">
                    <input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
                    {isEn ? 'Merge (overwrite matching, keep rest)' : 'Gabungkan (kunci sama ditimpa, sisanya tetap)'}
                  </label>
                  <label className="chk">
                    <input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
                    {isEn ? 'Replace all (wipe existing data first)' : 'Ganti semua (data lama dihapus dulu)'}
                  </label>
                </fieldset>
                <div className="toolbar" style={{ marginTop: 8 }}>
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={doImport}>
                    {isEn ? 'Import now' : 'Impor sekarang'}
                  </button>
                  <button type="button" className="btn" onClick={() => setPending(null)}>
                    {isEn ? 'Cancel' : 'Batal'}
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Section: Delete all data */}
          <section className="settings-section settings-danger-box">
            <h3 className="settings-section-title text-err">{isEn ? 'Delete All Data' : 'Hapus Semua Data'}</h3>
            <p className="settings-section-desc">
              {isEn
                ? `Deletes ${sum ? sum.local.length : '…'} keys and ${sum ? totalRows : '…'} rows of Tulxit data (notes, Livecode, holidays, history). This action cannot be undone.`
                : `Menghapus ${sum ? sum.local.length : '…'} kunci dan ${sum ? totalRows : '…'} baris data Tulxit (catatan, Livecode, libur, riwayat). Tidak dapat dibatalkan.`}
            </p>

            {!confirming ? (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => setConfirming(true)}
              >
                <Trash2 size={15} /> {isEn ? 'Delete all data…' : 'Hapus semua data…'}
              </button>
            ) : (
              <div className="delete-confirm-box">
                <input
                  className="input"
                  aria-label={isEn ? 'Type DELETE to confirm' : 'Ketik HAPUS untuk konfirmasi'}
                  placeholder={isEn ? 'Type DELETE' : 'Ketik HAPUS'}
                  value={phrase}
                  onChange={(e) => setPhrase(e.target.value)}
                  autoFocus
                />
                <div className="toolbar" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={busy || !phraseValid}
                    onClick={doWipe}
                  >
                    {isEn ? 'Delete permanently' : 'Hapus permanen'}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => { setConfirming(false); setPhrase(''); }}
                  >
                    {isEn ? 'Cancel' : 'Batal'}
                  </button>
                </div>
              </div>
            )}
          </section>

          <StatusLine s={st.s} />
        </div>
      </aside>
    </>
  );
}
