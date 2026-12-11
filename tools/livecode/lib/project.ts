// Livecode: model proyek, template, dan pembangun srcdoc untuk pratinjau iframe.
// Logika murni (tanpa DOM) supaya bisa diuji di Node.

export interface ProjectFile { path: string; content: string }
export interface Project { name: string; files: ProjectFile[] }

export const MAX_FILES = 50;
export const MAX_FILE_BYTES = 1_000_000;

export const STARTER: Project = {
  name: 'proyek-baru',
  files: [
    { path: 'index.html', content: '<!doctype html>\n<html lang="id">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Livecode</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>Halo, Tulxit 👋</h1>\n  <button id="btn">Klik saya</button>\n  <p id="out"></p>\n  <script src="app.js"></script>\n</body>\n</html>\n' },
    { path: 'style.css', content: 'body { font-family: system-ui, sans-serif; margin: 2rem; }\nbutton { padding: .5rem 1rem; font: inherit; cursor: pointer; }\n#out { margin-top: 1rem; color: #3069e0; }\n' },
    { path: 'app.js', content: "let n = 0;\nconsole.log('app.js dimuat');\ndocument.getElementById('btn').addEventListener('click', () => {\n  n++;\n  document.getElementById('out').textContent = `Diklik ${n}x`;\n  console.log('klik ke-' + n);\n});\n" },
  ],
};

export const cloneProject = (p: Project): Project => ({ name: p.name, files: p.files.map((f) => ({ ...f })) });

