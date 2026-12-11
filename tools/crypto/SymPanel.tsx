'use client';
import { useState } from 'react';
import { Dice5 } from 'lucide-react';
import { ciphers, getCipher, symmetric, opensslEnc, type CipherId, type OpenSslMode } from './lib/symmetric';
import { pbkdf2, type Pbkdf2Hash } from './lib/kdf';
import { fromHex, parseBytes, utf8, type ByteFormat } from './lib/bytes';
import type { Padding } from './lib/blockciphers';
import Tabs from '@/components/Tabs';
import { DataInput, Field, Msg, OutBox, bytesOf, emptyData, randomHex, useTask, type Data } from './shared';
import { useCryptoI18n } from './i18n';

type KeySrc = 'raw' | 'pbkdf2' | 'openssl';
type OutFmt = ByteFormat | 'base64url';

const getCipherLabel = (id: CipherId, label: string, lang: string) => {
  if (lang !== 'en') return label;
  if (id === 'aes-gcm') return 'AES-GCM (recommended)';
  if (id === 'aes-ecb') return 'AES-ECB (insecure)';
  return label;
};

const getCipherWarn = (id: CipherId, warn: string | undefined, lang: string) => {
  if (!warn) return null;
  if (lang !== 'en') return warn;
  if (id === 'aes-ctr') return 'CTR does not authenticate data: ciphertext can be altered undetected. Use GCM when possible.';
  if (id === 'aes-ecb') return 'ECB leaks data patterns (identical blocks produce identical ciphertext). Do not use for real data.';
  if (id === 'blowfish-cbc') return 'Blowfish has a 64-bit block size and is obsolete (vulnerable to Sweet32 attack on large data). Use AES.';
  if (id === 'blowfish-ecb') return 'Blowfish is obsolete and ECB leaks data patterns.';
  if (id === 'rc4') return 'RC4 is broken and forbidden in TLS (RFC 7465). For legacy compatibility only.';
  return warn;
};

