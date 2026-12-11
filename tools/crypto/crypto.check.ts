// Uji logika Crypto terhadap Node (OpenSSL). Jalankan: npm run check:crypto
import { createHash, createHmac, createCipheriv, createDecipheriv, scryptSync, pbkdf2Sync } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync as rf, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pbkdf2, scrypt, evpBytesToKey } from './lib/kdf';
import { symmetric, opensslEnc } from './lib/symmetric';
import * as A from './lib/asym';
import { jwtDecode, jwtSign, jwtVerify, jwtTimes } from './lib/jwt';
import { createVerify, createSign, createPublicKey, createPrivateKey, verify as nverify, sign as nsign, diffieHellman } from 'node:crypto';
import { hashAlgos, hmac, getHash } from './lib/hashes';
import { encodings } from './lib/encoding';
import { utf8, toHex, fromHex } from './lib/bytes';
import { readFileSync } from 'node:fs';
import { AES, Blowfish, ecb, cbc, ctr } from './lib/blockciphers';
import { chacha20poly1305Encrypt, chacha20poly1305Decrypt, rc4 } from './lib/stream';

let fail = 0;
export const eq = (n: string, a: unknown, b: unknown) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) fail++;
  console.log(ok ? 'PASS' : 'FAIL', n, ok ? '' : `\n   got ${JSON.stringify(a)}\n   exp ${JSON.stringify(b)}`);
};
export const done = () => { console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus'); if (fail) process.exit(1); };

export async function hashTests() {
  const samples = ['', 'abc', 'The quick brown fox jumps over the lazy dog', 'x'.repeat(200), 'y'.repeat(1000)];
  const node: Record<string, string> = { md5: 'md5', sha1: 'sha1', sha256: 'sha256', sha384: 'sha384', sha512: 'sha512', 'sha3-224': 'sha3-224', 'sha3-256': 'sha3-256', 'sha3-384': 'sha3-384', 'sha3-512': 'sha3-512', ripemd160: 'ripemd160', 'blake2b-512': 'blake2b512' };
  for (const a of hashAlgos) {
    if (!node[a.id]) continue;
    for (const s of samples) {
      let exp: string;
      try { exp = createHash(node[a.id]).update(s).digest('hex'); } catch { exp = ''; }
      const got = toHex(await a.fn(utf8(s)));
      if (!exp) { console.log('SKIP', a.id, '(tidak ada di OpenSSL lokal)'); break; }
      eq(`hash ${a.id} len=${s.length}`, got, exp);
    }
    if (a.hmac) {
      try {
        const exp = createHmac(node[a.id], 'kunci-rahasia-' + 'k'.repeat(a.block)).update('pesan').digest('hex');
        eq(`hmac ${a.id} (kunci > blok)`, toHex(await hmac(a, utf8('kunci-rahasia-' + 'k'.repeat(a.block)), utf8('pesan'))), exp);
        const exp2 = createHmac(node[a.id], 'kunci').update('pesan').digest('hex');
        eq(`hmac ${a.id}`, toHex(await hmac(a, utf8('kunci'), utf8('pesan'))), exp2);
      } catch { console.log('SKIP hmac', a.id); }
    }
  }
  // Verifikasi HMAC: MAC yang sama cocok, MAC yang diubah satu karakter tidak cocok
  {
    const mac = toHex(await hmac(getHash('sha256'), utf8('kunci'), utf8('pesan')));
    const ref = createHmac('sha256', 'kunci').update('pesan').digest('hex');
    eq('hmac verify cocok', String(mac === ref), 'true');
    eq('hmac verify beda', String(mac === ref.replace(/^./, ref[0] === '0' ? '1' : '0')), 'false');
  }
  eq('blake2b-256 abc', toHex(await getHash('blake2b-256').fn(utf8('abc'))), createHash('blake2b512').update('abc').digest('hex').slice(0, 0) || 'bddd813c634239723171ef3fee98579b94964e3bb1cb3e427262c8c068d52319');
  eq('ripemd160 ""', toHex(await getHash('ripemd160').fn(utf8(''))), '9c1185a5c5e9fc54612808977ee8f548b2258d31');
  eq('ripemd160 abc', toHex(await getHash('ripemd160').fn(utf8('abc'))), '8eb208f7e05d987a9b044a8e98c6b087f15a0bfc');
  eq('crc32 123456789', toHex(await getHash('crc32').fn(utf8('123456789'))), 'cbf43926');
}

export function encodingTests() {
  const by = Object.fromEntries(encodings.map((e) => [e.id, e]));
  const s = 'Halo, dunia! ✓ <b>"x"</b> & 日本';
  for (const e of encodings) if (e.id !== 'morse') eq(`roundtrip ${e.id}`, e.decode(e.encode(s)), s);
  eq('base64', by.base64.encode('hello'), 'aGVsbG8=');
  eq('base64url tanpa padding', by.base64url.encode('subjects?_d'), 'c3ViamVjdHM_X2Q');
  eq('base32 RFC4648 foobar', by.base32.encode('foobar'), 'MZXW6YTBOI======');
  eq('base32 foob', by.base32.encode('foob'), 'MZXW6YQ=');
  eq('hex', by.hex.encode('AB'), '4142');
  eq('binary', by.binary.encode('A'), '01000001');
  eq('rot13', by.rot13.encode('Hello'), 'Uryyb');
  eq('morse sos', by.morse.encode('SOS'), '... --- ...');
  eq('morse rt', by.morse.decode(by.morse.encode('Halo dunia 123')), 'HALO DUNIA 123');
  eq('html', by.html.encode('<a href="x">é</a>'), '&lt;a href=&quot;x&quot;&gt;&#xE9;&lt;/a&gt;');
  eq('html dec', by.html.decode('&lt;p&gt;&amp;&#65;&#x42;&nbsp;'), '<p>&AB\u00a0');
}

export function cipherTests() {
  const V = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url), 'utf8')) as Record<string, Record<string, string>>;
  const h = (x: string) => fromHex(x);
  for (const kl of [16, 24, 32]) {
    const a = new AES(h(V[`aes-ecb-${kl}`].key));
    eq(`aes-ecb-${kl}`, toHex(ecb(a, 'encrypt', h(V[`aes-ecb-${kl}`].pt), 'pkcs7')), V[`aes-ecb-${kl}`].ct);
    eq(`aes-ecb-${kl} dec`, toHex(ecb(a, 'decrypt', h(V[`aes-ecb-${kl}`].ct), 'pkcs7')), V[`aes-ecb-${kl}`].pt);
    const c = V[`aes-cbc-${kl}`];
    eq(`aes-cbc-${kl}`, toHex(cbc(a, 'encrypt', h(c.iv), h(c.pt), 'pkcs7')), c.ct);
    eq(`aes-cbc-${kl} dec`, toHex(cbc(a, 'decrypt', h(c.iv), h(c.ct), 'pkcs7')), c.pt);
    const t = V[`aes-ctr-${kl}`];
    eq(`aes-ctr-${kl}`, toHex(ctr(a, h(t.iv), h(t.pt))), t.ct);
  }
  const cc = V['aes-ctr-carry'];
  eq('aes-ctr carry', toHex(ctr(new AES(h(cc.key)), h(cc.iv), h(cc.pt))), cc.ct);
  for (const kl of [4, 16, 56]) {
    const e = V[`bf-ecb-${kl}`], b = new Blowfish(h(e.key));
    eq(`bf-ecb-${kl}`, toHex(ecb(b, 'encrypt', h(e.pt), 'none')), e.ct);
    eq(`bf-ecb-${kl} dec`, toHex(ecb(b, 'decrypt', h(e.ct), 'none')), e.pt);
    const c = V[`bf-cbc-${kl}`];
    eq(`bf-cbc-${kl}`, toHex(cbc(b, 'encrypt', h(c.iv), h(c.pt), 'none')), c.ct);
  }
  eq('rc4', toHex(rc4(h(V.rc4.key), h(V.rc4.pt))), V.rc4.ct);
  for (const k of ['chacha', 'chacha-empty']) {
    const v = V[k];
    eq(k, toHex(chacha20poly1305Encrypt(h(v.key), h(v.nonce), h(v.pt), h(v.aad))), v.ct);
    eq(`${k} dec`, toHex(chacha20poly1305Decrypt(h(v.key), h(v.nonce), h(v.ct), h(v.aad))), v.pt);
  }
  try { const v = V.chacha; const bad = h(v.ct); bad[0] ^= 1; chacha20poly1305Decrypt(h(v.key), h(v.nonce), bad, h(v.aad)); eq('chacha tamper', 'tidak error', 'error'); } catch { eq('chacha tamper', 'error', 'error'); }
  try { ecb(new AES(h(V['aes-ecb-16'].key)), 'decrypt', h(V['aes-ecb-16'].ct).map((b, i) => (i === 79 ? b ^ 0xff : b)), 'pkcs7'); eq('padding salah', 'tidak error', 'error'); } catch { eq('padding salah', 'error', 'error'); }
}

