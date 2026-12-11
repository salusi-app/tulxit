'use client';
import { useCallback, useEffect, useState } from 'react';
import { Check, Download, Trash2, Upload } from 'lucide-react';
import { useApp, type Theme } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { StatusLine, useStatus } from '@/tools/formatter/ui';
import { MAX_FILE_BYTES, applyBackup, backupFileName, collect, countOf, idbRows, localKV, summarize, validateBackup, wipeAll, type Backup, type Mode } from '@/lib/backup';
import { downloadText } from '@/lib/imgexport';
import { assertRoom, formatBytes, getQuota, isPersisted, requestPersist, type QuotaInfo } from '@/lib/quota';
import { FlagID, FlagEN } from './SettingsDrawer';

type Sum = Awaited<ReturnType<typeof summarize>>;
type Pending = { backup: Backup; warnings: string[]; name: string; size: number };
const kb = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

export default function SettingsView() {
  const { theme, setTheme, lang, setLang } = useApp();
  const hydrated = useHydrated();
  const l = hydrated ? lang : 'en';
  const isEn = l === 'en';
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

  const themes: [Theme, string][] = [
    ['system', isEn ? 'System' : 'Ikuti sistem'],
    ['light', isEn ? 'Light' : 'Terang'],
    ['dark', isEn ? 'Dark' : 'Gelap'],
  ];

  const refresh = useCallback(async () => {
    setIdbErr('');
    try { setSum(await summarize(localKV, idbRows)); }
    catch (e) { setIdbErr(e instanceof Error ? e.message : String(e)); setSum({ local: localKV.keys().sort().map((key) => ({ key, chars: (localKV.get(key) ?? '').length })), counts: { history: 0, documents: 0, projects: 0, holidays: 0 } }); }
    setQ(await getQuota()); setPersisted(await isPersisted());
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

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
    }
    catch (e) { fail(e); } finally { setBusy(false); }
  }

  async function pickFile(f: File | undefined) {
    setPending(null); st.clear(); if (!f) return;
    if (f.size > MAX_FILE_BYTES) return st.err(isEn ? `File is too large (${kb(f.size)}; max ${kb(MAX_FILE_BYTES)}).` : `Berkas terlalu besar (${kb(f.size)}; maksimal ${kb(MAX_FILE_BYTES)}).`);
    let json: unknown;
    try { json = JSON.parse(await f.text()); } catch { return st.err(isEn ? 'File is not valid JSON.' : 'Berkas bukan JSON yang valid.'); }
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
    }
    catch (e) { fail(e); void refresh(); } finally { setBusy(false); }
  }

  async function doWipe() {
    setBusy(true);
    try {
      const r = await wipeAll(localKV, idbRows);
      setConfirming(false);
      setPhrase('');
      st.ok(isEn ? `All data deleted (${r.keys} keys, ${r.rows} rows). Reloading…` : `Semua data dihapus (${r.keys} kunci, ${r.rows} baris). Memuat ulang…`);
      reloadSoon();
    }
    catch (e) { fail(e); void refresh(); } finally { setBusy(false); }
  }

  const expectedPhrase = isEn ? 'DELETE' : 'HAPUS';
  const phraseValid = phrase === 'HAPUS' || phrase === 'DELETE';
  const pc = pending ? countOf(pending.backup) : null;

  return (
    <div className="st">
      <h1>{isEn ? 'Settings' : 'Pengaturan'}</h1>

      <section className="st-sec" aria-labelledby="st-look">
        <h2 id="st-look">{isEn ? 'Appearance' : 'Tampilan'}</h2>
        <fieldset className="st-fs"><legend>{isEn ? 'Theme' : 'Tema'}</legend>
          {themes.map(([v, l]) => <label key={v} className="chk"><input type="radio" name="tema" value={v} checked={(hydrated ? theme : 'system') === v} onChange={() => setTheme(v)} /> {l}</label>)}
        </fieldset>
        <div style={{ margin: '14px 0 6px' }}>
          <span style={{ fontSize: 13, color: 'var(--mut)', marginBottom: 8, display: 'block' }}>{isEn ? 'Interface language' : 'Bahasa antarmuka'}</span>
          <div className="flag-toggle-wrap" style={{ maxWidth: 380 }}>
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
        </div>
      </section>

      <section className="st-sec" aria-labelledby="st-data">
        <h2 id="st-data">{isEn ? 'Data in this browser' : 'Data di browser ini'}</h2>
        <p className="text-mut">{isEn ? 'All data is stored locally (localStorage and IndexedDB) and never sent to any server. Crypto keys, passwords, and plaintext are never stored.' : 'Semua data disimpan lokal (localStorage dan IndexedDB) dan tidak pernah dikirim ke server. Kunci, password, dan plaintext Crypto tidak pernah disimpan.'}</p>
        {idbErr && <p className="status err" role="alert">{idbErr}</p>}
        {sum && (
          <table className="st-table" aria-label={isEn ? 'Data summary' : 'Ringkasan data'}>
            <tbody>
              {sum.local.map((r) => <tr key={r.key}><td className="mono">{r.key}</td><td>{kb(r.chars)}</td></tr>)}
              {(['documents', 'projects', 'holidays', 'history'] as const).map((s) => <tr key={s}><td className="mono">IndexedDB · {s}</td><td>{sum.counts[s]} {isEn ? 'rows' : 'baris'}</td></tr>)}
            </tbody>
          </table>
        )}
        {q && q.level !== 'ok' && (
          <p className={q.level === 'full' ? 'status err' : 'status'} style={q.level === 'warn' ? { background: 'var(--warnbg)' } : undefined} role={q.level === 'full' ? 'alert' : 'status'} data-testid="quota-banner">
            {isEn
              ? `Browser storage is ${q.level === 'full' ? 'almost full' : 'running low'} (${Math.round(q.ratio * 100)}% used). Export your data below, then delete unnecessary projects, notes, or history.`
              : `Penyimpanan browser ${q.level === 'full' ? 'hampir penuh' : 'mulai menipis'} (${Math.round(q.ratio * 100)}% terpakai). Ekspor data di bawah, lalu hapus proyek, catatan, atau riwayat yang tidak diperlukan.`}
          </p>
        )}
        {q && (
          <p className="text-mut" style={{ fontSize: 13 }}>
            {isEn
              ? `Browser storage usage (all data for this site): ${formatBytes(q.usage)} of ± ${formatBytes(q.quota)} quota (${(q.ratio * 100).toFixed(q.ratio < 0.01 ? 2 : 0)}%).`
              : `Pemakaian penyimpanan browser (semua data situs ini): ${formatBytes(q.usage)} dari kuota ± ${formatBytes(q.quota)} (${(q.ratio * 100).toFixed(q.ratio < 0.01 ? 2 : 0)}%).`}
          </p>
        )}
        {persisted !== null && (
          <p className="text-mut" style={{ fontSize: 13 }} data-testid="persist-state">
            {isEn ? 'Persistent storage: ' : 'Penyimpanan permanen: '}
            {persisted
              ? isEn ? 'active (browser will not delete data automatically).' : 'aktif (browser tidak menghapus data otomatis).'
              : isEn ? 'not active (browser may evict data if space runs low).' : 'belum aktif (browser boleh menghapus data bila ruang menipis).'}{' '}
            {!persisted && (
              <button
                type="button"
                className="link-btn"
                onClick={async () => {
                  const r = await requestPersist();
                  setPersisted(await isPersisted());
                  if (r) st.ok(isEn ? 'Persistent storage active.' : 'Penyimpanan permanen aktif.');
                  else st.err(isEn ? 'Browser denied persistent storage permission (usually because site is rarely used or not installed as PWA).' : 'Browser tidak memberi izin penyimpanan permanen (biasanya karena situs jarang dipakai atau belum dipasang sebagai aplikasi).');
                }}
              >
                {isEn ? 'Request persistent storage' : 'Minta penyimpanan permanen'}
              </button>
            )}
          </p>
        )}
      </section>

      <section className="st-sec" aria-labelledby="st-exp">
        <h2 id="st-exp">{isEn ? 'Export and import' : 'Ekspor dan impor'}</h2>
        <div className="toolbar">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={doExport}>
            <Download size={15} /> {isEn ? 'Export all data (JSON)' : 'Ekspor semua data (JSON)'}
          </button>
          <label className="btn" style={{ cursor: 'pointer' }}>
            <Upload size={15} /> {isEn ? 'Select backup file…' : 'Pilih berkas cadangan…'}
            <input type="file" accept=".json,application/json" aria-label={isEn ? 'Backup file' : 'Berkas cadangan'} style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void pickFile(f); }} />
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
              <ul className="text-mut" style={{ fontSize: 13 }}>
                {pending.warnings.slice(0, 5).map((w) => <li key={w}>{w}</li>)}
                {pending.warnings.length > 5 && <li>{isEn ? `…and ${pending.warnings.length - 5} more warnings.` : `…dan ${pending.warnings.length - 5} peringatan lain.`}</li>}
              </ul>
            )}
            <fieldset className="st-fs"><legend>{isEn ? 'Import mode' : 'Cara impor'}</legend>
              <label className="chk"><input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} /> {isEn ? 'Merge (overwrite matching keys, keep the rest)' : 'Gabungkan (kunci/item yang sama ditimpa, sisanya dipertahankan)'}</label>
              <label className="chk"><input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> {isEn ? 'Replace all (existing Tulxit data will be cleared first)' : 'Ganti semua (data Tulxit saat ini dihapus dulu)'}</label>
            </fieldset>
            {mode === 'replace' && (
              <p className="status err" style={{ marginTop: 0 }}>
                {isEn ? 'This mode removes existing data. Export first if needed.' : 'Mode ini menghapus data yang ada sekarang. Ekspor dulu bila perlu.'}
              </p>
            )}
            <div className="toolbar">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={doImport}>{isEn ? 'Import now' : 'Impor sekarang'}</button>
              <button type="button" className="btn" onClick={() => setPending(null)}>{isEn ? 'Cancel' : 'Batal'}</button>
            </div>
          </div>
        )}
        <p className="text-mut" style={{ fontSize: 13 }}>
          {isEn
            ? 'Close other Tulxit tabs before importing or wiping data to prevent overwriting results. If an import fails midway, previous data is restored.'
            : 'Tutup tab Tulxit lain sebelum impor atau hapus, supaya tidak menimpa hasilnya. Bila impor gagal di tengah jalan, data sebelumnya dipulihkan.'}
        </p>
      </section>

      <section className="st-sec st-danger" aria-labelledby="st-del">
        <h2 id="st-del">{isEn ? 'Delete all data' : 'Hapus semua data'}</h2>
        <p className="text-mut">
          {isEn
            ? `Deletes ${sum ? sum.local.length : '…'} keys and ${sum ? totalRows : '…'} rows of Tulxit data (notes, Livecode projects, holidays, drafts, presets). This cannot be undone.`
            : `Menghapus ${sum ? sum.local.length : '…'} kunci dan ${sum ? totalRows : '…'} baris data Tulxit (catatan, proyek Livecode, hari libur, draf, preset). Tidak bisa dibatalkan.`}
        </p>
        {!confirming ? (
          <button type="button" className="btn" onClick={() => setConfirming(true)}>
            <Trash2 size={15} /> {isEn ? 'Delete all data…' : 'Hapus semua data…'}
          </button>
        ) : (
          <div className="toolbar">
            <input
              className="input"
              aria-label={isEn ? 'Type DELETE to confirm' : 'Ketik HAPUS untuk konfirmasi'}
              placeholder={isEn ? 'Type DELETE' : 'Ketik HAPUS'}
              value={phrase}
              onChange={(e) => setPhrase(e.target.value)}
            />
            <button type="button" className="btn" disabled={busy || !phraseValid} onClick={doWipe}>
              {isEn ? 'Delete permanently' : 'Hapus permanen'}
            </button>
            <button type="button" className="btn" onClick={() => { setConfirming(false); setPhrase(''); }}>
              {isEn ? 'Cancel' : 'Batal'}
            </button>
          </div>
        )}
      </section>
      <StatusLine s={st.s} />
    </div>
  );
}