export default function SymPanel() {
  const { lang, t } = useCryptoI18n();
  const [op, setOp] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [cipher, setCipher] = useState<CipherId>('aes-gcm');
  const [keySrc, setKeySrc] = useState<KeySrc>('raw');
  const [keyFmt, setKeyFmt] = useState<ByteFormat>('hex');
  const [key, setKey] = useState('');
  const [bits, setBits] = useState<128 | 192 | 256>(256);
  const [ivFmt, setIvFmt] = useState<ByteFormat>('hex');
  const [iv, setIv] = useState('');
  const [prefixIv, setPrefixIv] = useState(true);
  const [padding, setPadding] = useState<Padding>('pkcs7');
  const [aad, setAad] = useState('');
  const [pass, setPass] = useState('');
  const [salt, setSalt] = useState('');
  const [iter, setIter] = useState(600000);
  const [pbHash, setPbHash] = useState<Pbkdf2Hash>('SHA-256');
  const [osMode, setOsMode] = useState<OpenSslMode>('cbc');
  const [osKdf, setOsKdf] = useState<'md5' | 'pbkdf2'>('pbkdf2');
  const [data, setData] = useState<Data>(emptyData());
  const [outFmt, setOutFmt] = useState<OutFmt>('base64');
  const [out, setOut] = useState<Uint8Array | null>(null);
  const [note, setNote] = useState('');
  const task = useTask();

  const info = getCipher(cipher);
  const isAes = cipher.startsWith('aes');
  const keyLen = isAes ? bits / 8 : cipher === 'chacha20-poly1305' ? 32 : 16;
  const cipherWarn = getCipherWarn(cipher, info.warn, lang);

  function switchOp(o: 'encrypt' | 'decrypt') {
    setOp(o); setOut(null); setNote('');
    setData(emptyData(o === 'encrypt' ? 'utf8' : 'base64'));
    setOutFmt(o === 'encrypt' ? 'base64' : 'utf8');
  }

  const run = () => task.run(async () => {
    setOut(null); setNote('');
    const input = bytesOf(data);
    if (keySrc === 'openssl') {
      if (!['aes-cbc', 'aes-ctr', 'aes-ecb'].includes(cipher)) {
        throw new Error(lang === 'en' ? 'OpenSSL format is only for AES-CBC, AES-CTR, or AES-ECB. Choose one or change key source.' : 'Format OpenSSL hanya untuk AES-CBC, AES-CTR, atau AES-ECB. Pilih salah satunya, atau ganti sumber kunci.');
      }
      if (!pass) throw new Error(lang === 'en' ? 'Passphrase is required.' : 'Passphrase masih kosong.');
      const mode = cipher.slice(4) as OpenSslMode;
      setOut(await opensslEnc({ op, bits, mode, pass: utf8(pass), data: input, kdf: osKdf, iter, salt: salt ? fromHex(salt) : undefined }));
      setNote(lang === 'en'
        ? `Equivalent: openssl enc ${op === 'decrypt' ? '-d ' : ''}-aes-${bits}-${mode} ${osKdf === 'pbkdf2' ? `-pbkdf2 -iter ${iter} -md sha256` : '-md md5'} -salt -pass pass:… (decode Base64 first if using -a)`
        : `Setara: openssl enc ${op === 'decrypt' ? '-d ' : ''}-aes-${bits}-${mode} ${osKdf === 'pbkdf2' ? `-pbkdf2 -iter ${iter} -md sha256` : '-md md5'} -salt -pass pass:… (Base64 dibuka dulu bila memakai -a)`);
      return;
    }
    let k: Uint8Array;
    if (keySrc === 'pbkdf2') {
      if (!pass) throw new Error(lang === 'en' ? 'Passphrase is required.' : 'Passphrase masih kosong.');
      if (!salt) throw new Error(lang === 'en' ? 'Salt is empty. Click "Random" and save the salt, as it is needed for decryption.' : 'Salt masih kosong. Klik "Acak" dan simpan salt-nya, karena dibutuhkan lagi saat dekripsi.');
      k = await pbkdf2(utf8(pass), parseBytes(salt, 'hex'), iter, pbHash, keyLen);
    } else {
      if (!key) throw new Error(lang === 'en' ? 'Key is required. Enter key or click "Random".' : 'Kunci masih kosong. Isi kunci atau klik "Acak".');
      k = parseBytes(key, keyFmt);
    }
    const r = await symmetric({
      cipher, op, key: k, iv: iv ? parseBytes(iv, ivFmt) : undefined, data: input, padding, aad: aad ? utf8(aad) : undefined, prefixIv,
    });
    setOut(r.out);
    if (op === 'encrypt' && r.iv && !prefixIv) {
      setNote(lang === 'en'
        ? `IV/nonce used (hex): ${Array.from(r.iv, (b) => b.toString(16).padStart(2, '0')).join('')}. Save for decryption.`
        : `IV/nonce yang dipakai (hex): ${Array.from(r.iv, (b) => b.toString(16).padStart(2, '0')).join('')}. Simpan untuk dekripsi.`);
    } else if (op === 'encrypt' && r.iv) {
      setNote(lang === 'en' ? 'Random IV/nonce prepended to result (IV || ciphertext).' : 'IV/nonce acak ditaruh di depan hasil (IV || ciphertext).');
    }
  });

  return (
    <div className="stack wide">
      <Tabs tabs={[{ id: 'encrypt', label: 'Encrypt' }, { id: 'decrypt', label: 'Decrypt' }]} value={op} onChange={switchOp} />
      <div className="form-row">
        <Field label={t.algorithm}><select className="input" value={cipher} onChange={(e) => setCipher(e.target.value as CipherId)}>{ciphers.map((c) => <option key={c.id} value={c.id}>{getCipherLabel(c.id, c.label, lang)}</option>)}</select></Field>
        <Field label={t.keySource}><select className="input" value={keySrc} onChange={(e) => setKeySrc(e.target.value as KeySrc)}>
          <option value="raw">{t.rawKey}</option><option value="pbkdf2">{t.passphrasePbkdf2}</option><option value="openssl">{t.opensslFormat}</option>
        </select></Field>
        {(isAes || keySrc === 'openssl') && <Field label={t.aesKeySize}><select className="input" value={bits} onChange={(e) => setBits(Number(e.target.value) as 128 | 192 | 256)}><option value={128}>128 bit</option><option value={192}>192 bit</option><option value={256}>256 bit</option></select></Field>}
      </div>
      <Msg warn={cipherWarn} err={task.err} />

      {keySrc === 'raw' && (
        <div className="grid2">
          <Field label={t.keyWithHint(lang === 'en' ? info.keyHint.replace('byte', 'bytes') : info.keyHint)} hint={<span className="inline">
            <select aria-label={t.keyFormat} className="input" value={keyFmt} onChange={(e) => setKeyFmt(e.target.value as ByteFormat)}><option value="hex">Hex</option><option value="base64">Base64</option><option value="utf8">{t.fmtText}</option></select>
            <button type="button" className="link-btn" onClick={() => { setKeyFmt('hex'); setKey(randomHex(keyLen)); }}><Dice5 size={14} /> {t.random}</button></span>}>
            <input className="input mono" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} />
          </Field>
          {info.ivLen > 0 && !(op === 'decrypt' && prefixIv) && (
            <Field label={t.ivNonce(info.ivLen, op === 'encrypt')} hint={<span className="inline">
              <select aria-label={lang === 'en' ? 'IV format' : 'Format IV'} className="input" value={ivFmt} onChange={(e) => setIvFmt(e.target.value as ByteFormat)}><option value="hex">Hex</option><option value="base64">Base64</option></select>
              <button type="button" className="link-btn" onClick={() => { setIvFmt('hex'); setIv(randomHex(info.ivLen)); }}><Dice5 size={14} /> {t.random}</button></span>}>
              <input className="input mono" spellCheck={false} value={iv} onChange={(e) => setIv(e.target.value)} />
            </Field>
          )}
        </div>
      )}

      {keySrc !== 'raw' && (
        <div className="grid2">
          <Field label="Passphrase"><input className="input" autoComplete="off" spellCheck={false} value={pass} onChange={(e) => setPass(e.target.value)} /></Field>
          <Field label={keySrc === 'openssl' ? t.saltOpenSsl : t.saltHex} hint={<button type="button" className="link-btn" onClick={() => setSalt(randomHex(keySrc === 'openssl' ? 8 : 16))}><Dice5 size={14} /> {t.random}</button>}>
            <input className="input mono" spellCheck={false} value={salt} onChange={(e) => setSalt(e.target.value)} />
          </Field>
          <Field label={t.pbkdf2Iter}><input className="input" type="number" min={1} value={iter} onChange={(e) => setIter(Number(e.target.value))} /></Field>
          {keySrc === 'pbkdf2' ? (
            <Field label={t.pbkdf2Hash}><select className="input" value={pbHash} onChange={(e) => setPbHash(e.target.value as Pbkdf2Hash)}><option>SHA-256</option><option>SHA-512</option><option>SHA-384</option><option>SHA-1</option></select></Field>
          ) : (
            <Field label={t.opensslKdf}><select className="input" value={osKdf} onChange={(e) => setOsKdf(e.target.value as 'md5' | 'pbkdf2')}><option value="pbkdf2">{t.opensslKdfPbkdf2}</option><option value="md5">{t.opensslKdfMd5}</option></select></Field>
          )}
          {keySrc === 'pbkdf2' && info.ivLen > 0 && !(op === 'decrypt' && prefixIv) && (
            <Field label={t.ivNonce(info.ivLen, false)} hint={<button type="button" className="link-btn" onClick={() => { setIvFmt('hex'); setIv(randomHex(info.ivLen)); }}><Dice5 size={14} /> {t.random}</button>}>
              <input className="input mono" spellCheck={false} value={iv} onChange={(e) => setIv(e.target.value)} />
            </Field>
          )}
        </div>
      )}

      {keySrc !== 'openssl' && (
        <details className="note">
          <summary>{t.advancedParams}</summary>
          <div className="form-row" style={{ marginTop: 10 }}>
            {info.padded && <Field label={t.padding}><select className="input" value={padding} onChange={(e) => setPadding(e.target.value as Padding)}><option value="pkcs7">{t.pkcs7}</option><option value="zero">{t.zeroPadding}</option><option value="none">{t.noPadding}</option></select></Field>}
            {info.aead && <Field label={t.aad}><input className="input" value={aad} onChange={(e) => setAad(e.target.value)} /></Field>}
            {info.ivLen > 0 && <label className="chk"><input type="checkbox" checked={prefixIv} onChange={(e) => setPrefixIv(e.target.checked)} /> {t.prefixIvLabel(op === 'encrypt')}</label>}
          </div>
        </details>
      )}

      <div className="panes">
        <DataInput label={op === 'encrypt' ? t.plaintextInput : t.ciphertextInput} value={data} onChange={setData} />
        <OutBox label={op === 'encrypt' ? t.ciphertext : t.plaintext} bytes={out} fmt={outFmt} onFmt={setOutFmt} filename={op === 'encrypt' ? 'terenkripsi.bin' : 'terdekripsi.bin'} />
      </div>
      {note && <div className="status ok">{note}</div>}
      <div className="toolbar">
        <button type="button" className="btn btn-primary" disabled={task.busy} onClick={run}>{task.busy ? t.processing : op === 'encrypt' ? t.encrypt : t.decrypt}</button>
        <button type="button" className="btn" onClick={() => { setData(emptyData(op === 'encrypt' ? 'utf8' : 'base64')); setOut(null); setNote(''); task.setErr(''); }}>{t.clear}</button>
      </div>
      <details className="note">
        <summary>{t.javaOpenSslCompat}</summary>
        {lang === 'en' ? (
          <ul>
            <li><b>Java</b> <code>AES/CBC/PKCS5Padding</code>: select AES-CBC, PKCS#7 padding, raw key 16/24/32 bytes, IV 16 bytes.</li>
            <li><b>Java</b> <code>AES/GCM/NoPadding</code>: IV 12 bytes, tag 128 bit; Java <code>doFinal</code> output is ciphertext || tag, matching the result here.</li>
            <li><b>OpenSSL</b> <code>openssl enc -aes-256-cbc -pbkdf2 -salt</code>: select “OpenSSL format (Salted__)” key source. Result starts with <code>Salted__</code>.</li>
            <li>Keys and text are never sent to any server and never saved to history.</li>
          </ul>
        ) : (
          <ul>
            <li><b>Java</b> <code>AES/CBC/PKCS5Padding</code>: pilih AES-CBC, padding PKCS#7, kunci mentah 16/24/32 byte, IV 16 byte.</li>
            <li><b>Java</b> <code>AES/GCM/NoPadding</code>: IV 12 byte, tag 128 bit; hasil Java <code>doFinal</code> berbentuk ciphertext || tag, sama dengan hasil di sini.</li>
            <li><b>OpenSSL</b> <code>openssl enc -aes-256-cbc -pbkdf2 -salt</code>: pilih sumber kunci “Format OpenSSL”. Hasilnya berawalan <code>Salted__</code>.</li>
            <li>Kunci dan teks tidak dikirim ke server dan tidak disimpan ke riwayat.</li>
          </ul>
        )}
      </details>
    </div>
  );
}
