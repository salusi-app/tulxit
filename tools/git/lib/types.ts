// Tipe bersama konten Git. Dipisah agar basics.ts dan content.ts tidak saling mengimpor.
export type L = 'id' | 'en';
export type Loc = Record<L, string>;
export type GroupId = 'setup' | 'basic' | 'branch' | 'remote' | 'stash' | 'history' | 'inspect' | 'commit' | 'undo' | 'recover';
/** `cmd` tidak dilokalisasi (sama untuk semua bahasa); beberapa baris dipisah \n. Nilai di dalam <...> adalah placeholder.
 * `code` adalah isi berkas konfigurasi (bukan perintah shell), ditampilkan tanpa tanda $ dan tidak ikut "salin semua perintah". */
export interface Step { text: Loc; cmd?: string; code?: string }
export interface Section { title?: Loc; steps: Step[] }
export interface Entry { id: string; group: GroupId; q: Loc; summary: Loc; warn?: Loc; sections: Section[]; notes?: Loc[]; keywords: string[] }
export const L = (id: string, en: string): Loc => ({ id, en });
export const s = (id: string, en: string, cmd?: string): Step => ({ text: L(id, en), ...(cmd ? { cmd } : {}) });
export const sc = (id: string, en: string, code: string, cmd?: string): Step => ({ text: L(id, en), code, ...(cmd ? { cmd } : {}) });
