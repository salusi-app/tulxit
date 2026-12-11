// Bagikan data kecil lewat URL hash: JSON -> deflate-raw (CompressionStream bawaan browser) -> base64url.
// Dipakai Diagram dan Codesnap. Dekompresi dibatasi untuk mencegah "zip bomb". Tidak ada data yang dikirim ke server.
export const MAX_HASH_CHARS = 8000;
export const MAX_DECODED_BYTES = 1_000_000;

const toB64u = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64u = (s: string) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream, cap = Infinity): Promise<Uint8Array> {
  const w = stream.writable.getWriter();
  const writing = w.write(data as BufferSource).then(() => w.close());
  writing.catch(() => {}); // error stream ditangani lewat reader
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

/** `prefix` mis. "d=" atau "s=". Hasilnya tanpa tanda "#". */
export async function encodeHash(prefix: string, value: unknown): Promise<{ hash: string; tooLong: boolean }> {
  const z = await pipe(new TextEncoder().encode(JSON.stringify(value)), new CompressionStream('deflate-raw'));
  const hash = prefix + toB64u(z);
  return { hash, tooLong: hash.length > MAX_HASH_CHARS };
}

/** Mengembalikan null bila hash bukan milik `prefix` atau isinya rusak/terlalu besar. Bentuk isi divalidasi pemanggil. */
export async function decodeHash(prefix: string, hash: string): Promise<unknown | null> {
  const h = hash.replace(/^#/, '');
  if (!h.startsWith(prefix)) return null;
  try {
    const raw = await pipe(fromB64u(h.slice(prefix.length)), new DecompressionStream('deflate-raw'), MAX_DECODED_BYTES);
    return JSON.parse(new TextDecoder().decode(raw));
  } catch { return null; }
}
