// cURL Converter: parser perintah cURL (bash & Windows cmd), generator kode, dan arah sebaliknya.
// Hanya mengonversi teks; tidak pernah mengirim request.

export interface FormField { name: string; value: string; file?: boolean; filename?: string; type?: string }
export interface CurlRequest {
  method: string; url: string; headers: [string, string][]; body?: string;
  form?: FormField[]; auth?: { user: string; pass: string };
  insecure?: boolean; follow?: boolean; compressed?: boolean; bodyFile?: string; notes: string[];
}

// ---------- Tokenizer ----------
export type Shell = 'bash' | 'cmd';
export const detectShell = (s: string): Shell => (/\^"|\^\r?\n|\^ *$/m.test(s) && !/\\\n/.test(s) ? 'cmd' : 'bash');

const ANSI: Record<string, string> = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' };

export function tokenize(input: string, shell: Shell = detectShell(input)): string[] {
  let s = input.replace(/\r\n/g, '\n');
  if (shell === 'cmd') s = s.replace(/\^\n/g, ' ').replace(/\^(.)/gs, '$1'); // caret = escape; ^ di akhir baris = lanjutan
  else s = s.replace(/\\\n/g, ' ');
  const out: string[] = [];
  let cur = '', has = false;
  const flush = () => { if (has) out.push(cur); cur = ''; has = false; };
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (/\s/.test(c)) { flush(); continue; }
    if (!has && (c === '|' || c === ';' || (c === '&' && s[i + 1] === '&'))) break; // akhir perintah
    if (shell === 'bash' && c === "'") { const e = s.indexOf("'", i + 1); if (e < 0) throw new Error('Tanda kutip tunggal tidak ditutup.'); cur += s.slice(i + 1, e); has = true; i = e; continue; }
    if (shell === 'bash' && c === '$' && s[i + 1] === "'") {
      has = true; i += 2;
      for (; i < s.length && s[i] !== "'"; i++) {
        if (s[i] !== '\\') { cur += s[i]; continue; }
        const n = s[++i];
        if (n === 'x' && /^[0-9a-fA-F]{1,2}/.test(s.slice(i + 1))) { const h = /^[0-9a-fA-F]{1,2}/.exec(s.slice(i + 1))![0]; cur += String.fromCharCode(parseInt(h, 16)); i += h.length; }
        else if (n === 'u' && /^[0-9a-fA-F]{1,4}/.test(s.slice(i + 1))) { const h = /^[0-9a-fA-F]{1,4}/.exec(s.slice(i + 1))![0]; cur += String.fromCharCode(parseInt(h, 16)); i += h.length; }
        else if (n === 'U' && /^[0-9a-fA-F]{1,8}/.test(s.slice(i + 1))) { const h = /^[0-9a-fA-F]{1,8}/.exec(s.slice(i + 1))![0]; cur += String.fromCodePoint(parseInt(h, 16)); i += h.length; }
        else if (/[0-7]/.test(n)) { const h = /^[0-7]{1,3}/.exec(s.slice(i))![0]; cur += String.fromCharCode(parseInt(h, 8)); i += h.length - 1; }
        else cur += ANSI[n] ?? '\\' + n;
      }
      if (i >= s.length) throw new Error("Tanda kutip $'...' tidak ditutup.");
      continue;
    }
    if (c === '"') {
      has = true;
      let j = i + 1, closed = false;
      for (; j < s.length; j++) {
        const d = s[j];
        if (d === '"') { closed = true; break; }
        if (d === '\\') {
          const n = s[j + 1];
          if (shell === 'bash' ? '"\\$`'.includes(n) : n === '"' || n === '\\') { cur += n; j++; continue; }
          if (shell === 'bash' && n === '\n') { j++; continue; }
        }
        cur += d;
      }
      if (!closed) throw new Error('Tanda kutip ganda tidak ditutup.');
      i = j; continue;
    }
    if (shell === 'bash' && c === '\\' && i + 1 < s.length) { cur += s[++i]; has = true; continue; }
    cur += c; has = true;
  }
  flush();
  return out;
}