export async function kdfTests() {
  const pw = utf8('password'), salt = utf8('NaCl');
  eq('pbkdf2 sha256', toHex(await pbkdf2(pw, salt, 1000, 'SHA-256', 40)), pbkdf2Sync('password', 'NaCl', 1000, 40, 'sha256').toString('hex'));
  eq('pbkdf2 sha1', toHex(await pbkdf2(pw, salt, 77, 'SHA-1', 20)), pbkdf2Sync('password', 'NaCl', 77, 20, 'sha1').toString('hex'));
  for (const [N, r, p] of [[16, 1, 1], [1024, 8, 16], [16384, 8, 1], [256, 4, 2]]) {
    eq(`scrypt N=${N} r=${r} p=${p}`, toHex(await scrypt(pw, salt, N, r, p, 64)), scryptSync('password', 'NaCl', 64, { N, r, p, maxmem: 512 * 1024 * 1024 }).toString('hex'));
  }
  eq('scrypt RFC7914', toHex(await scrypt(pw, salt, 1024, 8, 16, 64)), 'fdbabe1c9d3472007856e7190d01e9fe7c6ad7cbc8237830e77376634b3731622eaf30d92e22a3886ff109279d9830dac727afb94a83ee6d8360cbdfa2cc0640');
  const { key, iv } = evpBytesToKey(utf8('secret'), fromHex('0102030405060708'), 32, 16);
  const evpRef = execFileSync('openssl', ['enc', '-aes-256-cbc', '-md', 'md5', '-pass', 'pass:secret', '-S', '0102030405060708', '-P'], { stdio: ['pipe', 'pipe', 'ignore'] }).toString();
  eq('evp key', toHex(key), evpRef.match(/key *=(\w+)/)![1].toLowerCase());
  eq('evp iv', toHex(iv), evpRef.match(/iv *=(\w+)/)![1].toLowerCase());
}

