// Registry tool: satu-satunya tempat mendaftarkan tool baru.
// Menu, pencarian (Ctrl/Cmd+K), beranda, dan routing dibentuk otomatis dari daftar ini.

export const categories = ['Utilitas', 'Teks & Data', 'Code', 'Visual', 'Dokumen'] as const;
export type Category = (typeof categories)[number];

export interface Tool {
  slug: string;
  name: string;
  desc: string;
  category: Category;
  keywords: string[];
  icon: string; // nama ikon lucide, dipetakan di components/icons.tsx
  priority: 'P0' | 'P1';
  ready: boolean; // true bila komponennya sudah terdaftar di tools/components.ts
  fill?: boolean; // true = tool memenuhi tinggi area konten (editor ikut melar), bukan mengalir dan di-scroll
}

export const tools: Tool[] = [
  { slug: 'crypto', name: 'Enkripsi & Dekripsi', desc: 'Hash, HMAC, AES, RSA, bcrypt, Base64, JWT dan lainnya.', category: 'Utilitas', keywords: ['aes', 'rsa', 'hash', 'sha', 'md5', 'jwt', 'base64', 'bcrypt', 'hmac', 'argon2', 'scrypt', 'pbkdf2', 'encrypt', 'decrypt', 'enkripsi', 'dekripsi', 'kripto'], icon: 'Lock', priority: 'P0', ready: true },
  { slug: 'time', name: 'Waktu', desc: 'Timestamp, konversi tanggal, selisih tanggal, hari kerja, zona waktu.', category: 'Utilitas', keywords: ['epoch', 'timestamp', 'tanggal', 'date', 'timezone', 'cron', 'waktu', 'time'], icon: 'Clock', priority: 'P0', ready: true },
  { slug: 'diagram', name: 'Diagram PUML', desc: 'Sequence diagram PlantUML dengan editor dan pratinjau langsung.', category: 'Visual', keywords: ['plantuml', 'puml', 'sequence', 'uml', 'mermaid'], icon: 'Workflow', priority: 'P0', ready: true, fill: true },
  { slug: 'formatter', name: 'Formatter', desc: 'Beautify, minify, validasi JSON, XML, YAML, SQL; konversi JSON/YAML/XML/CSV/Properties/.env/TOML dan alat teks.', category: 'Teks & Data', keywords: ['json', 'xml', 'yaml', 'beautify', 'minify', 'format', 'prettify', 'toml', 'env', '.env', 'properties', 'application.properties', 'config', 'konversi'], icon: 'Braces', priority: 'P0', ready: true, fill: true },
  { slug: 'codesnap', name: 'Codesnap', desc: 'Ubah kode jadi gambar yang rapi untuk dibagikan.', category: 'Visual', keywords: ['screenshot', 'gambar', 'code', 'snippet', 'carbon'], icon: 'Camera', priority: 'P0', ready: true },
  { slug: 'markdown', name: 'Markdown', desc: 'Editor, pratinjau, panduan sintaks, dan template Markdown.', category: 'Teks & Data', keywords: ['md', 'markdown-it', 'readme', 'preview', 'katex', 'mermaid', 'gfm'], icon: 'FileText', priority: 'P0', ready: true },
  { slug: 'livecode', name: 'Livecode', desc: 'Editor HTML/CSS/JS, console + REPL, dan hasil render dalam satu layar.', category: 'Code', keywords: ['playground', 'terminal', 'editor', 'html', 'js', 'node'], icon: 'Terminal', priority: 'P1', ready: true },
  { slug: 'json-code', name: 'JSON → Kode', desc: 'JSON jadi POJO Java, TypeScript, Go, Kotlin, dan lainnya.', category: 'Code', keywords: ['pojo', 'jackson', 'lombok', 'typescript', 'struct', 'record', 'json', 'code', 'kode'], icon: 'FileJson', priority: 'P0', ready: true },
  { slug: 'curl', name: 'Konverter cURL', desc: 'cURL ke fetch, axios, HttpClient, RestTemplate, WebClient.', category: 'Code', keywords: ['curl', 'fetch', 'axios', 'resttemplate', 'webclient', 'http', 'converter', 'konverter'], icon: 'Send', priority: 'P0', ready: true },
  { slug: 'diff', name: 'Pemeriksa Diff', desc: 'Bandingkan dua teks atau JSON, sorot perubahan.', category: 'Teks & Data', keywords: ['compare', 'bandingkan', 'patch', 'perbedaan', 'diff', 'checker'], icon: 'GitCompare', priority: 'P0', ready: true, fill: true },
  { slug: 'regex', name: 'Penguji Regex', desc: 'Uji regex dengan sorotan, grup, dan penjelasan pola.', category: 'Code', keywords: ['regex', 'regexp', 'pattern', 'pola', 'match', 'tester', 'penguji'], icon: 'Regex', priority: 'P0', ready: true },
  { slug: 'generator', name: 'Generator', desc: 'UUID, ULID, NanoID, KSUID, password, passphrase, data palsu id_ID, lorem ipsum, dan gambar placeholder.', category: 'Utilitas', keywords: ['uuid', 'ulid', 'nanoid', 'password', 'faker', 'random', 'lorem', 'ipsum', 'lorem ipsum', 'placeholder', 'dummy text', 'teks contoh'], icon: 'Dices', priority: 'P0', ready: true },
  { slug: 'url', name: 'URL & HTTP', desc: 'Parse dan encode URL, cheat sheet HTTP, kalkulator CIDR/subnet, dan daftar port umum.', category: 'Code', keywords: ['url', 'query', 'encode', 'status code', 'mime', 'header', 'cidr', 'subnet', 'subnetting', 'netmask', 'ip', 'ipv4', 'ipv6', 'port', 'ports', 'jaringan'], icon: 'Link', priority: 'P1', ready: true },
  { slug: 'git', name: 'Git', desc: 'Tanya jawab Git: pilih permasalahan, lihat perintah dan penjelasannya.', category: 'Dokumen', keywords: ['git', 'github', 'reflog', 'revert', 'reset', 'amend', 'stash', 'cherry-pick', 'commit', 'branch', 'undo', 'diff', 'cheatsheet', 'panduan', 'faq', 'tanya jawab', 'dangit', 'ohshitgit'], icon: 'GitMerge', priority: 'P1', ready: true },
  { slug: 'gitignore', name: 'Generator .gitignore', desc: 'Pilih bahasa, framework, IDE, dan OS lalu buat file .gitignore gabungan.', category: 'Code', keywords: ['gitignore', 'git', 'ignore', 'template', 'repo', 'vcs', 'version control', 'gitignore.io', 'toptal'], icon: 'GitBranch', priority: 'P1', ready: true },
  { slug: 'qr', name: 'Kode QR', desc: 'Buat dan baca QR code.', category: 'Utilitas', keywords: ['qr', 'barcode', 'scan', 'kode', 'code'], icon: 'QrCode', priority: 'P1', ready: true },
  { slug: 'image', name: 'Gambar & Base64', desc: 'Kompres, ubah ukuran, konversi gambar, dan Base64.', category: 'Visual', keywords: ['image', 'compress', 'resize', 'webp', 'png', 'jpg', 'base64', 'gambar'], icon: 'Image', priority: 'P1', ready: true },
  { slug: 'ocr', name: 'Gambar ke Teks', desc: 'Ekstrak teks dari gambar (OCR) langsung di peramban.', category: 'Visual', keywords: ['ocr', 'image to text', 'gambar ke teks', 'extract text', 'tesseract', 'scan', 'foto', 'screenshot', 'tangkapan layar', 'baca teks', 'tulisan'], icon: 'ScanText', priority: 'P1', ready: true },
  { slug: 'color', name: 'Warna', desc: 'Picker, konversi, kontras WCAG, dan palet.', category: 'Visual', keywords: ['color', 'hex', 'rgb', 'hsl', 'kontras', 'palette', 'warna'], icon: 'Palette', priority: 'P1', ready: true },
  { slug: 'doodle', name: 'Coret-coret', desc: 'Coret-coret bebas di kanvas: pensil, huruf Comic Sans, penghapus, dan pilihan warna.', category: 'Utilitas', keywords: ['coret', 'gambar', 'paint', 'draw', 'sketsa', 'pensil', 'doodle', 'scratch', 'lukis'], icon: 'Pencil', priority: 'P1', ready: true },
  { slug: 'cssgen', name: 'CSS Generator', desc: 'Box-shadow, gradient, border-radius, glassmorphism, dan playground flexbox/grid dengan kode CSS siap salin.', category: 'Visual', keywords: ['css', 'box-shadow', 'shadow', 'bayangan', 'gradient', 'gradasi', 'border-radius', 'radius', 'sudut', 'glassmorphism', 'glass', 'kaca', 'flexbox', 'flex', 'grid', 'layout', 'generator', 'stylesheet'], icon: 'Paintbrush', priority: 'P1', ready: true },
  { slug: 'svg', name: 'SVG Optimizer', desc: 'Kecilkan file SVG, bandingkan sebelum/sesudah, dan salin sebagai data URI atau CSS.', category: 'Visual', keywords: ['svg', 'optimizer', 'optimize', 'svgo', 'minify', 'kompres', 'compress', 'vector', 'vektor', 'data uri', 'inkscape', 'icon'], icon: 'Shapes', priority: 'P1', ready: true },
  { slug: 'favicon', name: 'Favicon & App Icon', desc: 'Satu gambar jadi favicon.ico, PNG berbagai ukuran, ikon iOS/maskable, dan site.webmanifest dalam ZIP.', category: 'Visual', keywords: ['favicon', 'ico', 'icon', 'ikon', 'apple-touch-icon', 'manifest', 'webmanifest', 'pwa', 'app icon', 'android-chrome', 'maskable'], icon: 'ImagePlus', priority: 'P1', ready: true },
  { slug: 'meta', name: 'Meta Tag & SEO', desc: 'Meta tag, Open Graph, Twitter Card, robots.txt, dan sitemap.xml dengan pratinjau kartu bagikan.', category: 'Code', keywords: ['meta', 'seo', 'open graph', 'og', 'twitter card', 'robots', 'robots.txt', 'sitemap', 'sitemap.xml', 'canonical', 'head', 'html', 'tag', 'sosial', 'share'], icon: 'Tags', priority: 'P1', ready: true },
  { slug: 'devcalc', name: 'Binary', desc: 'Konversi basis angka, bitwise, ukuran byte (KB vs KiB), chmod, dan IEEE-754.', category: 'Code', keywords: ['hex', 'bin', 'biner', 'oct', 'basis', 'base', 'bitwise', 'and', 'or', 'xor', 'shift', 'byte', 'kb', 'kib', 'mb', 'gib', 'chmod', 'permission', 'izin', 'ieee', 'ieee754', 'float', 'double', 'twos complement', 'kalkulator', 'calculator'], icon: 'Calculator', priority: 'P1', ready: true },
  { slug: 'seeder', name: 'Seeder', desc: 'Tentukan kolom dan tipe datanya sendiri, hasilkan SQL INSERT, JSON, CSV, atau seeder Laravel.', category: 'Code', keywords: ['seeder', 'seed', 'fake', 'faker', 'dummy', 'mock', 'data palsu', 'insert', 'sql', 'database', 'laravel', 'csv', 'json', 'tabel', 'kolom', 'generate'], icon: 'Database', priority: 'P1', ready: true },
];

export const getTool = (slug: string) => tools.find((t) => t.slug === slug);
export const toolsByCategory = () =>
  categories.map((c) => ({ category: c, items: tools.filter((t) => t.category === c) })).filter((g) => g.items.length);
