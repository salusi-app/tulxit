'use client';
import { useState } from 'react';
import Tabs from '@/components/Tabs';
import { Dice5 } from 'lucide-react';
import * as A from './lib/asym';
import { parseBytes, type ByteFormat } from './lib/bytes';
import { DataInput, Field, Msg, OutBox, TextOut, bytesOf, emptyData, useTask, type Data } from './shared';
import { useCryptoI18n } from './i18n';

type Sub = 'keygen' | 'oaep' | 'sign' | 'ecdh';
type OutFmt = ByteFormat | 'base64url';
const HASHES: A.ShaName[] = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1'];

const getKindLabel = (k: A.KeyKind, lang: string) => {
  if (lang !== 'en') return A.kindLabel[k];
  switch (k) {
    case 'rsa-oaep': return 'RSA-OAEP (encryption)';
    case 'rsa-pss': return 'RSA-PSS (signing)';
    case 'ecdsa': return 'ECDSA (signing)';
    case 'ed25519': return 'Ed25519 (signing)';
    case 'ecdh': return 'ECDH (key exchange)';
  }
};

function KeyGen() {
  const { lang, t } = useCryptoI18n();
  const [kind, setKind] = useState<A.KeyKind>('rsa-oaep');
  const [modulus, setModulus] = useState<2048 | 3072 | 4096>(2048);
  const [curve, setCurve] = useState<A.Curve>('P-256');
  const [hash, setHash] = useState<A.ShaName>('SHA-256');
  const [kp, setKp] = useState<A.KeyPairOut | null>(null);
  const task = useTask();
  const rsa = kind.startsWith('rsa'), ec = kind === 'ecdsa' || kind === 'ecdh';
  return (
    <div className="stack wide">
      <div className="form-row">
        <Field label={t.keyKind}><select className="input" value={kind} onChange={(e) => { setKind(e.target.value as A.KeyKind); setKp(null); }}>{(Object.keys(A.kindLabel) as A.KeyKind[]).map((k) => <option key={k} value={k}>{getKindLabel(k, lang)}</option>)}</select></Field>
        {rsa && <Field label={t.modulusSize}><select className="input" value={modulus} onChange={(e) => setModulus(Number(e.target.value) as 2048 | 3072 | 4096)}><option value={2048}>2048 bit</option><option value={3072}>3072 bit</option><option value={4096}>{t.modulus4096}</option></select></Field>}
        {ec && <Field label={t.curveLabel}><select className="input" value={curve} onChange={(e) => setCurve(e.target.value as A.Curve)}><option>P-256</option><option>P-384</option><option>P-521</option></select></Field>}
        {rsa && <Field label={t.hashLabel}><select className="input" value={hash} onChange={(e) => setHash(e.target.value as A.ShaName)}>{HASHES.map((h) => <option key={h}>{h}</option>)}</select></Field>}
      </div>
      <div className="toolbar"><button type="button" className="btn btn-primary" disabled={task.busy} onClick={() => task.run(async () => setKp(await A.generateKeyPair({ kind, modulus, curve, hash })))}><Dice5 size={16} /> {task.busy ? t.generating : t.generateKeyPairBtn}</button></div>
      <Msg err={task.err} warn={kp ? t.privKeyNotice : null} />
      {kp && (
        <div className="panes">
          <TextOut label={t.pubKeyPem} value={kp.publicPem} filename="public.pem" />
          <TextOut label={t.privKeyPem} value={kp.privatePem} filename="private.pem" />
          <TextOut label={t.pubKeyJwk} value={kp.publicJwk} filename="public.jwk.json" />
          <TextOut label={t.privKeyJwk} value={kp.privateJwk} filename="private.jwk.json" />
        </div>
      )}
    </div>
  );
}