// ---------- Parser ----------
const WITH_ARG = new Set(['-X', '--request', '-H', '--header', '-d', '--data', '--data-raw', '--data-binary', '--data-ascii', '--data-urlencode', '-F', '--form', '--form-string', '-u', '--user', '-A', '--user-agent', '-e', '--referer', '-b', '--cookie', '--url', '--json', '-o', '--output', '-m', '--max-time', '--connect-timeout', '-x', '--proxy', '--cacert', '--cert', '--key', '-w', '--write-out', '--retry', '-T', '--upload-file', '-c', '--cookie-jar', '--resolve', '--limit-rate', '-K', '--config', '--proxy-user', '-r', '--range', '--oauth2-bearer', '--interface', '--max-redirs', '-E']);
const SHORT_ARG = new Set(['X', 'H', 'd', 'F', 'u', 'A', 'e', 'b', 'o', 'm', 'x', 'w', 'T', 'c', 'K', 'r', 'E']);
const SHORT_NOARG = new Set('kLsSvifIGgOnNj#4:6'.split('')); // -k -L -s -S -v -i -f -I -G -g -O ...

// Meniru cURL asli: hanya A-Za-z0-9-._~ yang tidak di-escape, spasi menjadi "+".
const urlEnc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase()).replace(/%20/g, '+');

