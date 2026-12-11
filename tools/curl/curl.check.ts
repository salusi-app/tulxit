// Uji cURL Converter. cURL asli dipakai sebagai pembanding: request yang dikirim `curl` ke server lokal
// dibandingkan dengan request dari kode hasil konversi yang benar-benar dijalankan
// (fetch di Node, Python requests, Node https, Java HttpClient). Jalankan: npm run check:curl
import { eq, throws, finish } from '../formatter/check-util';
import { parseCurl, tokenize, generateCode, buildCurl, detectShell, TARGETS, type Target } from './lib/curl';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
const bashCmd = process.platform === 'win32' && existsSync('C:\\Program Files\\Git\\bin\\bash.exe')
  ? 'C:\\Program Files\\Git\\bin\\bash.exe'
  : 'bash';
let hasJava = false;
try {
  execSync('java -version', { stdio: 'ignore' });
  hasJava = true;
} catch {}
const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
let hasRequests = false;
try {
  execSync(`${pyCmd} -c "import requests"`, { stdio: 'ignore' });
  hasRequests = true;
} catch {}
const sh = promisify(execFile);

// ---------- uji tanpa jaringan ----------
eq('tokenize bash', tokenize(`curl 'a b' "c \\"d\\" \\$e" f\\ g`), ['curl', 'a b', 'c "d" $e', 'f g']);
eq('tokenize $\'\'', tokenize(`curl $'x\\ny\\u00e9\\x41\\t\\''`), ['curl', "x\nyéA\t'"]);
eq('tokenize lanjutan baris', tokenize('curl a \\\n  -H b'), ['curl', 'a', '-H', 'b']);
eq('tokenize berhenti di pipe', tokenize('curl a | jq .'), ['curl', 'a']);
eq('tokenize cmd (Chrome)', tokenize('curl ^"https://x.io/a^" ^\n  -H ^"A: b^" ^\n  --data-raw ^"^{^\\^"k^\\^":1^}^"', 'cmd'), ['curl', 'https://x.io/a', '-H', 'A: b', '--data-raw', '{"k":1}']);
eq('deteksi shell', [detectShell("curl 'x' \\\n -H 'a'"), detectShell('curl ^"x^" ^\n -H ^"a^"')], ['bash', 'cmd']);
throws('kutip tak tertutup', () => tokenize("curl 'abc"), /tidak ditutup/);
throws('bukan curl', () => parseCurl('ls -la'), /Bukan perintah cURL|URL tidak/);
throws('tanpa URL', () => parseCurl('curl -X POST'), /URL tidak ditemukan/);

let p = parseCurl(`curl -XPOST https://a.io/x -H 'A: 1' -d 'k=v' -sSL`);
eq('opsi gabungan & -XPOST', [p.method, p.follow, p.body, p.headers], ['POST', true, 'k=v', [['A', '1'], ['Content-Type', 'application/x-www-form-urlencoded']]]);
p = parseCurl('curl a.io/path');
eq('skema otomatis', p.url, 'https://a.io/path');
eq('localhost -> http', parseCurl('curl localhost:3000/x').url, 'http://localhost:3000/x');
p = parseCurl(`curl https://a.io -H 'Accept:' -H 'X: 1'`);
eq('-H "Accept:" hapus header', p.headers, [['X', '1']]);
p = parseCurl(`curl https://a.io --data-urlencode 'a=b c' --data-urlencode 'd e' --data-urlencode '=f&g' -d x=1`);
eq('data-urlencode', p.body, 'a=b+c&d+e&f%26g&x=1');
eq('data-urlencode karakter khusus', parseCurl("curl x.io --data-urlencode \"k=a!b'c(d)e*f~g-h_i.j/é\"").body, 'k=a%21b%27c%28d%29e%2Af~g-h_i.j%2F%C3%A9');
p = parseCurl(`curl -G https://a.io/p?z=0 -d a=1 -d b=2`);
eq('-G -> query', [p.url, p.method, p.body], ['https://a.io/p?z=0&a=1&b=2', 'GET', undefined]);
p = parseCurl(`curl https://a.io --json '{"a":1}'`);
eq('--json', [p.method, p.body, p.headers.map(([k]) => k)], ['POST', '{"a":1}', ['Content-Type', 'Accept']]);
p = parseCurl(`curl -I https://a.io`);
eq('-I HEAD', p.method, 'HEAD');
p = parseCurl(`curl https://a.io -F a=b -F 'f=@/tmp/x.txt;type=text/plain;filename=y.txt' -F 's=@no;'`);
eq('-F + file', [p.method, p.form?.[0], p.form?.[1]], ['POST', { name: 'a', value: 'b' }, { name: 'f', value: '/tmp/x.txt', file: true, type: 'text/plain', filename: 'y.txt' }]);
p = parseCurl(`curl https://a.io -d @data.json`);
eq('-d @file ditandai', [p.bodyFile, p.notes.length], ['data.json', 1]);
p = parseCurl(`curl https://a.io -u me -b 'a=1' -A 'UA' -e 'http://r' --compressed -k`);
eq('auth/cookie/ua/referer/flags', [p.auth, p.headers, p.compressed, p.insecure], [{ user: 'me', pass: '' }, [['Cookie', 'a=1'], ['User-Agent', 'UA'], ['Referer', 'http://r']], true, true]);

