// Gambar & Base64: deteksi tipe, data URI, ukuran, serta baca/hapus metadata (EXIF) tanpa kompres ulang. Tanpa dependensi.

export type ImgType = 'jpeg' | 'png' | 'gif' | 'webp' | 'bmp' | 'avif' | 'svg' | 'ico' | 'pdf';
export const MIME: Record<ImgType, string> = { jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', avif: 'image/avif', svg: 'image/svg+xml', ico: 'image/x-icon', pdf: 'application/pdf' };
const ascii = (b: Uint8Array, s: number, e: number) => String.fromCharCode(...b.slice(s, e));

export function detectType(b: Uint8Array): ImgType | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b[0] === 0x89 && ascii(b, 1, 4) === 'PNG') return 'png';
  if (ascii(b, 0, 4) === 'GIF8') return 'gif';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return 'webp';
  if (b[0] === 0x42 && b[1] === 0x4d) return 'bmp';
  if (ascii(b, 4, 8) === 'ftyp' && /avif|avis/.test(ascii(b, 8, 16))) return 'avif';
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0) return 'ico';
  if (ascii(b, 0, 4) === '%PDF') return 'pdf';
  const head = new TextDecoder().decode(b.slice(0, 512)).trimStart().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) return 'svg';
  return null;
}

