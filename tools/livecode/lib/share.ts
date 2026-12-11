// Bagikan proyek kecil lewat URL hash: JSON -> deflate-raw (CompressionStream bawaan browser) -> base64url.
// Hanya berisi proyek ini; tidak ada data lain. Dekompresi dibatasi untuk mencegah "zip bomb".
import { validateProject, type Project } from './project';

export const MAX_HASH_CHARS = 8000;
export const MAX_DECODED_BYTES = 2_000_000;
const PREFIX = 'p=';

const toB64u = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64u = (s: string) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream, cap = Infinity): Promise<Uint8Array> {
  const w = stream.writable.getWriter();
  const writing = w.write(data as BufferSource).then(() => w.close());
  writing.catch(() => {}); // error stream ditangani lewat reader; cegah unhandled rejection
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = []; let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > cap) { await reader.cancel(); throw new Error('Data terlalu besar setelah dekompresi.'); }
    chunks.push(value);
  }
  const out = new Uint8Array(total); let p = 0; for (const c of chunks) { out.set(c, p); p += c.length; }
  return out;
}

export async function encodeShare(p: Project): Promise<{ hash: string; tooLong: boolean }> {
  const json = JSON.stringify({ n: p.name, f: p.files.map((f) => [f.path, f.content]) });
  const z = await pipe(new TextEncoder().encode(json), new CompressionStream('deflate-raw'));
  const hash = PREFIX + toB64u(z);
  return { hash, tooLong: hash.length > MAX_HASH_CHARS };
}

export async function decodeShare(hash: string): Promise<Project | null> {
  const h = hash.replace(/^#/, '');
  if (!h.startsWith(PREFIX)) return null;
  try {
    const raw = await pipe(fromB64u(h.slice(PREFIX.length)), new DecompressionStream('deflate-raw'), MAX_DECODED_BYTES);
    const o = JSON.parse(new TextDecoder().decode(raw)) as { n: unknown; f: unknown };
    if (typeof o.n !== 'string' || !Array.isArray(o.f)) return null;
    const files = o.f.map((x) => (Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' ? { path: x[0], content: x[1] } : null));
    if (files.some((f) => !f)) return null;
    const p: Project = { name: o.n.slice(0, 80), files: files as Project['files'] };
    return validateProject(p) ? null : p;
  } catch { return null; }
}
