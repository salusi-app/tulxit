// Lorem ipsum (Latin klasik) dan teks contoh bahasa Indonesia, plus gambar placeholder SVG.
export type LoremLang = 'latin' | 'id';
export type LoremUnit = 'paragraphs' | 'sentences' | 'words';
export interface LoremOpts { lang: LoremLang; unit: LoremUnit; count: number; classicStart: boolean; html: boolean }

const LATIN = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nunc vitae mauris faucibus integer porta euismod'.split(' ');
const ID = 'yang dan di ke dari untuk dengan pada adalah ini itu dalam akan juga tidak oleh sebagai atau dapat karena lebih banyak setiap semua bisa sudah belum masih sangat sedang antara tentang kami kita mereka pengguna layanan aplikasi sistem data informasi proses hasil kerja waktu tempat orang tahun hari baru besar kecil mudah cepat aman jelas lengkap sederhana modern nyaman pilihan kualitas harga produk pelanggan tim proyek rencana tujuan manfaat langkah contoh bagian halaman tampilan fitur tombol menu laporan jadwal kegiatan pertemuan kesempatan perubahan pengalaman pengetahuan kebutuhan keamanan kecepatan kemudahan'.split(' ');
const OPENING: Record<LoremLang, string[]> = {
  latin: 'lorem ipsum dolor sit amet consectetur adipiscing elit'.split(' '),
  id: 'pada suatu pagi yang cerah tim kami mulai merancang tampilan baru'.split(' '),
};
export const WORD_COUNT = { latin: LATIN.length, id: ID.length };

type Rng = () => number;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function words(lang: LoremLang, n: number, rng: Rng): string[] {
  const pool = lang === 'latin' ? LATIN : ID, out: string[] = [];
  let prev = '';
  while (out.length < n) { const w = pool[Math.floor(rng() * pool.length)]; if (w !== prev) { out.push(w); prev = w; } }
  return out;
}
function sentence(lang: LoremLang, rng: Rng, opening?: string[]): string {
  const len = 8 + Math.floor(rng() * 9);
  const w = opening ? [...opening, ...words(lang, Math.max(0, len - opening.length), rng)] : words(lang, len, rng);
  if (w.length > 7 && rng() < 0.6) { const at = 3 + Math.floor(rng() * (w.length - 5)); w[at] += ','; }
  return cap(w.join(' ')) + '.';
}
function paragraph(lang: LoremLang, rng: Rng, opening?: string[]): string {
  const n = 3 + Math.floor(rng() * 4);
  return Array.from({ length: n }, (_, i) => sentence(lang, rng, i === 0 ? opening : undefined)).join(' ');
}

export function generateLorem(o: LoremOpts, rng: Rng = Math.random): string {
  const count = Math.min(1000, Math.max(1, Math.floor(o.count) || 1));
  const open = o.classicStart ? OPENING[o.lang] : undefined;
  if (o.unit === 'words') {
    const w = open ? [...open, ...words(o.lang, Math.max(0, count - open.length), rng)].slice(0, count) : words(o.lang, count, rng);
    const t = cap(w.join(' ')) + '.';
    return o.html ? `<p>${t}</p>` : t;
  }
  if (o.unit === 'sentences') {
    const s = Array.from({ length: count }, (_, i) => sentence(o.lang, rng, i === 0 ? open : undefined));
    return o.html ? `<p>${s.join(' ')}</p>` : s.join(' ');
  }
  const p = Array.from({ length: count }, (_, i) => paragraph(o.lang, rng, i === 0 ? open : undefined));
  return o.html ? p.map((x) => `<p>${x}</p>`).join('\n') : p.join('\n\n');
}

// ---------- placeholder ----------
export interface Placeholder { w: number; h: number; bg: string; fg: string; text: string }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function placeholderSvg(p: Placeholder): string {
  const w = Math.min(4000, Math.max(1, Math.round(p.w) || 1)), h = Math.min(4000, Math.max(1, Math.round(p.h) || 1));
  const label = p.text.trim() || `${w}×${h}`;
  const fs = Math.max(8, Math.round(Math.min(w / Math.max(4, label.length * 0.6), h / 3)));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="${esc(p.bg)}"/><text x="50%" y="50%" fill="${esc(p.fg)}" font-family="system-ui,sans-serif" font-size="${fs}" text-anchor="middle" dominant-baseline="central">${esc(label)}</text></svg>`;
}
export const svgDataUri = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'");