export function parseCurl(input: string, shell?: Shell): CurlRequest {
  const sh = shell ?? detectShell(input);
  let toks = tokenize(input.trim(), sh);
  if (!toks.length) throw new Error('Perintah kosong.');
  if (toks[0] === '$' || toks[0] === '>') toks = toks.slice(1);
  if (toks[0] === 'curl' || toks[0] === 'curl.exe') toks = toks.slice(1);
  else if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(toks[0])) throw new Error('Bukan perintah cURL. Tempel hasil "Copy as cURL" dari DevTools.');

  const req: CurlRequest = { method: '', url: '', headers: [], notes: [] };
  const dataParts: { raw: string; kind: 'data' | 'raw' | 'binary' | 'urlencode' }[] = [];
  let get = false, head = false, json = false;
  const form: FormField[] = [];
  const setHeader = (h: string) => {
    const i = h.indexOf(':');
    if (i < 0) { if (h.endsWith(';')) return; req.notes.push(`Header "${h}" diabaikan (tanpa ":").`); return; }
    const name = h.slice(0, i).trim(), value = h.slice(i + 1).trim();
    if (!value && h.trim().endsWith(';')) return;
    if (!value) { req.headers = req.headers.filter(([n]) => n.toLowerCase() !== name.toLowerCase()); return; } // "-H 'Accept:'" menghapus header
    req.headers.push([name, value]);
  };
  const apply = (opt: string, val: string | undefined) => {
    switch (opt) {
      case '-X': case '--request': req.method = val!.toUpperCase(); break;
      case '-H': case '--header': setHeader(val!); break;
      case '-d': case '--data': case '--data-ascii': dataParts.push({ raw: val!, kind: 'data' }); break;
      case '--data-raw': dataParts.push({ raw: val!, kind: 'raw' }); break;
      case '--data-binary': dataParts.push({ raw: val!, kind: 'binary' }); break;
      case '--data-urlencode': dataParts.push({ raw: val!, kind: 'urlencode' }); break;
      case '--json': dataParts.push({ raw: val!, kind: 'raw' }); json = true; break;
      case '-F': case '--form': case '--form-string': {
        const eq = val!.indexOf('=');
        if (eq < 0) { req.notes.push(`Field form "${val}" diabaikan (tanpa "=").`); break; }
        const name = val!.slice(0, eq); let v = val!.slice(eq + 1);
        const f: FormField = { name, value: v };
        if (opt !== '--form-string' && (v.startsWith('@') || v.startsWith('<'))) {
          f.file = true; v = v.slice(1);
          const m = /^(.*?)((?:;(?:type|filename)=[^;]*)+)$/.exec(v);
          if (m) { v = m[1]; for (const part of m[2].split(';').filter(Boolean)) { const [k, ...r] = part.split('='); if (k === 'type') f.type = r.join('='); if (k === 'filename') f.filename = r.join('='); } }
          f.value = v;
        }
        form.push(f); break;
      }
      case '-u': case '--user': { const i = val!.indexOf(':'); req.auth = i < 0 ? { user: val!, pass: '' } : { user: val!.slice(0, i), pass: val!.slice(i + 1) }; if (i < 0) req.notes.push('Password -u tidak diberikan (cURL akan menanyakannya).'); break; }
      case '-A': case '--user-agent': req.headers.push(['User-Agent', val!]); break;
      case '-e': case '--referer': req.headers.push(['Referer', val!]); break;
      case '-b': case '--cookie': if (val!.includes('=')) req.headers.push(['Cookie', val!]); else req.notes.push('-b dengan nama file diabaikan.'); break;
      case '--url': req.url = val!; break;
      case '-k': case '--insecure': req.insecure = true; break;
      case '-L': case '--location': req.follow = true; break;
      case '--compressed': req.compressed = true; break;
      case '-G': case '--get': get = true; break;
      case '-I': case '--head': head = true; break;
      case '-T': case '--upload-file': req.notes.push('-T (upload file) tidak diterjemahkan.'); if (!req.method) req.method = 'PUT'; break;
      case '--oauth2-bearer': req.headers.push(['Authorization', `Bearer ${val}`]); break;
      case '-x': case '--proxy': req.notes.push('Proxy (-x) tidak diterjemahkan.'); break;
      default: break;
    }
  };

  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t === '--') { for (i++; i < toks.length; i++) if (!req.url) req.url = toks[i]; break; }
    if (t.startsWith('--')) {
      const eq = t.indexOf('=');
      const name = eq > 0 ? t.slice(0, eq) : t;
      if (WITH_ARG.has(name)) {
        const val = eq > 0 ? t.slice(eq + 1) : toks[++i];
        if (val === undefined) throw new Error(`Opsi ${name} butuh nilai.`);
        apply(name, val);
      } else apply(name, undefined);
      continue;
    }
    if (t.startsWith('-') && t.length > 1) {
      for (let j = 1; j < t.length; j++) {
        const ch = t[j];
        if (SHORT_ARG.has(ch)) {
          const val = j + 1 < t.length ? t.slice(j + 1) : toks[++i];
          if (val === undefined) throw new Error(`Opsi -${ch} butuh nilai.`);
          apply('-' + ch, val); break;
        } else if (SHORT_NOARG.has(ch)) apply('-' + ch, undefined);
      }
      continue;
    }
    if (!req.url) req.url = t; else req.notes.push(`Argumen tambahan "${t}" diabaikan (hanya satu URL didukung).`);
  }
  if (!req.url) throw new Error('URL tidak ditemukan di perintah.');
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(req.url)) req.url = (/^(localhost|\d+\.\d+\.\d+\.\d+)/.test(req.url) ? 'http://' : 'https://') + req.url;

  // gabungkan data
  if (dataParts.length) {
    const segs = dataParts.map((d) => {
      if (d.kind === 'urlencode') {
        const eq = d.raw.indexOf('=');
        if (eq >= 0) return (eq === 0 ? '' : d.raw.slice(0, eq) + '=') + urlEnc(d.raw.slice(eq + 1));
        return urlEnc(d.raw);
      }
      if ((d.kind === 'data' || d.kind === 'binary') && d.raw.startsWith('@')) { req.bodyFile = d.raw.slice(1); return ''; }
      return d.raw;
    });
    if (req.bodyFile) req.notes.push(`Body dibaca dari file "${req.bodyFile}": isi file tidak tersedia, ganti placeholder di kode.`);
    req.body = segs.filter((x) => x !== '').join('&');
    if (req.bodyFile && !req.body) req.body = '';
  }
  if (form.length) req.form = form;
  const hasHeader = (n: string) => req.headers.some(([k]) => k.toLowerCase() === n);
  if (json) { if (!hasHeader('content-type')) req.headers.push(['Content-Type', 'application/json']); if (!hasHeader('accept')) req.headers.push(['Accept', 'application/json']); }
  if (get && req.body !== undefined) { req.url += (req.url.includes('?') ? '&' : '?') + req.body; req.body = undefined; req.bodyFile = undefined; }
  if (!req.method) req.method = head ? 'HEAD' : req.form || (req.body !== undefined && !get) ? 'POST' : 'GET';
  if (req.body !== undefined && !req.form && !hasHeader('content-type')) req.headers.push(['Content-Type', 'application/x-www-form-urlencoded']);
  return req;
}

// ---------- Generator ----------
export type Target = 'fetch' | 'axios' | 'node' | 'python' | 'java-httpclient' | 'resttemplate' | 'webclient' | 'okhttp' | 'go' | 'php';
export const TARGETS: { id: Target; label: string }[] = [
  { id: 'fetch', label: 'JavaScript fetch' }, { id: 'axios', label: 'Axios' }, { id: 'node', label: 'Node.js (https)' }, { id: 'python', label: 'Python requests' },
  { id: 'java-httpclient', label: 'Java HttpClient' }, { id: 'resttemplate', label: 'Spring RestTemplate' }, { id: 'webclient', label: 'Spring WebClient' }, { id: 'okhttp', label: 'OkHttp' },
  { id: 'go', label: 'Go net/http' }, { id: 'php', label: 'PHP cURL' },
];

