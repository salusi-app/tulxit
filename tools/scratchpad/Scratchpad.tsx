'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Plus, Upload } from 'lucide-react';
import { MAX_NOTES, exportNotes, listNotes, makeNote, mergeImport, newId, parseImport, removeNote, saveNote, stats, uniqueTitle, type Note } from './lib/notes';
import { StatusLine, useStatus } from '../formatter/ui';

function save(name: string, text: string, type: string) { const u = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u); }

export default function Scratchpad() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [active, setActive] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const st = useStatus();
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const fileIn = useRef<HTMLInputElement | null>(null);
  const latest = useRef<Note[]>([]); // daftar terbaru; mencegah pembaruan basi menimpa perubahan lain (mis. mengetik tepat setelah menambah catatan)
  const update = (fn: (p: Note[]) => Note[]) => setNotes((prev) => { const next = fn(prev ?? []); latest.current = next; return next; });

  useEffect(() => {
    (async () => {
      try {
        let l = await listNotes();
        if (!l.length) { const n = makeNote(0, 'Catatan 1'); await saveNote(n); l = [n]; }
        update(() => l); setActive(l[0].id);
      } catch (e) { st.err(e instanceof Error ? e.message : String(e)); update(() => []); }
    })();
    return () => Object.values(timers.current).forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = useCallback((n: Note) => {
    clearTimeout(timers.current[n.id]);
    timers.current[n.id] = setTimeout(async () => { try { await saveNote(n); setSavedAt(Date.now()); } catch (e) { st.err(e instanceof Error ? e.message : String(e)); } }, 500);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (notes === null) return <p className="text-mut">Memuat catatan…</p>;
  const cur = notes.find((n) => n.id === active);
  const edit = (patch: Partial<Note>) => { const c = latest.current.find((x) => x.id === active); if (!c) return; const n = { ...c, ...patch, updated: Date.now() }; update((p) => p.map((x) => (x.id === n.id ? n : x))); persist(n); };

  async function add() {
    const cur0 = latest.current;
    if (cur0.length >= MAX_NOTES) return st.err(`Maksimal ${MAX_NOTES} catatan.`);
    const n = makeNote(cur0.reduce((m, x) => Math.max(m, x.order), -1) + 1, uniqueTitle(`Catatan ${cur0.length + 1}`, cur0.map((x) => x.title)));
    try { update((p) => [...p, n]); setActive(n.id); st.clear(); await saveNote(n); } catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }
  async function del(id: string) {
    if (confirmDel !== id) { setConfirmDel(id); setTimeout(() => setConfirmDel((c) => (c === id ? null : c)), 3000); return; }
    try {
      clearTimeout(timers.current[id]); await removeNote(id);
      let rest = latest.current.filter((n) => n.id !== id);
      if (!rest.length) { const n = makeNote(0, 'Catatan 1'); await saveNote(n); rest = [n]; }
      update((p) => { const r = p.filter((n) => n.id !== id); return r.length ? r : rest; }); if (active === id) setActive(rest[0].id); setConfirmDel(null);
    } catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }
  function rename(id: string) {
    const t = name.trim().slice(0, 80); setRenaming(null);
    const L = latest.current; const n = L.find((x) => x.id === id); if (!t || !n) return;
    const nn = { ...n, title: uniqueTitle(t, L.filter((x) => x.id !== id).map((x) => x.title)), updated: Date.now() };
    update((p) => p.map((x) => (x.id === id ? nn : x))); persist(nn);
  }
  async function importFile(f: File) {
    try {
      const base = latest.current;
      const merged = mergeImport(base, parseImport(await f.text()), newId);
      const fresh = merged.slice(base.length); for (const n of fresh) await saveNote(n);
      update((p) => [...p, ...fresh]); st.ok(`${fresh.length} catatan diimpor.`);
    } catch (e) { st.err(e instanceof Error ? e.message : String(e)); }
  }
  const s = stats(cur?.content ?? '');
  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <button type="button" className="btn" onClick={add}><Plus size={16} /> Catatan baru</button>
        <span className="grow" />
        <button type="button" className="btn" onClick={() => save(`tulxit-scratchpad-${new Date().toISOString().slice(0, 10)}.json`, exportNotes(notes), 'application/json')}><Download size={16} /> Ekspor semua (JSON)</button>
        <button type="button" className="btn" disabled={!cur} onClick={() => cur && save(`${cur.title.replace(/[^\w.-]+/g, '-') || 'catatan'}.txt`, cur.content, 'text/plain')}><Download size={16} /> Tab ini (.txt)</button>
        <button type="button" className="btn" onClick={() => fileIn.current?.click()}><Upload size={16} /> Impor</button>
        <input ref={fileIn} type="file" accept="application/json,.json" hidden aria-label="Impor catatan" onChange={(e) => { const f = e.target.files?.[0]; if (f) importFile(f); e.target.value = ''; }} />
      </div>
      <div className="sp-tabs" role="tablist" aria-label="Catatan">
        {notes.map((n) => (
          <div key={n.id} className={`sp-tab${n.id === active ? ' on' : ''}`}>
            {renaming === n.id
              ? <input className="input" autoFocus aria-label={`Nama baru untuk ${n.title}`} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') rename(n.id); if (e.key === 'Escape') setRenaming(null); }} onBlur={() => rename(n.id)} />
              : <button type="button" role="tab" aria-selected={n.id === active} onClick={() => setActive(n.id)} onDoubleClick={() => { setRenaming(n.id); setName(n.title); }} title="Klik dua kali untuk ubah nama">{n.title}</button>}
            <button type="button" aria-label={confirmDel === n.id ? `Klik lagi untuk menghapus ${n.title}` : `Hapus ${n.title}`} onClick={() => del(n.id)} style={{ padding: '6px 8px', color: confirmDel === n.id ? 'var(--err)' : 'var(--mut)' }}>{confirmDel === n.id ? 'Yakin?' : '×'}</button>
          </div>
        ))}
      </div>
      {cur && <textarea className="sp-area" aria-label={`Isi catatan ${cur.title}`} spellCheck={false} value={cur.content} onChange={(e) => edit({ content: e.target.value })} />}
      <p className="text-mut small" role="status">{s.chars.toLocaleString('id-ID')} karakter · {s.words.toLocaleString('id-ID')} kata · {s.lines} baris{savedAt ? ` · tersimpan ${new Date(savedAt).toLocaleTimeString('id-ID')}` : ''}</p>
      <StatusLine s={st.s} />
      <p className="text-mut small">Catatan disimpan otomatis di browser ini (IndexedDB), tidak dikirim ke server, dan hilang bila Anda menghapus data situs. Ekspor JSON secara berkala sebagai cadangan. Jangan menyimpan password atau data rahasia di sini.</p>
    </div>
  );
}