export async function symTests() {
  const key = fromHex('000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'), nonce = fromHex('a0a1a2a3a4a5a6a7a8a9aaab');
  const pt = utf8('Pesan rahasia untuk uji GCM, panjangnya bukan kelipatan blok.');
  const aad = utf8('aad-1');
  const r = await symmetric({ cipher: 'aes-gcm', op: 'encrypt', key, iv: nonce, data: pt, aad });
  const c = createCipheriv('aes-256-gcm', key, nonce); c.setAAD(Buffer.from(aad));
  const exp = Buffer.concat([c.update(pt), c.final(), c.getAuthTag()]);
  eq('gcm vs node', toHex(r.out), exp.toString('hex'));
  const back = await symmetric({ cipher: 'aes-gcm', op: 'decrypt', key, iv: nonce, data: fromHex(exp.toString('hex')), aad });
  eq('gcm dec', new TextDecoder().decode(back.out), new TextDecoder().decode(pt));
  const pre = await symmetric({ cipher: 'aes-gcm', op: 'encrypt', key, data: pt, prefixIv: true });
  const pre2 = await symmetric({ cipher: 'aes-gcm', op: 'decrypt', key, data: pre.out, prefixIv: true });
  eq('gcm prefix iv roundtrip', new TextDecoder().decode(pre2.out), new TextDecoder().decode(pt));
  try { await symmetric({ cipher: 'aes-gcm', op: 'decrypt', key, iv: nonce, data: fromHex(exp.toString('hex')), aad: utf8('salah') }); eq('gcm aad salah', 'tidak error', 'error'); } catch { eq('gcm aad salah', 'error', 'error'); }
  for (const cipher of ['aes-cbc', 'aes-ctr', 'aes-ecb', 'chacha20-poly1305', 'blowfish-cbc', 'blowfish-ecb', 'rc4'] as const) {
    const k = cipher.startsWith('aes') || cipher.startsWith('chacha') ? key : key.slice(0, 16);
    const e = await symmetric({ cipher, op: 'encrypt', key: k, data: pt, prefixIv: true });
    const d = await symmetric({ cipher, op: 'decrypt', key: k, data: e.out, prefixIv: true });
    eq(`roundtrip ${cipher}`, new TextDecoder().decode(d.out), new TextDecoder().decode(pt));
  }
  // Java/OpenSSL: AES-256-CBC raw key+IV, PKCS7
  const iv16 = fromHex('0f0e0d0c0b0a09080706050403020100');
  const cbcOut = (await symmetric({ cipher: 'aes-cbc', op: 'encrypt', key, iv: iv16, data: pt })).out;
  const dc = createDecipheriv('aes-256-cbc', key, iv16);
  eq('cbc dibuka node', Buffer.concat([dc.update(cbcOut), dc.final()]).toString(), new TextDecoder().decode(pt));
  // OpenSSL CLI
  const dir = mkdtempSync(join(tmpdir(), 'pal-'));
  const plainFile = join(dir, 'p.txt'); writeFileSync(plainFile, pt);
  for (const mode of ['cbc', 'ctr', 'ecb'] as const) for (const kdf of ['md5', 'pbkdf2'] as const) for (const bits of [128, 256] as const) {
    const args = ['enc', `-aes-${bits}-${mode}`, '-pass', 'pass:rahasia', '-S', '1122334455667788', '-in', plainFile, ...(kdf === 'pbkdf2' ? ['-pbkdf2', '-iter', '1234', '-md', 'sha256'] : ['-md', 'md5'])];
    // `-S` membuat OpenSSL tidak menulis header, jadi header ditambahkan manual untuk perbandingan.
    const ref = new Uint8Array(Buffer.concat([Buffer.from('Salted__'), Buffer.from('1122334455667788', 'hex'), execFileSync('openssl', args, { stdio: ['pipe', 'pipe', 'ignore'] })]));
    const mine = await opensslEnc({ op: 'encrypt', bits, mode, pass: utf8('rahasia'), data: pt, kdf, iter: 1234, salt: fromHex('1122334455667788') });
    eq(`openssl enc ${bits}-${mode} ${kdf}`, toHex(mine), toHex(ref));
    const plain = await opensslEnc({ op: 'decrypt', bits, mode, pass: utf8('rahasia'), data: ref, kdf, iter: 1234 });
    eq(`openssl dec ${bits}-${mode} ${kdf}`, new TextDecoder().decode(plain), new TextDecoder().decode(pt));
  }
}