const q = (s: string) => JSON.stringify(s);
const b64 = (s: string) => { const bytes = new TextEncoder().encode(s); let bin = ''; for (const b of bytes) bin += String.fromCharCode(b); return btoa(bin); };
const ci = (h: [string, string][], n: string) => h.find(([k]) => k.toLowerCase() === n);
const isJsonCT = (r: CurlRequest) => /json/i.test(ci(r.headers, 'content-type')?.[1] ?? '');
const tryJson = (r: CurlRequest): unknown | undefined => { if (!r.body || !isJsonCT(r)) return undefined; try { const v = JSON.parse(r.body); return typeof v === 'object' && v !== null ? v : undefined; } catch { return undefined; } };

/** Header tanpa Content-Length; Authorization Basic dari -u ditambahkan bila tidak ada. */
function headersOf(r: CurlRequest, opts: { auth?: boolean; noCT?: boolean } = { auth: true }): [string, string][] {
  let h = r.headers.filter(([k]) => k.toLowerCase() !== 'content-length');
  if (opts.noCT) h = h.filter(([k]) => k.toLowerCase() !== 'content-type');
  if (opts.auth !== false && r.auth && !ci(h, 'authorization')) h = [...h, ['Authorization', `Basic ${b64(`${r.auth.user}:${r.auth.pass}`)}`]];
  return h;
}
const hasBody = (r: CurlRequest) => r.body !== undefined || !!r.form?.length;
const note = (r: CurlRequest, c: string) => r.notes.map((n) => `${c} Catatan: ${n}`);
const indent = (s: string, n: number) => s.split('\n').map((l, i) => (i === 0 ? l : ' '.repeat(n) + l)).join('\n');

function genFetch(r: CurlRequest): string {
  const L: string[] = [...note(r, '//')];
  if (r.insecure) L.push('// Catatan: -k (abaikan sertifikat) tidak ada padanannya di fetch.');
  const h = headersOf(r, { noCT: !!r.form });
  const opts: string[] = [`  method: ${q(r.method)},`];
  if (h.length) opts.push(`  headers: {\n${h.map(([k, v]) => `    ${q(k)}: ${q(v)},`).join('\n')}\n  },`);
  if (r.form) {
    L.push('const form = new FormData();');
    for (const f of r.form) L.push(f.file ? `form.append(${q(f.name)}, /* TODO: File/Blob untuk ${f.value} */ new Blob([]), ${q(f.filename ?? f.value.split(/[\\/]/).pop() ?? 'file')});` : `form.append(${q(f.name)}, ${q(f.value)});`);
    L.push('');
    opts.push('  body: form,');
  } else if (r.body !== undefined) {
    const j = tryJson(r);
    opts.push(`  body: ${j !== undefined ? `JSON.stringify(${indent(JSON.stringify(j, null, 2), 2)})` : q(r.body)},`);
  }
  if (r.follow === false) opts.push("  redirect: 'manual',");
  L.push(`const response = await fetch(${q(r.url)}, {\n${opts.join('\n')}\n});`, 'const data = await response.text();', 'console.log(response.status, data);');
  return L.join('\n');
}

function genAxios(r: CurlRequest): string {
  const L: string[] = [...note(r, '//')];
  if (r.insecure) L.push('// Catatan: -k perlu httpsAgent: new https.Agent({ rejectUnauthorized: false }) (Node).');
  L.push("import axios from 'axios';", '');
  const h = headersOf(r, { auth: false, noCT: !!r.form });
  const o: string[] = [`  method: ${q(r.method.toLowerCase())},`, `  url: ${q(r.url)},`];
  if (h.length) o.push(`  headers: {\n${h.map(([k, v]) => `    ${q(k)}: ${q(v)},`).join('\n')}\n  },`);
  if (r.auth) o.push(`  auth: { username: ${q(r.auth.user)}, password: ${q(r.auth.pass)} },`);
  if (r.form) {
    L.splice(L.length - 1, 0, 'const form = new FormData();', ...r.form.map((f) => (f.file ? `form.append(${q(f.name)}, /* TODO: File/Blob untuk ${f.value} */ new Blob([]), ${q(f.filename ?? f.value.split(/[\\/]/).pop() ?? 'file')});` : `form.append(${q(f.name)}, ${q(f.value)});`)), '');
    o.push('  data: form,');
  } else if (r.body !== undefined) { const j = tryJson(r); o.push(`  data: ${j !== undefined ? indent(JSON.stringify(j, null, 2), 2) : q(r.body)},`); }
  if (r.follow === false) o.push('  maxRedirects: 0,');
  L.push(`const response = await axios({\n${o.join('\n')}\n});`, 'console.log(response.status, response.data);');
  return L.join('\n');
}