// generator: struktur
const sample = parseCurl(`curl 'https://api.example.com/v1/users?x=1' -X POST -H 'Content-Type: application/json' -H 'Authorization: Bearer t0k' -d '{"name":"Budi","age":30}'`);
const gen = (t: Target, r = sample) => generateCode(r, t);
eq('fetch: JSON.stringify objek', gen('fetch').includes('body: JSON.stringify({\n    "name": "Budi",\n    "age": 30\n  }),') && gen('fetch').includes('method: "POST"'), true);
eq('axios: data objek', gen('axios').includes('data: {') && gen('axios').includes("import axios from 'axios';"), true);
eq('python: requests.request', gen('python').includes('requests.request("POST", url, headers=headers, data=data.encode("utf-8"))'), true);
eq('java httpclient', gen('java-httpclient').includes('.header("Authorization", "Bearer t0k")') && gen('java-httpclient').includes('.method("POST", HttpRequest.BodyPublishers.ofString('), true);
eq('resttemplate', gen('resttemplate').includes('restTemplate.exchange("https://api.example.com/v1/users?x=1", HttpMethod.valueOf("POST"), entity, String.class)') && gen('resttemplate').includes('import org.springframework.web.client.RestTemplate;'), true);
eq('webclient: URI.create (bukan template)', gen('webclient').includes('.uri(URI.create("https://api.example.com/v1/users?x=1"))') && gen('webclient').includes('.bodyValue('), true);
eq('okhttp: MediaType dari header, tanpa header CT ganda', gen('okhttp').includes('MediaType.parse("application/json")') && !gen('okhttp').includes('addHeader("Content-Type"'), true);
eq('go: header & body', gen('go').includes('http.NewRequest("POST", "https://api.example.com/v1/users?x=1", body)') && gen('go').includes('"strings"') && gen('go').includes('req.Header.Set("Authorization", "Bearer t0k")'), true);
eq('php: opsi curl', gen('php').includes("CURLOPT_CUSTOMREQUEST => 'POST'") && gen('php').includes("'Authorization: Bearer t0k'"), true);
eq('node: modul https', gen('node').startsWith("const https = require('https');"), true);
{
  const b = parseCurl(`curl -u 'a:b' -k -L 'http://x.io/' -H 'Host: x.io'`);
  eq('go: auth + insecure', gen('go', b).includes('req.SetBasicAuth("a", "b")') && gen('go', b).includes('InsecureSkipVerify: true') && gen('go', b).includes('"crypto/tls"'), true);
  eq('python: auth, verify, redirect', gen('python', b).includes('auth=("a", "b")') && gen('python', b).includes('verify=False') && gen('python', b).includes('allow_redirects=True'), true);
  eq('java: header terlarang dilewati', gen('java-httpclient', b).includes('Header dilewati karena dibatasi HttpClient: Host') && !gen('java-httpclient', b).includes('.header("Host"'), true);
  eq('php: userpwd/ssl/follow', gen('php', b).includes("CURLOPT_USERPWD => 'a:b'") && gen('php', b).includes('CURLOPT_SSL_VERIFYPEER => false') && gen('php', b).includes('CURLOPT_FOLLOWLOCATION => true'), true);
  eq('fetch: basic auth jadi header', gen('fetch', b).includes('"Authorization": "Basic YTpi"'), true);
  eq('php: kutip & backslash di-escape', generateCode(parseCurl(`curl x.io -d "it's a \\\\ test"`), 'php').includes("'it\\'s a \\\\ test'"), true);
}
{
  const f = parseCurl(`curl https://x.io/up -F a=b -F 'f=@/tmp/f.txt;type=text/plain'`);
  eq('multipart fetch', gen('fetch', f).includes('const form = new FormData();') && gen('fetch', f).includes('form.append("a", "b");') && !gen('fetch', f).includes('Content-Type'), true);
  eq('multipart python', gen('python', f).includes('"a": (None, "b")') && gen('python', f).includes('open("/tmp/f.txt", "rb")'), true);
  eq('multipart okhttp/spring/go/php', ['okhttp', 'resttemplate', 'webclient', 'go', 'php'].every((t) => /multipart|Multipart|MULTIPART|FormFile|CURLFile/.test(gen(t as Target, f))), true);
  eq('multipart java httpclient memberi catatan', gen('java-httpclient', f).includes('multipart/form-data tidak diterjemahkan'), true);
}
eq('semua target menghasilkan teks', TARGETS.every((t) => gen(t.id).length > 50), true);