export async function asymTests() {
  const msg = utf8('pesan untuk ditandatangani');
  // RSA-OAEP
  const rsa = await A.generateKeyPair({ kind: 'rsa-oaep', modulus: 2048, hash: 'SHA-256' });
  const ct = await A.rsaOaep('encrypt', rsa.publicPem, 'SHA-256', msg);
  eq('rsa-oaep roundtrip', new TextDecoder().decode(await A.rsaOaep('decrypt', rsa.privatePem, 'SHA-256', ct)), 'pesan untuk ditandatangani');
  const { privateDecrypt, constants } = await import('node:crypto');
  eq('rsa-oaep dibuka node', privateDecrypt({ key: rsa.privatePem, oaepHash: 'sha256', padding: constants.RSA_PKCS1_OAEP_PADDING }, ct).toString(), 'pesan untuk ditandatangani');
  eq('rsa-oaep jwk', new TextDecoder().decode(await A.rsaOaep('decrypt', rsa.privateJwk, 'SHA-256', await A.rsaOaep('encrypt', rsa.publicJwk, 'SHA-256', msg))), 'pesan untuk ditandatangani');
  try { await A.rsaOaep('encrypt', rsa.publicPem, 'SHA-256', new Uint8Array(300)); eq('rsa terlalu panjang', 'tidak error', 'error'); } catch { eq('rsa terlalu panjang', 'error', 'error'); }
  try { await A.rsaOaep('encrypt', rsa.privatePem, 'SHA-256', msg); eq('pem salah jenis', 'tidak error', 'error'); } catch (e) { eq('pem salah jenis', /publik/.test(String(e)), true); }
  // RSA-PSS
  const pss = await A.generateKeyPair({ kind: 'rsa-pss', hash: 'SHA-256' });
  const ps = await A.sign({ kind: 'rsa-pss', hash: 'SHA-256', saltLength: 32 }, pss.privatePem, msg);
  eq('rsa-pss verify', await A.verify({ kind: 'rsa-pss', hash: 'SHA-256', saltLength: 32 }, pss.publicPem, msg, ps), true);
  eq('rsa-pss node verify', nverify('sha256', msg, { key: pss.publicPem, padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 }, ps), true);
  eq('rsa-pss tamper', await A.verify({ kind: 'rsa-pss', hash: 'SHA-256', saltLength: 32 }, pss.publicPem, utf8('lain'), ps), false);
  // ECDSA raw & DER
  for (const curve of ['P-256', 'P-384', 'P-521'] as const) {
    const hash: A.ShaName = curve === 'P-256' ? 'SHA-256' : curve === 'P-384' ? 'SHA-384' : 'SHA-512';
    const ec = await A.generateKeyPair({ kind: 'ecdsa', curve, hash });
    for (const fmt of ['raw', 'der'] as const) {
      const o = { kind: 'ecdsa' as const, curve, hash, sigFormat: fmt };
      const sg = await A.sign(o, ec.privatePem, msg);
      eq(`ecdsa ${curve} ${fmt} roundtrip`, await A.verify(o, ec.publicPem, msg, sg), true);
      eq(`ecdsa ${curve} ${fmt} node`, nverify(hash.replace('-', '').toLowerCase(), msg, { key: ec.publicPem, dsaEncoding: fmt === 'der' ? 'der' : 'ieee-p1363' }, sg), true);
    }
    const nodeSig = nsign(hash.replace('-', '').toLowerCase(), msg, { key: ec.privatePem, dsaEncoding: 'der' });
    eq(`ecdsa ${curve} tanda tangan node (DER) diverifikasi`, await A.verify({ kind: 'ecdsa', curve, hash, sigFormat: 'der' }, ec.publicPem, msg, new Uint8Array(nodeSig)), true);
  }
  // Ed25519
  const ed = await A.generateKeyPair({ kind: 'ed25519' });
  const es = await A.sign({ kind: 'ed25519' }, ed.privatePem, msg);
  eq('ed25519 verify', await A.verify({ kind: 'ed25519' }, ed.publicPem, msg, es), true);
  eq('ed25519 node verify', nverify(null, msg, ed.publicPem, es), true);
  eq('ed25519 jwk', await A.verify({ kind: 'ed25519' }, ed.publicJwk, msg, es), true);
  // ECDH
  const a = await A.generateKeyPair({ kind: 'ecdh', curve: 'P-256' }), b = await A.generateKeyPair({ kind: 'ecdh', curve: 'P-256' });
  const s1 = await A.ecdhDerive(a.privatePem, b.publicPem, 'P-256'), s2 = await A.ecdhDerive(b.privatePem, a.publicPem, 'P-256');
  eq('ecdh simetris', s1, s2);
  eq('ecdh node', diffieHellman({ privateKey: createPrivateKey(a.privatePem), publicKey: createPublicKey(b.publicPem) }).toString('hex'), s1);
}