function Oaep() {
  const { lang, t } = useCryptoI18n();
  const [op, setOp] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [hash, setHash] = useState<A.ShaName>('SHA-256');
  const [keyText, setKeyText] = useState('');
  const [data, setData] = useState<Data>(emptyData());
  const [out, setOut] = useState<Uint8Array | null>(null);
  const [fmt, setFmt] = useState<OutFmt>('base64');
  const task = useTask();
  const sw = (o: 'encrypt' | 'decrypt') => { setOp(o); setOut(null); setData(emptyData(o === 'encrypt' ? 'utf8' : 'base64')); setFmt(o === 'encrypt' ? 'base64' : 'utf8'); };
  return (
    <div className="stack wide">
      <Tabs tabs={[{ id: 'encrypt', label: lang === 'en' ? 'Encrypt (public key)' : 'Enkripsi (kunci publik)' }, { id: 'decrypt', label: lang === 'en' ? 'Decrypt (private key)' : 'Dekripsi (kunci privat)' }]} value={op} onChange={sw} />
      <Field label={t.oaepHashLabel}><select className="input" value={hash} onChange={(e) => setHash(e.target.value as A.ShaName)}>{HASHES.map((h) => <option key={h}>{h}</option>)}</select></Field>
      <Field label={t.oaepKeyLabel(op === 'encrypt')}><textarea className="editor small-editor mono" spellCheck={false} value={keyText} onChange={(e) => setKeyText(e.target.value)} /></Field>
      <Msg err={task.err} />
      <div className="panes">
        <DataInput label={op === 'encrypt' ? t.plainLabel : t.cipherLabel} value={data} onChange={setData} allowFile={false} />
        <OutBox bytes={out} fmt={fmt} onFmt={setFmt} />
      </div>
      <div className="toolbar"><button type="button" className="btn btn-primary" disabled={task.busy} onClick={() => task.run(async () => { setOut(null); setOut(await A.rsaOaep(op, keyText, hash, bytesOf(data))); })}>{op === 'encrypt' ? t.encryptBtn : t.decryptBtn}</button></div>
      <p className="text-mut small">{t.rsaNotice}</p>
    </div>
  );
}

function SignVerify() {
  const { lang, t } = useCryptoI18n();
  const [mode, setMode] = useState<'sign' | 'verify'>('sign');
  const [kind, setKind] = useState<'rsa-pss' | 'ecdsa' | 'ed25519'>('ecdsa');
  const [curve, setCurve] = useState<A.Curve>('P-256');
  const [hash, setHash] = useState<A.ShaName>('SHA-256');
  const [salt, setSalt] = useState(32);
  const [sigFormat, setSigFormat] = useState<A.SigFormat>('raw');
  const [keyText, setKeyText] = useState('');
  const [msg, setMsg] = useState<Data>(emptyData());
  const [sigIn, setSigIn] = useState<Data>(emptyData('base64'));
  const [out, setOut] = useState<Uint8Array | null>(null);
  const [fmt, setFmt] = useState<OutFmt>('base64');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const task = useTask();
  const o: A.SignOpts = { kind, curve, hash, saltLength: salt, sigFormat };
  const go = () => task.run(async () => {
    setOut(null); setVerdict(null);
    if (mode === 'sign') setOut(await A.sign(o, keyText, bytesOf(msg)));
    else setVerdict(await A.verify(o, keyText, bytesOf(msg), bytesOf(sigIn)));
  });
  return (
    <div className="stack wide">
      <Tabs tabs={[{ id: 'sign', label: lang === 'en' ? 'Sign (private key)' : 'Tanda tangan (kunci privat)' }, { id: 'verify', label: lang === 'en' ? 'Verify (public key)' : 'Verifikasi (kunci publik)' }]} value={mode} onChange={(m) => { setMode(m); setOut(null); setVerdict(null); }} />
      <div className="form-row">
        <Field label={t.algorithm}><select className="input" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="ecdsa">ECDSA</option><option value="rsa-pss">RSA-PSS</option><option value="ed25519">Ed25519</option></select></Field>
        {kind === 'ecdsa' && <Field label={t.curveLabel}><select className="input" value={curve} onChange={(e) => setCurve(e.target.value as A.Curve)}><option>P-256</option><option>P-384</option><option>P-521</option></select></Field>}
        {kind !== 'ed25519' && <Field label={t.hashLabel}><select className="input" value={hash} onChange={(e) => setHash(e.target.value as A.ShaName)}>{HASHES.map((h) => <option key={h}>{h}</option>)}</select></Field>}
        {kind === 'rsa-pss' && <Field label={t.saltLenLabel}><input className="input narrow" type="number" min={0} value={salt} onChange={(e) => setSalt(Number(e.target.value))} /></Field>}
        {kind === 'ecdsa' && <Field label={t.sigFormatLabel}><select className="input" value={sigFormat} onChange={(e) => setSigFormat(e.target.value as A.SigFormat)}><option value="raw">Raw r||s (JWT, Web Crypto)</option><option value="der">DER (Java, OpenSSL)</option></select></Field>}
      </div>
      <Field label={t.sigKeyLabel(mode === 'sign')}><textarea className="editor small-editor mono" spellCheck={false} value={keyText} onChange={(e) => setKeyText(e.target.value)} /></Field>
      <Msg err={task.err} ok={verdict === true ? t.sigValid : undefined} />
      {verdict === false && <div className="status err" role="alert">{t.sigInvalid}</div>}
      <div className="panes">
        <DataInput label={t.messageLabel} value={msg} onChange={setMsg} />
        {mode === 'sign' ? <OutBox label={t.sigLabel} bytes={out} fmt={fmt} onFmt={setFmt} filename="signature.bin" /> : <DataInput label={t.sigInputLabel} value={sigIn} onChange={setSigIn} formats={['base64', 'hex']} allowFile={false} />}
      </div>
      <div className="toolbar"><button type="button" className="btn btn-primary" disabled={task.busy} onClick={go}>{mode === 'sign' ? t.signBtn : t.verifyBtn}</button></div>
    </div>
  );
}