// ---------- Nama file ----------
export function validatePath(path: string, existing: string[] = []): string | null {
  const p = path.trim();
  if (!p) return 'Nama file tidak boleh kosong.';
  if (p.length > 100) return 'Nama file terlalu panjang (maks 100 karakter).';
  if (p.startsWith('/') || p.includes('\\') || p.split('/').some((s) => s === '' || s === '.' || s === '..')) return 'Nama file tidak valid: tanpa "/" di awal, "\\", atau segmen kosong/"..".';
  if (/[<>:"|?*\u0000-\u001f]/.test(p)) return 'Nama file mengandung karakter yang tidak diizinkan.';
  if (existing.includes(p)) return `File "${p}" sudah ada.`;
  return null;
}

export const normalizePath = (p: string) => p.trim().replace(/^\.\//, '').replace(/^\/+/, '');
export const languageOf = (path: string): 'html' | 'css' | 'js' | 'json' | 'md' | 'text' => {
  const e = path.toLowerCase().split('.').pop() ?? '';
  return e === 'html' || e === 'htm' ? 'html' : e === 'css' ? 'css' : e === 'js' || e === 'mjs' ? 'js' : e === 'json' ? 'json' : e === 'md' ? 'md' : 'text';
};

export function validateProject(p: Project): string | null {
  if (p.files.length > MAX_FILES) return `Maksimal ${MAX_FILES} file per proyek.`;
  const seen = new Set<string>();
  for (const f of p.files) {
    const err = validatePath(f.path, [...seen]);
    if (err) return err;
    seen.add(f.path);
    if (f.content.length > MAX_FILE_BYTES) return `File "${f.path}" terlalu besar (maks 1 MB).`;
  }
  return null;
}

// ---------- Jembatan console + REPL di dalam iframe ----------
// Berjalan di iframe `sandbox="allow-scripts"` (tanpa allow-same-origin), jadi tidak bisa menyentuh halaman Tulxit.
export const BRIDGE = `(function(){
  var P = parent;
  function ser(v, top) {
    if (typeof v === 'string') return top ? v : JSON.stringify(v);
    if (v === undefined) return 'undefined';
    if (typeof v === 'function') return '[Function ' + (v.name || 'anonim') + ']';
    if (typeof v === 'symbol' || typeof v === 'bigint') return String(v) + (typeof v === 'bigint' ? 'n' : '');
    if (v instanceof Error) return v.stack || String(v);
    if (typeof v !== 'object' || v === null) return String(v);
    var seen = [];
    try {
      var s = JSON.stringify(v, function (k, x) {
        if (typeof x === 'bigint') return String(x) + 'n';
        if (typeof x === 'function') return '[Function]';
        if (x instanceof Map) return { '[Map]': Array.from(x.entries()) };
        if (x instanceof Set) return { '[Set]': Array.from(x.values()) };
        if (x instanceof Error) return String(x);
        if (x && typeof x === 'object') { if (seen.indexOf(x) >= 0) return '[Circular]'; seen.push(x); }
        return x;
      }, 2);
      return s && s.length > 4000 ? s.slice(0, 4000) + '… (dipotong)' : s;
    } catch (e) { return String(v); }
  }
  function send(type, data) { try { P.postMessage({ tulxit: 1, type: type, data: data }, '*'); } catch (e) {} }
  ['log', 'info', 'warn', 'error', 'debug'].forEach(function (lvl) {
    var orig = console[lvl];
    console[lvl] = function () {
      var a = Array.prototype.map.call(arguments, function (x) { return ser(x, true); });
      send('console', { level: lvl, text: a.join(' ') });
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function (e) { send('console', { level: 'error', text: (e.message || 'Error') + (e.lineno ? ' (baris ' + e.lineno + ')' : '') }); });
  window.addEventListener('unhandledrejection', function (e) { send('console', { level: 'error', text: 'Promise ditolak: ' + ser(e.reason, true) }); });
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (e.source !== P || !d || d.tulxit !== 1 || d.type !== 'eval') return;
    try {
      var r = (0, eval)(d.code);
      if (r && typeof r.then === 'function') r.then(function (v) { send('result', { id: d.id, text: ser(v, false) }); }, function (er) { send('result', { id: d.id, error: ser(er, true) }); });
      else send('result', { id: d.id, text: ser(r, false) });
    } catch (er) { send('result', { id: d.id, error: er && er.stack ? String(er.stack).split('\\n')[0] : String(er) }); }
  });
  send('ready', {});
})();`;

const esc = (s: string, tag: 'script' | 'style') => s.replace(new RegExp(`</${tag}`, 'gi'), `<\\/${tag}`);
const attrOf = (tag: string, name: string) => new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
const valOf = (m: RegExpExecArray | null) => (m ? (m[2] ?? m[3] ?? m[4] ?? '') : null);

/** Susun dokumen HTML untuk iframe: CSS/JS lokal di-inline, jembatan console disisipkan. */
export function buildSrcdoc(p: Project): { html: string; entry: string | null; missing: string[] } {
  const byPath = new Map(p.files.map((f) => [normalizePath(f.path), f.content]));
  const entry = byPath.has('index.html') ? 'index.html' : p.files.find((f) => languageOf(f.path) === 'html')?.path ?? null;
  const bridge = `<script>${esc(BRIDGE, 'script')}</script>`;
  if (!entry) {
    return { html: `<!doctype html><meta charset="utf-8">${bridge}<body style="font:14px system-ui;padding:1rem;color:#666">Tambahkan file <b>index.html</b> untuk melihat pratinjau.</body>`, entry: null, missing: [] };
  }
  let html = byPath.get(normalizePath(entry))!;
  const missing: string[] = [];
  const isLocal = (u: string) => !!u && !/^([a-z][a-z0-9+.-]*:|\/\/|#|data:)/i.test(u);
  const lookup = (u: string) => byPath.get(normalizePath(u.split(/[?#]/)[0]));

  html = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/\brel\s*=\s*["']?stylesheet/i.test(tag)) return tag;
    const href = valOf(attrOf(tag, 'href'));
    if (href === null || !isLocal(href)) return tag;
    const css = lookup(href);
    if (css === undefined) { missing.push(href); return `<!-- file tidak ditemukan: ${href.replace(/-->/g, '')} -->`; }
    return `<style data-file="${href}">${esc(css, 'style')}</style>`;
  });
  html = html.replace(/<script\b([^>]*)>\s*<\/script>/gi, (tag, attrs: string) => {
    const src = valOf(attrOf(attrs, 'src'));
    if (src === null || !isLocal(src)) return tag;
    const js = lookup(src);
    if (js === undefined) { missing.push(src); return `<!-- file tidak ditemukan: ${src.replace(/-->/g, '')} -->`; }
    const rest = attrs.replace(/\bsrc\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i, '').replace(/\s+/g, ' ').trimEnd();
    return `<script${rest} data-file="${src}">${esc(js, 'script')}</script>`;
  });

  if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + bridge);
  else if (/^\s*<!doctype[^>]*>/i.test(html)) html = html.replace(/^\s*<!doctype[^>]*>/i, (m) => m + bridge);
  else html = bridge + html;
  return { html, entry, missing };
}