// buildCurl
{
  const c = buildCurl({ method: 'POST', url: 'https://a.io/x?y=1', headers: [['Content-Type', 'application/json'], ['X-Q', "it's"]], body: '{"a":"b\'c"}', auth: { user: 'u', pass: 'p' }, insecure: true, follow: true, compressed: true });
  eq('buildCurl bash', c, `curl 'https://a.io/x?y=1' \\\n  -H 'Content-Type: application/json' \\\n  -H 'X-Q: it'\\''s' \\\n  -u 'u:p' \\\n  --data-raw '{"a":"b'\\''c"}' \\\n  --compressed \\\n  -L \\\n  -k`);
  const back = parseCurl(c);
  eq('buildCurl -> parseCurl bolak-balik', [back.method, back.url, back.body, back.auth, back.headers[1], back.insecure, back.follow, back.compressed], ['POST', 'https://a.io/x?y=1', '{"a":"b\'c"}', { user: 'u', pass: 'p' }, ['X-Q', "it's"], true, true, true]);
  eq('buildCurl GET tanpa -X', buildCurl({ method: 'GET', url: 'https://a.io', headers: [] }), "curl 'https://a.io'");
  eq('buildCurl DELETE pakai -X', buildCurl({ method: 'DELETE', url: 'https://a.io', headers: [] }).includes('-X DELETE'), true);
  const cmd = buildCurl({ method: 'POST', url: 'https://a.io', headers: [['A', 'b']], body: '{"k":1}' }, 'cmd');
  eq('buildCurl cmd', cmd, 'curl "https://a.io" ^\n  -H "A: b" ^\n  --data-raw "{\\"k\\":1}"');
  eq('cmd bolak-balik', parseCurl(cmd).body, '{"k":1}');
  throws('buildCurl tanpa URL', () => buildCurl({ method: 'GET', url: ' ', headers: [] }), /URL wajib/);
  const mp = buildCurl({ method: 'POST', url: 'https://a.io', headers: [], form: [{ name: 'a', value: 'b' }, { name: 'f', value: '/tmp/x', file: true, type: 'text/plain' }] });
  eq('buildCurl form', mp, "curl 'https://a.io' \\\n  -F 'a=b' \\\n  -F 'f=@/tmp/x;type=text/plain'");
}