// ---------- Base64 ----------
export function bytesToBase64(b: Uint8Array): string { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); }
export function base64ToBytes(input: string): Uint8Array {
  const s = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) throw new Error('Bukan Base64 yang valid: ada karakter di luar A–Z a–z 0–9 + / =.');
  const core = s.replace(/=+$/, '');
  if (core.length % 4 === 1) throw new Error('Panjang Base64 tidak valid (sisa 1 karakter).');
  try { return Uint8Array.from(atob(core + '='.repeat((4 - (core.length % 4)) % 4)), (c) => c.charCodeAt(0)); } catch { throw new Error('Base64 tidak bisa di-decode.'); }
}
export interface DataUri { mime: string; bytes: Uint8Array; hadPrefix: boolean }
export function parseDataUri(input: string): DataUri {
  const t = input.trim();
  const m = /^data:([^;,]*)((?:;[^;,=]+=[^;,]*)*)(;base64)?,([\s\S]*)$/i.exec(t);
  if (!m) { const bytes = base64ToBytes(t); return { mime: '', bytes, hadPrefix: false }; }
  const bytes = m[3] ? base64ToBytes(m[4]) : new TextEncoder().encode(decodeURIComponent(m[4]));
  return { mime: m[1] || 'text/plain', bytes, hadPrefix: true };
}
export const toDataUri = (b: Uint8Array, mime: string) => `data:${mime};base64,${bytesToBase64(b)}`;
export const base64Size = (b64len: number, pad = 0) => Math.floor((b64len * 3) / 4) - pad;
export const humanSize = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`);

// ---------- Ukuran ----------
export interface FitOpts { maxW?: number; maxH?: number; noUpscale?: boolean }
export function fitSize(w: number, h: number, o: FitOpts): { w: number; h: number } {
  if (w < 1 || h < 1) throw new Error('Ukuran gambar tidak valid.');
  let k = Math.min(o.maxW ? o.maxW / w : Infinity, o.maxH ? o.maxH / h : Infinity);
  if (!Number.isFinite(k)) k = 1;
  if (o.noUpscale !== false && k > 1) k = 1;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}
export const MAX_PIXELS = 100_000_000; // batas aman canvas

// ---------- EXIF ----------
export interface ExifInfo { orientation?: number; tags: { name: string; value: string }[]; gps?: { lat: number; lon: number; alt?: number }; hasExif: boolean }
const TAGS: Record<number, string> = { 0x010f: 'Make', 0x0110: 'Model', 0x0131: 'Software', 0x0132: 'DateTime', 0x013b: 'Artist', 0x8298: 'Copyright', 0x010e: 'ImageDescription', 0x9003: 'DateTimeOriginal', 0x9004: 'DateTimeDigitized', 0xa434: 'LensModel', 0xa431: 'BodySerialNumber', 0xa430: 'CameraOwnerName', 0x829a: 'ExposureTime', 0x829d: 'FNumber', 0x8827: 'ISO', 0x920a: 'FocalLength', 0x0112: 'Orientation', 0xa002: 'PixelXDimension', 0xa003: 'PixelYDimension', 0x9286: 'UserComment' };

function segments(b: Uint8Array): { marker: number; start: number; end: number }[] {
  const out: { marker: number; start: number; end: number }[] = [];
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xda || m === 0xd9) { out.push({ marker: m, start: i, end: b.length }); break; }
    if ((m >= 0xd0 && m <= 0xd7) || m === 0x01) { out.push({ marker: m, start: i, end: i + 2 }); i += 2; continue; }
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) throw new Error('Struktur JPEG rusak (panjang segmen tidak valid).');
    out.push({ marker: m, start: i, end: i + 2 + len }); i += 2 + len;
  }
  return out;
}

export function readExif(b: Uint8Array): ExifInfo {
  if (detectType(b) !== 'jpeg') throw new Error('Pembaca EXIF hanya mendukung JPEG.');
  const seg = segments(b).find((s) => s.marker === 0xe1 && ascii(b, s.start + 4, s.start + 10) === 'Exif\0\0');
  if (!seg) return { tags: [], hasExif: false };
  const t = b.subarray(seg.start + 10, seg.end), dv = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const le = ascii(t, 0, 2) === 'II';
  if (!le && ascii(t, 0, 2) !== 'MM') throw new Error('Header EXIF tidak dikenal.');
  const u16 = (o: number) => dv.getUint16(o, le), u32 = (o: number) => dv.getUint32(o, le);
  const info: ExifInfo = { tags: [], hasExif: true };
  const SZ: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };
  const readIfd = (off: number, kind: 'main' | 'gps', depth = 0): Record<number, unknown> => {
    const r: Record<number, unknown> = {};
    if (depth > 3 || off + 2 > t.length) return r;
    const n = u16(off);
    for (let i = 0; i < n && off + 2 + (i + 1) * 12 <= t.length; i++) {
      const e = off + 2 + i * 12, tag = u16(e), type = u16(e + 2), cnt = u32(e + 4), size = (SZ[type] ?? 0) * cnt;
      if (!size || cnt > 100000) continue;
      const vo = size <= 4 ? e + 8 : u32(e + 8);
      if (vo + size > t.length) continue;
      let v: unknown;
      if (type === 2) v = ascii(t, vo, vo + cnt).replace(/\0+$/, '');
      else if (type === 3) v = cnt === 1 ? u16(vo) : Array.from({ length: cnt }, (_, k) => u16(vo + k * 2));
      else if (type === 4) v = cnt === 1 ? u32(vo) : Array.from({ length: cnt }, (_, k) => u32(vo + k * 4));
      else if (type === 1 || type === 7) v = cnt === 1 ? t[vo] : Array.from(t.subarray(vo, vo + cnt));
      else if (type === 5) v = Array.from({ length: cnt }, (_, k) => { const d = u32(vo + k * 8 + 4); return d ? u32(vo + k * 8) / d : 0; });
      else if (type === 6) v = cnt === 1 ? dv.getInt8(vo) : Array.from({ length: cnt }, (_, k) => dv.getInt8(vo + k));
      else if (type === 8) v = cnt === 1 ? dv.getInt16(vo, le) : Array.from({ length: cnt }, (_, k) => dv.getInt16(vo + k * 2, le));
      else if (type === 9) v = cnt === 1 ? dv.getInt32(vo, le) : Array.from({ length: cnt }, (_, k) => dv.getInt32(vo + k * 4, le));
      else if (type === 10) v = Array.from({ length: cnt }, (_, k) => { const d = dv.getInt32(vo + k * 8 + 4, le); return d ? dv.getInt32(vo + k * 8, le) / d : 0; });
      else if (type === 11) v = cnt === 1 ? dv.getFloat32(vo, le) : Array.from({ length: cnt }, (_, k) => dv.getFloat32(vo + k * 4, le));
      else if (type === 12) v = cnt === 1 ? dv.getFloat64(vo, le) : Array.from({ length: cnt }, (_, k) => dv.getFloat64(vo + k * 8, le));
      if (v !== undefined) r[tag] = v;
    }
    if (kind === 'main') { const ex = r[0x8769], gp = r[0x8825]; if (typeof ex === 'number') Object.assign(r, readIfd(ex, 'main', depth + 1)); if (typeof gp === 'number') r[-1] = readIfd(gp, 'gps', depth + 1); }
    return r;
  };
  const ifd = readIfd(u32(4), 'main');
  for (const [k, name] of Object.entries(TAGS)) {
    const v = ifd[Number(k)]; if (v === undefined) continue;
    if (name === 'UserComment' && Array.isArray(v)) { info.tags.push({ name, value: new TextDecoder().decode(Uint8Array.from(v as number[]).slice(8)).replace(/\0+$/, '') }); continue; }
    const s = Array.isArray(v) ? (v as number[]).map((x) => (Number.isInteger(x) ? x : +x.toFixed(4))).join(', ') : String(v);
    info.tags.push({ name, value: s });
    if (name === 'Orientation') info.orientation = Number(v);
  }
  const g = ifd[-1] as Record<number, unknown> | undefined;
  if (g && Array.isArray(g[2]) && Array.isArray(g[4]) && typeof g[1] === 'string' && typeof g[3] === 'string') {
    const dms = (a: number[]) => a[0] + (a[1] ?? 0) / 60 + (a[2] ?? 0) / 3600;
    const lat = dms(g[2] as number[]) * (g[1] === 'S' ? -1 : 1), lon = dms(g[4] as number[]) * (g[3] === 'W' ? -1 : 1);
    info.gps = { lat: +lat.toFixed(6), lon: +lon.toFixed(6) };
    if (Array.isArray(g[6])) info.gps.alt = +((g[6] as number[])[0] * (g[5] === 1 ? -1 : 1)).toFixed(1);
  }
  return info;
}

/** EXIF minimal yang hanya memuat Orientation (agar foto tidak terputar setelah metadata lain dibuang). */
function orientationApp1(o: number): Uint8Array {
  const tiff = [0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0];
  const body = [...'Exif'].map((c) => c.charCodeAt(0)).concat([0, 0], tiff);
  const len = body.length + 2;
  return Uint8Array.from([0xff, 0xe1, len >> 8, len & 0xff, ...body]);
}

export interface StripResult { bytes: Uint8Array; removed: string[] }
/** Buang EXIF/XMP/IPTC/komentar dari JPEG tanpa mengubah data piksel (lossless). ICC dan JFIF dipertahankan. */
export function stripJpeg(b: Uint8Array, opt: { keepOrientation?: boolean } = {}): StripResult {
  if (detectType(b) !== 'jpeg') throw new Error('Bukan berkas JPEG.');
  const segs = segments(b); const parts: Uint8Array[] = [b.subarray(0, 2)]; const removed: string[] = [];
  let orient = 1;
  try { orient = readExif(b).orientation ?? 1; } catch { /* abaikan */ }
  let inserted = false;
  const insertOrient = () => { if (!inserted && opt.keepOrientation && orient > 1 && orient <= 8) { parts.push(orientationApp1(orient)); inserted = true; } };
  for (const s of segs) {
    const isApp1 = s.marker === 0xe1, isExif = isApp1 && ascii(b, s.start + 4, s.start + 10) === 'Exif\0\0', isXmp = isApp1 && ascii(b, s.start + 4, s.start + 8) === 'http', isIptc = s.marker === 0xed, isCom = s.marker === 0xfe;
    if (isExif || isXmp || isIptc || isCom || (isApp1 && !isExif)) { removed.push(isExif ? 'EXIF' : isXmp ? 'XMP' : isIptc ? 'IPTC/Photoshop' : isCom ? 'Komentar' : 'APP1'); continue; }
    if (s.marker !== 0xe0) insertOrient();
    parts.push(b.subarray(s.start, s.end));
    if (s.marker === 0xe0) insertOrient();
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return { bytes: out, removed: [...new Set(removed)] };
}

const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'cHRM', 'gAMA', 'iCCP', 'sBIT', 'sRGB', 'cICP', 'bKGD', 'hIST', 'pHYs', 'sPLT', 'acTL', 'fcTL', 'fdAT']);
export function stripPng(b: Uint8Array): StripResult {
  if (detectType(b) !== 'png') throw new Error('Bukan berkas PNG.');
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); const parts: Uint8Array[] = [b.subarray(0, 8)]; const removed: string[] = [];
  for (let i = 8; i + 12 <= b.length;) {
    const len = dv.getUint32(i), type = ascii(b, i + 4, i + 8), end = i + 12 + len;
    if (end > b.length) throw new Error('Struktur PNG rusak (chunk terpotong).');
    if (PNG_KEEP.has(type)) parts.push(b.subarray(i, end)); else removed.push(type === 'eXIf' ? 'EXIF' : type === 'tEXt' || type === 'iTXt' || type === 'zTXt' ? 'Teks (tEXt/iTXt)' : type === 'tIME' ? 'Waktu ubah (tIME)' : type);
    i = end;
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return { bytes: out, removed: [...new Set(removed)] };
}
