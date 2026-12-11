// Scratchpad: model catatan, ekspor/impor, statistik. Penyimpanan memakai store `documents` di IndexedDB.
import { idbAll, idbDelete, idbPut } from '@/lib/idb';
import { approxBytes, assertRoom } from '@/lib/quota';

export interface Note { id: string; tool: 'scratchpad'; title: string; content: string; updated: number; order: number }
export const MAX_NOTES = 50;
export const MAX_NOTE_CHARS = 500_000;
export const EXPORT_KIND = 'tulxit-scratchpad';
export const LEGACY_EXPORT_KIND = 'palugada-scratchpad'; // berkas ekspor sebelum rebranding tetap bisa diimpor

export const stats = (c: string) => ({ chars: c.length, words: (c.trim().match(/\S+/g) ?? []).length, lines: c === '' ? 0 : c.split(/\r\n|\r|\n/).length });

export function uniqueTitle(title: string, existing: string[]): string {
  const base = title.trim() || 'Catatan';
  if (!existing.includes(base)) return base;
  let i = 2; while (existing.includes(`${base} (${i})`)) i++;
  return `${base} (${i})`;
}

export interface ExportedNote { title: string; content: string; updated: number }
export function exportNotes(notes: Pick<Note, 'title' | 'content' | 'updated'>[], now = new Date()): string {
  return JSON.stringify({ kind: EXPORT_KIND, version: 1, exported: now.toISOString(), notes: notes.map((n) => ({ title: n.title, content: n.content, updated: n.updated })) }, null, 2);
}

export function parseImport(text: string): ExportedNote[] {
  let o: unknown;
  try { o = JSON.parse(text); } catch { throw new Error('Berkas bukan JSON yang valid.'); }
  const r = o as { kind?: unknown; version?: unknown; notes?: unknown };
  if (!r || (r.kind !== EXPORT_KIND && r.kind !== LEGACY_EXPORT_KIND)) throw new Error('Berkas ini bukan ekspor Scratchpad Tulxit.');
  if (r.version !== 1) throw new Error(`Versi ekspor ${String(r.version)} tidak didukung.`);
  if (!Array.isArray(r.notes)) throw new Error('Daftar catatan tidak ditemukan di berkas.');
  if (r.notes.length > MAX_NOTES) throw new Error(`Berkas berisi ${r.notes.length} catatan; maksimal ${MAX_NOTES}.`);
  return r.notes.map((n, i) => {
    const x = n as Partial<ExportedNote>;
    if (typeof x?.title !== 'string' || typeof x.content !== 'string') throw new Error(`Catatan ke-${i + 1} rusak (judul/isi bukan teks).`);
    if (x.content.length > MAX_NOTE_CHARS) throw new Error(`Catatan "${x.title.slice(0, 30)}" terlalu besar (maks ${MAX_NOTE_CHARS.toLocaleString('id-ID')} karakter).`);
    return { title: x.title.slice(0, 80), content: x.content, updated: typeof x.updated === 'number' && Number.isFinite(x.updated) ? x.updated : 0 };
  });
}

/** Tambahkan catatan impor di akhir; id baru supaya tidak menimpa yang ada. */
export function mergeImport(existing: Note[], imported: ExportedNote[], genId: () => string, now = Date.now()): Note[] {
  if (existing.length + imported.length > MAX_NOTES) throw new Error(`Total catatan akan menjadi ${existing.length + imported.length}; maksimal ${MAX_NOTES}. Hapus beberapa dulu.`);
  const titles = existing.map((n) => n.title); const out = [...existing]; let order = existing.reduce((m, n) => Math.max(m, n.order), -1) + 1;
  for (const n of imported) { const title = uniqueTitle(n.title, titles); titles.push(title); out.push({ id: genId(), tool: 'scratchpad', title, content: n.content, updated: n.updated || now, order: order++ }); }
  return out;
}

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
export const makeNote = (order: number, title: string, content = ''): Note => ({ id: newId(), tool: 'scratchpad', title, content, updated: Date.now(), order });

// ---------- IndexedDB ----------
export async function listNotes(): Promise<Note[]> { return (await idbAll<Note>('documents')).filter((d) => d.tool === 'scratchpad').sort((a, b) => a.order - b.order); }
export async function saveNote(n: Note) { await assertRoom(approxBytes(n.content)); return idbPut('documents', n); }
export const removeNote = (id: string) => idbDelete('documents', id);