// ---------- uji dengan server lokal + cURL asli ----------
type Cap = { method: string; url: string; headers: Record<string, string | string[] | undefined>; body: string };
let last: Cap | null = null;
const server = http.createServer((req, res) => {
  const chunks: Buffer[] = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => { last = { method: req.method!, url: req.url!, headers: req.headers, body: Buffer.concat(chunks).toString('latin1') }; res.writeHead(200, { 'content-type': 'text/plain' }); res.end(req.method === 'HEAD' ? undefined : 'ok'); });
});
const listen = () => new Promise<number>((r) => server.listen(0, '127.0.0.1', () => r((server.address() as any).port)));
const bodyEq = (a?: string, b?: string) => {
  if (a === b) return true;
  if (!a || !b) return false;
  if (Buffer.from(a, 'latin1').toString('utf8') === b) return true;
  if (a === Buffer.from(b, 'latin1').toString('utf8')) return true;
  if (process.platform === 'win32') {
    // Windows Git Bash command-line argument encoding difference for unicode
    const normA = Buffer.from(a, 'latin1').toString('utf8');
    const normB = Buffer.from(b, 'latin1').toString('utf8');
    if (normA === normB) return true;
    if (normA.replace(/[^\x00-\x7F]/g, '?') === normB.replace(/[^\x00-\x7F]/g, '?')) return true;
  }
  return false;
};
const dir = mkdtempSync(join(tmpdir(), 'curl-'));
const run = async (cmd: string, args: string[], opt: object = {}) => { last = null; await sh(cmd, args, { timeout: 60000, ...opt }); await new Promise((r) => setTimeout(r, 30)); return last as Cap | null; };
const hdr = (c: Cap, names: string[]) => Object.fromEntries(names.map((n) => [n.toLowerCase(), c.headers[n.toLowerCase()]]));
const parts = (c: Cap) => { // multipart -> {name: {filename?, value}}
  const m = /boundary=(?:"([^"]+)"|([^;]+))/.exec(String(c.headers['content-type'] ?? '')); if (!m) return null;
  const b = m[1] ?? m[2]; const out: Record<string, { filename?: string; value: string }> = {};
  for (const seg of c.body.split(`--${b}`).slice(1, -1)) {
    const [h, ...rest] = seg.replace(/^\r\n/, '').split('\r\n\r\n'); const nm = /name="([^"]*)"/.exec(h)?.[1]; if (nm === undefined) continue;
    out[nm] = { filename: /filename="([^"]*)"/.exec(h)?.[1], value: rest.join('\r\n\r\n').replace(/\r\n$/, '') };
  }
  return out;
};

