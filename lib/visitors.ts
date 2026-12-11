// Penghitung total pengunjung. Situs ini statis (tanpa backend), jadi angka diambil dari layanan counter eksternal
// yang bisa diganti lewat NEXT_PUBLIC_VISITOR_COUNTER_URL. Satu browser dihitung sekali (ditandai di localStorage).
export const VISITED_KEY = 'tulxit.visited';
export const CACHE_KEY = 'tulxit.visitors';
export const DEFAULT_BASE = 'https://api.counterapi.dev/v1/{host}/visitors';

const slug = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tulxit';

/** Alamat baca dan tambah. `base` boleh memuat {host}; "up" = base + "/up" (konvensi CounterAPI). */
export function endpoints(host: string, base?: string): { read: string; up: string } {
  const b = (base?.trim() || DEFAULT_BASE).replace('{host}', slug(host)).replace(/\/+$/, '');
  return { read: b, up: `${b}/up` };
}
export function parseCount(json: unknown): number | null {
  if (!json || typeof json !== 'object') return null;
  const o = json as Record<string, unknown>;
  const v = o.count ?? o.value ?? (o.data && typeof o.data === 'object' ? (o.data as Record<string, unknown>).up_count : undefined);
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null;
}
export const formatCount = (n: number) => String(Math.max(0, Math.floor(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/** Pecah teks angka menjadi sel: digit dan pemisah. */
export type Cell = { digit: number } | { sep: string };
export const cells = (text: string): Cell[] => text.split('').map((c): Cell => (/\d/.test(c) ? { digit: Number(c) } : { sep: c }));
export const enabled = (flag?: string) => flag?.trim().toLowerCase() !== 'off';