function genNode(r: CurlRequest): string {
  const u = new URL(r.url);
  const mod = u.protocol === 'http:' ? 'http' : 'https';
  const h = headersOf(r, { noCT: !!r.form });
  const L: string[] = [...note(r, '//')];
  if (r.form) L.push('// Catatan: multipart/form-data tidak diterjemahkan untuk modul https bawaan; gunakan fetch + FormData (Node 18+).');
  L.push(`const ${mod} = require('${mod}');`, '', `const options = {\n  method: ${q(r.method)},`);
  if (h.length) L.push(`  headers: {\n${h.map(([k, v]) => `    ${q(k)}: ${q(v)},`).join('\n')}\n  },`);
  if (r.insecure && mod === 'https') L.push('  rejectUnauthorized: false,');
  L.push('};', '');
  L.push(`const req = ${mod}.request(${q(r.url)}, options, (res) => {`, "  let data = '';", "  res.on('data', (chunk) => (data += chunk));", "  res.on('end', () => console.log(res.statusCode, data));", '});', "req.on('error', console.error);");
  if (r.body !== undefined) L.push(`req.write(${q(r.body)});`);
  L.push('req.end();');
  return L.join('\n');
}

const pyStr = (s: string) => q(s); // string JSON valid sebagai string Python
function genPython(r: CurlRequest): string {
  const L: string[] = [...note(r, '#'), 'import requests', ''];
  const h = headersOf(r, { auth: false, noCT: !!r.form });
  const args: string[] = [pyStr(r.method), `url`];
  L.push(`url = ${pyStr(r.url)}`);
  if (h.length) { L.push(`headers = {\n${h.map(([k, v]) => `    ${pyStr(k)}: ${pyStr(v)},`).join('\n')}\n}`); args.push('headers=headers'); }
  if (r.form) {
    L.push(`files = {\n${r.form.map((f) => (f.file ? `    ${pyStr(f.name)}: (${pyStr(f.filename ?? f.value.split(/[\\/]/).pop() ?? 'file')}, open(${pyStr(f.value)}, "rb")${f.type ? `, ${pyStr(f.type)}` : ''}),` : `    ${pyStr(f.name)}: (None, ${pyStr(f.value)}),`)).join('\n')}\n}`);
    args.push('files=files');
  } else if (r.body !== undefined) { L.push(`data = ${pyStr(r.body)}`); args.push('data=data.encode("utf-8")'); }
  if (r.auth) args.push(`auth=(${pyStr(r.auth.user)}, ${pyStr(r.auth.pass)})`);
  if (r.insecure) args.push('verify=False');
  if (r.follow) args.push('allow_redirects=True');
  L.push('', `response = requests.request(${args.join(', ')})`, 'print(response.status_code)', 'print(response.text)');
  return L.join('\n');
}

const JAVA_RESTRICTED = new Set(['host', 'content-length', 'connection', 'expect', 'upgrade']);
function genJavaHttpClient(r: CurlRequest): string {
  const L: string[] = [...note(r, '        //')].map((x) => x.replace(/^ {8}/, '')),
    out: string[] = [];
  const h = headersOf(r, { noCT: !!r.form });
  const skipped = h.filter(([k]) => JAVA_RESTRICTED.has(k.toLowerCase()));
  out.push('import java.net.URI;', 'import java.net.http.HttpClient;', 'import java.net.http.HttpRequest;', 'import java.net.http.HttpResponse;', '', ...L.map((x) => x.trim()), 'public class Main {', '    public static void main(String[] args) throws Exception {');
  if (r.insecure) out.push('        // Catatan: -k membutuhkan SSLContext kustom yang mempercayai semua sertifikat; tidak dibuat otomatis.');
  if (r.compressed) out.push('        // Catatan: HttpClient tidak mendekompresi gzip otomatis.');
  if (r.form) out.push('        // Catatan: multipart/form-data tidak diterjemahkan; rakit body multipart sendiri atau pakai OkHttp.');
  out.push(`        HttpClient client = HttpClient.newBuilder()${r.follow ? '\n                .followRedirects(HttpClient.Redirect.NORMAL)' : ''}\n                .build();`);
  out.push('        HttpRequest request = HttpRequest.newBuilder()', `                .uri(URI.create(${q(r.url)}))`);
  for (const [k, v] of h) if (!JAVA_RESTRICTED.has(k.toLowerCase())) out.push(`                .header(${q(k)}, ${q(v)})`);
  const body = r.body !== undefined && !r.form ? `HttpRequest.BodyPublishers.ofString(${q(r.body)})` : 'HttpRequest.BodyPublishers.noBody()';
  out.push(`                .method(${q(r.method)}, ${body})`, '                .build();');
  if (skipped.length) out.push(`        // Header dilewati karena dibatasi HttpClient: ${skipped.map(([k]) => k).join(', ')}`);
  out.push('        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());', '        System.out.println(response.statusCode());', '        System.out.println(response.body());', '    }', '}');
  return out.join('\n');
}