export async function jwtTests() {
  const tok = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
  const d = jwtDecode(tok);
  eq('jwt decode', [d.header.alg, d.payload.name, d.payload.iat], ['HS256', 'John Doe', 1516239022]);
  eq('jwt verify benar', (await jwtVerify(tok, 'your-256-bit-secret', 'text')).valid, true);
  eq('jwt verify salah', (await jwtVerify(tok, 'bukan-secret', 'text')).valid, false);
  eq('jwt sign = contoh jwt.io', await jwtSign('HS256', '{"sub":"1234567890","name":"John Doe","iat":1516239022}', 'your-256-bit-secret', 'text'), tok);
  for (const alg of ['HS384', 'HS512'] as const) { const t = await jwtSign(alg, '{"a":1}', 'rahasia', 'text'); eq(`jwt ${alg}`, (await jwtVerify(t, 'rahasia', 'text')).valid, true); }
  const rs = await A.generateKeyPair({ kind: 'rsa-pss', hash: 'SHA-256' });
  const rk = await A.generateKeyPair({ kind: 'rsa-oaep' });
  void rk;
  const pairs: [any, any, any][] = [['PS256', { kind: 'rsa-pss', hash: 'SHA-256' }, rs], ['ES256', { kind: 'ecdsa', curve: 'P-256' }, null], ['ES384', { kind: 'ecdsa', curve: 'P-384' }, null], ['ES512', { kind: 'ecdsa', curve: 'P-521' }, null], ['EdDSA', { kind: 'ed25519' }, null]];
  for (const [alg, o, pre] of pairs) {
    const kp = pre ?? (await A.generateKeyPair(o));
    const t = await jwtSign(alg, '{"sub":"x"}', kp.privatePem, 'text');
    eq(`jwt ${alg} verify`, (await jwtVerify(t, kp.publicPem, 'text')).valid, true);
    eq(`jwt ${alg} jwk`, (await jwtVerify(t, kp.publicJwk, 'text')).valid, true);
  }
  // RS256 (PKCS1 v1.5) lewat node untuk kunci RSA
  const { generateKeyPairSync } = await import('node:crypto');
  const nk = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  const t = await jwtSign('RS256', '{"sub":"y"}', nk.privateKey, 'text');
  eq('jwt RS256 verify', (await jwtVerify(t, nk.publicKey, 'text')).valid, true);
  const [h, p, sg] = t.split('.');
  eq('jwt RS256 diverifikasi node', createVerify('sha256').update(`${h}.${p}`).verify(nk.publicKey, Buffer.from(sg, 'base64url')), true);
  eq('jwt none ditolak', (await jwtVerify('eyJhbGciOiJub25lIn0.eyJhIjoxfQ.', '', 'text')).valid, false);
  eq('jwt waktu', jwtTimes({ exp: 100 }, 200_000)[0].status, 'sudah kedaluwarsa');
}

if (process.argv[1]?.endsWith('crypto.check.ts')) {
  (async () => { encodingTests(); await hashTests(); cipherTests(); await kdfTests(); await symTests(); await asymTests(); await jwtTests(); done(); })();
}
