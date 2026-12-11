import { idbAll, idbDelete, idbGet, idbPut } from '@/lib/idb';
import { approxBytes, assertRoom } from '@/lib/quota';
import type { Project } from './project';

export interface SavedProject extends Project { id: string; updated: number }
export const MAX_SAVED = 50;

export const newId = () => (globalThis.crypto?.randomUUID?.() ?? `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`);

export async function saveProject(p: Project, id?: string): Promise<SavedProject> {
  const all = await idbAll<SavedProject>('projects');
  if (!id && all.length >= MAX_SAVED) throw new Error(`Maksimal ${MAX_SAVED} proyek tersimpan. Hapus proyek lama dulu.`);
  await assertRoom(approxBytes(p.files));
  return idbPut('projects', { id: id ?? newId(), name: p.name, files: p.files, updated: Date.now() });
}
export const listProjects = async () => (await idbAll<SavedProject>('projects')).sort((a, b) => b.updated - a.updated);
export const loadProject = (id: string) => idbGet<SavedProject>('projects', id);
export const removeProject = (id: string) => idbDelete('projects', id);