function genRestTemplate(r: CurlRequest): string {
  const imp = ['org.springframework.http.*', 'org.springframework.web.client.RestTemplate'];
  const h = headersOf(r, { noCT: !!r.form });
  const L: string[] = [];
  const hdr = (varName: string) => [`HttpHeaders ${varName} = new HttpHeaders();`, ...h.map(([k, v]) => `${varName}.add(${q(k)}, ${q(v)});`)];
  L.push(...note(r, '//'));
  if (r.insecure) L.push('// Catatan: -k membutuhkan RequestFactory dengan SSLContext kustom; tidak dibuat otomatis.');
  L.push('RestTemplate restTemplate = new RestTemplate();', ...hdr('headers'));
  let entity: string;
  if (r.form) {
    imp.push('org.springframework.util.LinkedMultiValueMap', 'org.springframework.util.MultiValueMap');
    L.push('headers.setContentType(MediaType.MULTIPART_FORM_DATA);', 'MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();');
    for (const f of r.form) { if (f.file) { imp.push('org.springframework.core.io.FileSystemResource'); L.push(`body.add(${q(f.name)}, new FileSystemResource(${q(f.value)}));`); } else L.push(`body.add(${q(f.name)}, ${q(f.value)});`); }
    entity = 'new HttpEntity<>(body, headers)';
  } else entity = r.body !== undefined ? `new HttpEntity<>(${q(r.body)}, headers)` : 'new HttpEntity<>(headers)';
  L.push(`HttpEntity<${r.form ? 'MultiValueMap<String, Object>' : r.body !== undefined ? 'String' : 'Void'}> entity = ${entity};`);
  L.push(`ResponseEntity<String> response = restTemplate.exchange(${q(r.url)}, HttpMethod.valueOf(${q(r.method)}), entity, String.class);`, 'System.out.println(response.getStatusCode());', 'System.out.println(response.getBody());');
  return [...[...new Set(imp)].sort().map((i) => `import ${i};`), '', ...L].join('\n');
}

function genWebClient(r: CurlRequest): string {
  const imp = ['java.net.URI', 'org.springframework.http.HttpMethod', 'org.springframework.web.reactive.function.client.WebClient'];
  const h = headersOf(r, { noCT: !!r.form });
  const L: string[] = [...note(r, '//')];
  if (r.insecure) L.push('// Catatan: -k membutuhkan HttpClient Reactor Netty dengan SslContext kustom; tidak dibuat otomatis.');
  let bodyLine = '';
  if (r.form) {
    imp.push('org.springframework.http.client.MultipartBodyBuilder', 'org.springframework.web.reactive.function.BodyInserters');
    L.push('MultipartBodyBuilder parts = new MultipartBodyBuilder();');
    for (const f of r.form) { if (f.file) { imp.push('org.springframework.core.io.FileSystemResource'); L.push(`parts.part(${q(f.name)}, new FileSystemResource(${q(f.value)}));`); } else L.push(`parts.part(${q(f.name)}, ${q(f.value)});`); }
    bodyLine = '\n        .body(BodyInserters.fromMultipartData(parts.build()))';
  } else if (r.body !== undefined) bodyLine = `\n        .bodyValue(${q(r.body)})`;
  L.push('WebClient client = WebClient.create();', `String response = client.method(HttpMethod.valueOf(${q(r.method)}))`, `        .uri(URI.create(${q(r.url)}))`, ...h.map(([k, v]) => `        .header(${q(k)}, ${q(v)})`));
  if (bodyLine) L.push(bodyLine.replace(/^\n/, ''));
  L.push('        .retrieve()', '        .bodyToMono(String.class)', '        .block();', 'System.out.println(response);');
  return [...[...new Set(imp)].sort().map((i) => `import ${i};`), '', ...L].join('\n');
}