function Ecdh() {
  const { t } = useCryptoI18n();
  const [curve, setCurve] = useState<A.Curve>('P-256');
  const [priv, setPriv] = useState('');
  const [pub, setPub] = useState('');
  const [secret, setSecret] = useState('');
  const task = useTask();
  return (
    <div className="stack wide">
      <Field label={t.curveLabel}><select className="input" value={curve} onChange={(e) => setCurve(e.target.value as A.Curve)}><option>P-256</option><option>P-384</option><option>P-521</option></select></Field>
      <div className="panes">
        <Field label={t.yourPrivKey}><textarea className="editor small-editor mono" spellCheck={false} value={priv} onChange={(e) => setPriv(e.target.value)} /></Field>
        <Field label={t.peerPubKey}><textarea className="editor small-editor mono" spellCheck={false} value={pub} onChange={(e) => setPub(e.target.value)} /></Field>
      </div>
      <Msg err={task.err} />
      <div className="toolbar"><button type="button" className="btn btn-primary" onClick={() => task.run(async () => { setSecret(''); setSecret(await A.ecdhDerive(priv, pub, curve)); })}>{t.calcSharedSecret}</button></div>
      <TextOut label={t.sharedSecretHex} value={secret} />
      <p className="text-mut small">{t.ecdhNotice}</p>
    </div>
  );
}

export default function AsymPanel() {
  const { lang } = useCryptoI18n();
  const [sub, setSub] = useState<Sub>('keygen');
  return (
    <div>
      <Tabs tabs={[{ id: 'keygen', label: lang === 'en' ? 'Generate key pair' : 'Buat key pair' }, { id: 'oaep', label: 'RSA-OAEP' }, { id: 'sign', label: lang === 'en' ? 'Sign / Verify' : 'Tanda tangan' }, { id: 'ecdh', label: 'ECDH' }]} value={sub} onChange={setSub} />
      {sub === 'keygen' && <KeyGen />}
      {sub === 'oaep' && <Oaep />}
      {sub === 'sign' && <SignVerify />}
      {sub === 'ecdh' && <Ecdh />}
    </div>
  );
}
