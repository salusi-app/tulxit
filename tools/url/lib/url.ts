// URL & HTTP: parser, encode/decode, query builder. Memakai URL API bawaan (WHATWG).

export interface ParsedUrl {
  href: string; protocol: string; username: string; password: string; host: string; hostname: string; port: string; origin: string;
  pathname: string; segments: string[]; search: string; hash: string; params: [string, string][];
  unicodeHost?: string; warnings: string[];
}

export function parseUrl(input: string): ParsedUrl {
  const raw = input.trim();
  if (!raw) throw new Error('Tempel URL untuk di-parse.');
  const warnings: string[] = [];
  let withScheme = raw;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw) || /^[a-z0-9.-]+:\d+(\/|$)/i.test(raw)) { withScheme = `https://${raw.replace(/^\/\//, '')}`; warnings.push('Skema tidak ada, diasumsikan https://.'); }
  let u: URL;
  try { u = new URL(withScheme); } catch { throw new Error('URL tidak valid. Periksa skema, host, dan karakter yang tidak diizinkan.'); }
  if (/\s/.test(raw)) warnings.push('URL mengandung spasi; browser akan meng-encode-nya menjadi %20.');
  if (u.username || u.password) warnings.push('URL memuat username/password (userinfo). Ini sering dipakai untuk phishing (https://bank.com@situs-jahat.com) dan kredensial bisa bocor lewat log atau riwayat.');
  if (u.protocol === 'http:' && !/^(localhost|127\.|\[::1\])/.test(u.hostname)) warnings.push('Memakai http (tanpa enkripsi).');
  if (/%25[0-9a-f]{2}/i.test(u.href)) warnings.push('Ada pola double-encoding (%25xx): kemungkinan sebuah nilai sudah di-encode dua kali.');
  if (/xn--/.test(u.hostname)) warnings.push('Host memakai punycode (xn--), yakni domain dengan karakter non-ASCII. Pastikan sesuai yang Anda maksud (risiko homograph).');
  if (u.protocol === 'javascript:' || u.protocol === 'data:') warnings.push(`Skema ${u.protocol} dapat mengeksekusi kode atau menyisipkan konten; jangan buka dari sumber tidak tepercaya.`);
  const params: [string, string][] = [...u.searchParams.entries()];
  return {
    href: u.href, protocol: u.protocol, username: decodeSafe(u.username), password: decodeSafe(u.password), host: u.host, hostname: u.hostname, port: u.port, origin: u.origin === 'null' ? '(tidak ada)' : u.origin,
    pathname: u.pathname, segments: u.pathname.split('/').filter(Boolean).map(decodeSafe), search: u.search, hash: u.hash, params, warnings,
  };
}

function decodeSafe(s: string): string { try { return decodeURIComponent(s); } catch { return s; } }

// ---------- Encode / decode ----------
export type EncodeMode = 'component' | 'uri' | 'form' | 'path';
export const ENCODE_MODES: { id: EncodeMode; label: string; hint: string }[] = [
  { id: 'component', label: 'encodeURIComponent', hint: 'Untuk satu nilai (query value, path segment). Meng-escape / ? # & = + dll.' },
  { id: 'uri', label: 'encodeURI', hint: 'Untuk URL utuh: karakter struktur (: / ? # & =) dibiarkan.' },
  { id: 'form', label: 'Form (x-www-form-urlencoded)', hint: 'Seperti component, tetapi spasi menjadi "+" (format body form dan query HTML).' },
  { id: 'path', label: 'Path segment', hint: 'Meng-escape "/" dan karakter berbahaya, spasi menjadi %20.' },
];
// encodeURIComponent membiarkan ! ' ( ) * ; RFC 3986 mereservasinya, jadi di-escape agar aman.
const strict = (s: string) => s.replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
export function encode(s: string, mode: EncodeMode): string {
  try {
    switch (mode) {
      case 'component': return encodeURIComponent(s);
      case 'uri': return encodeURI(s);
      case 'form': return strict(encodeURIComponent(s)).replace(/%20/g, '+');
      case 'path': return strict(encodeURIComponent(s));
    }
  } catch { throw new Error('Teks mengandung surrogate Unicode yang tidak berpasangan sehingga tidak bisa di-encode.'); }
}
export function decode(s: string, form = false, levels = 1): { value: string; passes: number } {
  let cur = s, passes = 0;
  for (let i = 0; i < levels; i++) {
    const next = decodeOne(cur, form);
    if (next === cur) break;
    cur = next; passes++;
  }
  return { value: cur, passes };
}
function decodeOne(s: string, form: boolean): string {
  const t = form ? s.replace(/\+/g, ' ') : s;
  try { return decodeURIComponent(t); }
  catch {
    // decode sebanyak mungkin: urutan % yang rusak dibiarkan apa adanya
    return t.replace(/(%[0-9a-f]{2})+/gi, (m) => { try { return decodeURIComponent(m); } catch { return m; } });
  }
}
/** Pola percent-encoding yang rusak (mis. "%zz" atau "%4"). */
export const hasBadEscapes = (s: string) => /%(?![0-9a-f]{2})/i.test(s);

// ---------- Query builder ----------
export interface Row { key: string; value: string; on: boolean }
export function rowsFromUrl(url: string): { base: string; rows: Row[]; hash: string } {
  const i = url.indexOf('#'); const hash = i >= 0 ? url.slice(i) : ''; const noHash = i >= 0 ? url.slice(0, i) : url;
  const q = noHash.indexOf('?'); const base = q >= 0 ? noHash.slice(0, q) : noHash;
  const rows: Row[] = q >= 0 ? noHash.slice(q + 1).split('&').filter(Boolean).map((p) => { const e = p.indexOf('='); const k = e >= 0 ? p.slice(0, e) : p, v = e >= 0 ? p.slice(e + 1) : ''; return { key: decodeOne(k, true), value: decodeOne(v, true), on: true }; }) : [];
  return { base, rows, hash };
}
export function buildUrl(base: string, rows: Row[], opts: { space: 'percent' | 'plus'; hash?: string } = { space: 'percent' }): string {
  const enc = (s: string) => encode(s, opts.space === 'plus' ? 'form' : 'path');
  const qs = rows.filter((r) => r.on && r.key !== '').map((r) => `${enc(r.key)}=${enc(r.value)}`).join('&');
  return base + (qs ? (base.includes('?') ? '&' : '?') + qs : '') + (opts.hash ?? '');
}