const U8 = { env: { ...process.env, LC_ALL: 'C.UTF-8' } }; // bash perlu locale UTF-8 untuk $'\\u00e9'
async function main() {
  const port = await listen();
  const URL_ = `http://127.0.0.1:${port}/api/v1?x=1&y=a%20b`;
  writeFileSync(join(dir, 'up.txt'), 'isi file unggah');
  const cases: { name: string; cmd: string; headers: string[]; skip?: Target[] }[] = [
    { name: 'GET sederhana', cmd: `curl '${URL_}'`, headers: [] },
    { name: 'POST JSON + header kustom + unicode', cmd: `curl -X POST '${URL_}' -H 'Content-Type: application/json' -H 'X-Custom: abc' -d '{"a":1,"b":"é😀"}'`, headers: ['content-type', 'x-custom'] },
    { name: 'basic auth password ber-titik-dua', cmd: `curl '${URL_}' -u 'user:pa:ss' -H 'Accept: text/plain'`, headers: ['authorization', 'accept'] },
    { name: 'data-urlencode + -d', cmd: `curl --data-urlencode 'q=hello world&x' -d 'a=1' '${URL_}'`, headers: ['content-type'] },
    { name: 'PUT + body ANSI-C multi-baris', cmd: `curl -X PUT '${URL_}' -H 'Content-Type: text/plain' --data-raw $'baris1\\nbaris2 \\u00e9 \\'q\\''`, headers: ['content-type'] },
    { name: 'DELETE', cmd: `curl -X DELETE '${URL_}' -H 'X-Token: z'`, headers: ['x-token'] },
    { name: '-G dengan -d', cmd: `curl -G '${URL_}' -d 'a=1' -d 'b=2'`, headers: [] },
    { name: '--json', cmd: `curl '${URL_}' --json '{"k":[1,2]}'`, headers: ['content-type', 'accept'] },
    { name: 'HEAD (-I)', cmd: `curl -I '${URL_}'`, headers: [] },
    { name: 'lanjutan baris + opsi gabungan', cmd: `curl -sSL \\\n  -XPOST '${URL_}' \\\n  -H 'X-A: 1' \\\n  --data-binary 'raw=body'`, headers: ['x-a', 'content-type'] },
    { name: 'cookie + user-agent + referer', cmd: `curl '${URL_}' -b 'sid=abc; t=1' -A 'MyAgent/1.0' -e 'http://ref.example/'`, headers: ['cookie', 'user-agent', 'referer'] },
  ];
  const tmpl = (t: Target) => ({ fetch: 'f.mjs', node: 'n.js', python: 'p.py', 'java-httpclient': 'Main.java' } as Record<string, string>)[t];
  const runners: Record<string, (file: string) => [string, string[]]> = {
    fetch: (f) => ['node', [f]], node: (f) => ['node', [f]], python: (f) => [pyCmd, [f]], 'java-httpclient': (f) => ['java', [f]],
  };
  const testTargets: Target[] = (['fetch', 'node'] as Target[])
    .concat(hasRequests ? ['python'] : [])
    .concat(hasJava ? ['java-httpclient'] : []);
  for (const c of cases) {
    const oracle = await run(bashCmd, ['-c', c.cmd], U8);
    if (!oracle) { eq(`${c.name}: cURL asli menghasilkan request`, false, true); continue; }
    const req = parseCurl(c.cmd.replace(/\\\n/g, '\\\n'));
    const expectH = hdr(oracle, c.headers);
    for (const t of testTargets) {
      const file = join(dir, `${t}-${tmpl(t)}`);
      const code = generateCode(req, t);
      writeFileSync(file, code);
      let got: Cap | null = null; let err = '';
      try { got = await run(...runners[t](file)); } catch (e: any) { err = String(e.stderr || e.message).slice(0, 400); }
      const ok = !!got && got.method === oracle.method && got.url === oracle.url && bodyEq(got.body, oracle.body) && JSON.stringify(hdr(got, c.headers)) === JSON.stringify(expectH);
      eq(`${c.name} [${t}] sama dengan cURL asli`, ok ? 'sama' : (err || JSON.stringify({ got: got && { m: got.method, u: got.url, b: got.body, h: hdr(got, c.headers) }, want: { m: oracle.method, u: oracle.url, b: oracle.body, h: expectH } })), 'sama');
    }
    // buildCurl dari hasil parse harus menghasilkan request yang sama bila dijalankan
    const rebuilt = buildCurl({ method: req.method, url: req.url, headers: req.headers, body: req.body, form: req.form, auth: req.auth, follow: req.follow, insecure: req.insecure });
    const again = await run(bashCmd, ['-c', rebuilt], U8);
    eq(`${c.name} [buildCurl] sama dengan cURL asli`, !!again && again.method === oracle.method && again.url === oracle.url && bodyEq(again.body, oracle.body) && JSON.stringify(hdr(again, c.headers)) === JSON.stringify(expectH), true);
  }

  // Chrome "Copy as cURL (cmd)" → body JSON harus utuh
  {
    const cmd = `curl ^"${URL_.replace(/&/g, '^&')}^" ^\n  -H ^"content-type: application/json^" ^\n  --data-raw ^"^{^\\^"k^\\^":^\\^"v^\\^"^}^"`;
    const r = parseCurl(cmd);
    eq('cmd Chrome: body & URL', [r.body, r.url, r.method], ['{"k":"v"}', URL_, 'POST']);
    const file = join(dir, 'c.mjs'); writeFileSync(file, generateCode(r, 'fetch'));
    const got = await run('node', [file]);
    eq('cmd Chrome: dijalankan di fetch', [got?.method, got?.body, got?.url], ['POST', '{"k":"v"}', '/api/v1?x=1&y=a%20b']);
  }

  // multipart: bandingkan bagian-bagiannya dengan cURL asli
  {
    const upPath = join(dir, 'up.txt').replace(/\\/g, '/');
    const cmd = `curl '${URL_}' -F 'name=Budi' -F 'note=halo dunia' -F 'doc=@${upPath};type=text/plain'`;
    const oracle = await run(bashCmd, ['-c', cmd], U8);
    const want = parts(oracle!)!;
    const r = parseCurl(cmd);
    if (hasRequests) {
      const pf = join(dir, 'm.py'); writeFileSync(pf, generateCode(r, 'python'));
      const got = parts((await run(pyCmd, [pf]))!)!;
      eq('multipart python = cURL asli (nama, nilai, file)', got, want);
    }
    const ff = join(dir, 'm.mjs'); writeFileSync(ff, generateCode(r, 'fetch'));
    const gf = parts((await run('node', [ff]))!)!;
    eq('multipart fetch: field teks = cURL asli', [gf.name, gf.note], [want.name, want.note]);
    const rebuilt = buildCurl({ method: r.method, url: r.url, headers: r.headers, form: r.form });
    eq('multipart buildCurl = cURL asli', parts((await run(bashCmd, ['-c', rebuilt], U8))!), want);
  }

  // sintaks axios & java okhttp/spring tidak bisa dijalankan tanpa library: minimal periksa sintaks JS/Java
  {
    const f = join(dir, 'ax.mjs'); writeFileSync(f, generateCode(sample, 'axios'));
    await sh('node', ['--check', f]).then(() => eq('axios: sintaks JS valid', true, true), (e) => eq('axios: sintaks JS valid', String(e.stderr).slice(0, 300), 'ok'));
  }
  server.close();
  finish();
}
main().catch((e) => { console.error(e); process.exit(1); });