function genOkHttp(r: CurlRequest): string {
  const imp = ['okhttp3.OkHttpClient', 'okhttp3.Request', 'okhttp3.Response'];
  const ct = ci(r.headers, 'content-type');
  const h = headersOf(r, { noCT: true });
  const L: string[] = [...note(r, '//')];
  if (r.insecure) L.push('// Catatan: -k membutuhkan OkHttpClient dengan SSLSocketFactory + HostnameVerifier kustom; tidak dibuat otomatis.');
  L.push('OkHttpClient client = new OkHttpClient();');
  let bodyArg = 'null';
  const needsBody = !['GET', 'HEAD'].includes(r.method);
  if (r.form) {
    imp.push('okhttp3.MultipartBody', 'okhttp3.RequestBody', 'okhttp3.MediaType');
    L.push('MultipartBody.Builder multipart = new MultipartBody.Builder().setType(MultipartBody.FORM);');
    for (const f of r.form) {
      if (f.file) { imp.push('java.io.File'); L.push(`multipart.addFormDataPart(${q(f.name)}, ${q(f.filename ?? f.value.split(/[\\/]/).pop() ?? 'file')}, RequestBody.create(new File(${q(f.value)}), MediaType.parse(${q(f.type ?? 'application/octet-stream')})));`); }
      else L.push(`multipart.addFormDataPart(${q(f.name)}, ${q(f.value)});`);
    }
    L.push('RequestBody body = multipart.build();'); bodyArg = 'body';
  } else if (r.body !== undefined) {
    imp.push('okhttp3.MediaType', 'okhttp3.RequestBody');
    L.push(`RequestBody body = RequestBody.create(${q(r.body)}, ${ct ? `MediaType.parse(${q(ct[1])})` : 'null'});`); bodyArg = 'body';
  } else if (needsBody) { imp.push('okhttp3.RequestBody'); L.push('RequestBody body = RequestBody.create(new byte[0]);'); bodyArg = 'body'; }
  L.push('Request request = new Request.Builder()', `        .url(${q(r.url)})`, `        .method(${q(r.method)}, ${bodyArg})`, ...h.map(([k, v]) => `        .addHeader(${q(k)}, ${q(v)})`), '        .build();');
  L.push('try (Response response = client.newCall(request).execute()) {', '    System.out.println(response.code());', '    System.out.println(response.body().string());', '}');
  return [...[...new Set(imp)].sort().map((i) => `import ${i};`), '', ...L].join('\n');
}

function genGo(r: CurlRequest): string {
  const imp = new Set(['fmt', 'io', 'net/http']);
  const h = headersOf(r, { auth: false, noCT: !!r.form });
  const L: string[] = [...note(r, '\t//')];
  let bodyVar = 'nil';
  if (r.form) {
    imp.add('bytes'); imp.add('mime/multipart');
    L.push('\tvar buf bytes.Buffer', '\tw := multipart.NewWriter(&buf)');
    for (const f of r.form) {
      if (f.file) { imp.add('os'); L.push(`\tif f, err := os.Open(${q(f.value)}); err == nil {`, `\t\tfw, _ := w.CreateFormFile(${q(f.name)}, ${q(f.filename ?? f.value.split(/[\\/]/).pop() ?? 'file')})`, '\t\tio.Copy(fw, f)', '\t\tf.Close()', '\t}'); }
      else L.push(`\tw.WriteField(${q(f.name)}, ${q(f.value)})`);
    }
    L.push('\tw.Close()'); bodyVar = '&buf';
  } else if (r.body !== undefined) { imp.add('strings'); L.push(`\tbody := strings.NewReader(${q(r.body)})`); bodyVar = 'body'; }
  L.push(`\treq, err := http.NewRequest(${q(r.method)}, ${q(r.url)}, ${bodyVar})`, '\tif err != nil {', '\t\tpanic(err)', '\t}');
  for (const [k, v] of h) L.push(`\treq.Header.Set(${q(k)}, ${q(v)})`);
  if (r.form) L.push('\treq.Header.Set("Content-Type", w.FormDataContentType())');
  if (r.auth) L.push(`\treq.SetBasicAuth(${q(r.auth.user)}, ${q(r.auth.pass)})`);
  if (r.insecure) { imp.add('crypto/tls'); L.push('\tclient := &http.Client{Transport: &http.Transport{TLSClientConfig: &tls.Config{InsecureSkipVerify: true}}}'); }
  else L.push('\tclient := &http.Client{}');
  L.push('\tresp, err := client.Do(req)', '\tif err != nil {', '\t\tpanic(err)', '\t}', '\tdefer resp.Body.Close()', '\tb, _ := io.ReadAll(resp.Body)', '\tfmt.Println(resp.StatusCode, string(b))');
  const std = [...imp].filter((i) => !i.includes('.')).sort();
  return `package main\n\nimport (\n${std.map((i) => `\t"${i}"`).join('\n')}\n)\n\nfunc main() {\n${L.join('\n')}\n}`;
}

const phpStr = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
function genPhp(r: CurlRequest): string {
  const h = headersOf(r, { auth: false, noCT: !!r.form });
  const L: string[] = ['<?php', ...note(r, '//'), '$ch = curl_init();', 'curl_setopt_array($ch, [', `    CURLOPT_URL => ${phpStr(r.url)},`, '    CURLOPT_RETURNTRANSFER => true,', `    CURLOPT_CUSTOMREQUEST => ${phpStr(r.method)},`];
  if (r.method === 'HEAD') L.push('    CURLOPT_NOBODY => true,');
  if (h.length) L.push(`    CURLOPT_HTTPHEADER => [${h.map(([k, v]) => phpStr(`${k}: ${v}`)).join(', ')}],`);
  if (r.form) L.push(`    CURLOPT_POSTFIELDS => [\n${r.form.map((f) => `        ${phpStr(f.name)} => ${f.file ? `new CURLFile(${phpStr(f.value)}${f.type ? `, ${phpStr(f.type)}` : ''}${f.filename ? `, ${phpStr(f.filename)}` : ''})` : phpStr(f.value)},`).join('\n')}\n    ],`);
  else if (r.body !== undefined) L.push(`    CURLOPT_POSTFIELDS => ${phpStr(r.body)},`);
  if (r.auth) L.push(`    CURLOPT_USERPWD => ${phpStr(`${r.auth.user}:${r.auth.pass}`)},`);
  if (r.insecure) L.push('    CURLOPT_SSL_VERIFYPEER => false,', '    CURLOPT_SSL_VERIFYHOST => 0,');
  if (r.follow) L.push('    CURLOPT_FOLLOWLOCATION => true,');
  L.push(']);', '$response = curl_exec($ch);', 'if ($response === false) {', '    echo curl_error($ch);', '}', 'curl_close($ch);', 'echo $response;');
  return L.join('\n');
}

export function generateCode(r: CurlRequest, t: Target): string {
  switch (t) {
    case 'fetch': return genFetch(r); case 'axios': return genAxios(r); case 'node': return genNode(r); case 'python': return genPython(r);
    case 'java-httpclient': return genJavaHttpClient(r); case 'resttemplate': return genRestTemplate(r); case 'webclient': return genWebClient(r);
    case 'okhttp': return genOkHttp(r); case 'go': return genGo(r); case 'php': return genPhp(r);
  }
}

// ---------- Arah sebaliknya: request -> cURL ----------
export interface CurlForm { method: string; url: string; headers: [string, string][]; body?: string; form?: FormField[]; auth?: { user: string; pass: string }; insecure?: boolean; follow?: boolean; compressed?: boolean }

const bashQ = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const cmdQ = (s: string) => `"${s.replace(/"/g, '\\"')}"`;

export function buildCurl(f: CurlForm, shell: Shell = 'bash'): string {
  if (!f.url.trim()) throw new Error('URL wajib diisi.');
  const Q = shell === 'bash' ? bashQ : cmdQ;
  const cont = shell === 'bash' ? ' \\\n  ' : ' ^\n  ';
  const parts: string[] = [`curl ${Q(f.url.trim())}`];
  const method = (f.method || 'GET').toUpperCase();
  const hasBody = f.body !== undefined && f.body !== '' || !!f.form?.length;
  if (!(method === 'GET' && !hasBody) && !(method === 'POST' && hasBody)) parts.push(`-X ${method}`);
  for (const [k, v] of f.headers) if (k.trim()) parts.push(`-H ${Q(`${k.trim()}: ${v}`)}`);
  if (f.auth?.user) parts.push(`-u ${Q(`${f.auth.user}:${f.auth.pass}`)}`);
  if (f.form?.length) for (const x of f.form) parts.push(`-F ${Q(`${x.name}=${x.file ? '@' : ''}${x.value}${x.type ? `;type=${x.type}` : ''}`)}`);
  else if (f.body) parts.push(`--data-raw ${Q(f.body)}`);
  if (f.compressed) parts.push('--compressed');
  if (f.follow) parts.push('-L');
  if (f.insecure) parts.push('-k');
  return parts.join(cont);
}
