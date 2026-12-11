'use client';
import { useMemo, useState } from 'react';
import Tabs from '@/components/Tabs';
import { JWT_ALGS, jwtDecode, jwtSign, jwtTimes, jwtVerify, type JwtAlg, type SecretFormat, type VerifyResult } from './lib/jwt';
import { Field, Msg, TextOut, useTask } from './shared';
import { useCryptoI18n } from './i18n';

type Sub = 'decode' | 'verify' | 'generate';

function Decode({ token, setToken }: { token: string; setToken: (t: string) => void }) {
  const { t } = useCryptoI18n();
  const r = useMemo(() => {
    if (!token.trim()) return null;
    try { return { d: jwtDecode(token), err: '' }; } catch (e) { return { d: null, err: e instanceof Error ? e.message : String(e) }; }
  }, [token]);
  const alg = String(r?.d?.header.alg ?? '');
  const times = r?.d ? jwtTimes(r.d.payload) : [];
  return (
    <div className="stack wide" style={{ maxWidth: '100%' }}>
      <Field label={t.jwtTokenLabel}><textarea className="editor small-editor mono" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)} placeholder="eyJhbGciOi..." /></Field>
      <Msg err={r?.err} warn={alg.toLowerCase() === 'none' ? t.jwtNoneWarn : null} />
      {r?.d && (
        <>
          <div className="panes jwt-decode-panes">
            <TextOut label="Header" value={JSON.stringify(r.d.header, null, 2)} />
            <TextOut label="Payload" value={JSON.stringify(r.d.payload, null, 2)} />
          </div>
          {times.length > 0 && (
            <div className="tw"><table><thead><tr><th>{t.claimHead}</th><th>{t.timeUtcHead}</th><th>{t.statusHead}</th></tr></thead><tbody>
              {times.map((ti) => <tr key={ti.claim}><td><code>{ti.claim}</code></td><td className="mono">{ti.iso}</td><td>{ti.status}</td></tr>)}
            </tbody></table></div>
          )}
          <p className="text-mut small">{t.jwtDecodeNotice}</p>
        </>
      )}
    </div>
  );
}

function Verify({ token, setToken }: { token: string; setToken: (t: string) => void }) {
  const { t } = useCryptoI18n();
  const [key, setKey] = useState('');
  const [fmt, setFmt] = useState<SecretFormat>('text');
  const [res, setRes] = useState<VerifyResult | null>(null);
  const task = useTask();
  const alg = useMemo(() => { try { return String(jwtDecode(token).header.alg ?? ''); } catch { return ''; } }, [token]);
  const hmac = alg.startsWith('HS');
  return (
    <div className="stack wide">
      <Field label={t.jwtTokenLabel}><textarea className="editor small-editor mono" spellCheck={false} value={token} onChange={(e) => { setToken(e.target.value); setRes(null); }} /></Field>
      {hmac ? (
        <div className="grid2">
          <Field label={`Secret ${alg}`}><input className="input" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></Field>
          <Field label={t.secretFormat}><select className="input" value={fmt} onChange={(e) => setFmt(e.target.value as SecretFormat)}><option value="text">{t.fmtText}</option><option value="base64">Base64</option></select></Field>
        </div>
      ) : (
        <Field label={t.pubKeyForAlg(alg)}><textarea className="editor small-editor mono" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} /></Field>
      )}
      <Msg err={task.err} warn={res?.note} />
      {res && !res.note && (res.valid ? <div className="status ok">{t.jwtValid(res.alg)}</div> : <div className="status err" role="alert">{t.jwtInvalid}</div>)}
      <div className="toolbar"><button type="button" className="btn btn-primary" onClick={() => task.run(async () => { setRes(null); setRes(await jwtVerify(token, key, fmt)); })}>{t.verifyBtn}</button></div>
      <p className="text-mut small">{t.jwtVerifyNotice}</p>
    </div>
  );
}

function Generate() {
  const { lang, t } = useCryptoI18n();
  const now = Math.floor(Date.now() / 1000);
  const [alg, setAlg] = useState<JwtAlg>('HS256');
  const [payload, setPayload] = useState(JSON.stringify({ sub: '1234567890', name: 'Contoh', iat: now, exp: now + 3600 }, null, 2));
  const [key, setKey] = useState('');
  const [fmt, setFmt] = useState<SecretFormat>('text');
  const [token, setToken] = useState('');
  const task = useTask();
  const hmac = alg.startsWith('HS');
  return (
    <div className="stack wide" style={{ maxWidth: '100%' }}>
      <div className="form-row">
        <Field label={t.algorithm}><select className="input" value={alg} onChange={(e) => setAlg(e.target.value as JwtAlg)}>{JWT_ALGS.map((a) => <option key={a}>{a}</option>)}</select></Field>
        {hmac && <Field label={t.secretFormat}><select className="input" value={fmt} onChange={(e) => setFmt(e.target.value as SecretFormat)}><option value="text">{t.fmtText}</option><option value="base64">Base64</option></select></Field>}
      </div>
      <Field label="Payload (JSON)"><textarea className="editor jwt-payload mono" spellCheck={false} value={payload} onChange={(e) => setPayload(e.target.value)} /></Field>
      {hmac ? (
        <Field label="Secret"><input className="input" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></Field>
      ) : (
        <Field label={lang === 'en' ? 'Private key (PEM PKCS#8 or JWK)' : 'Kunci privat (PEM PKCS#8 atau JWK)'}><textarea className="editor small-editor mono" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} /></Field>
      )}
      <Msg err={task.err} warn={hmac && key && key.length < 32 ? t.jwtSecretShortWarn : null} />
      <div className="toolbar"><button type="button" className="btn btn-primary" onClick={() => task.run(async () => { setToken(''); setToken(await jwtSign(alg, payload, key, fmt)); })}>{t.createTokenBtn}</button></div>
      <TextOut label={t.jwtTokenLabel} value={token} />
    </div>
  );
}

export default function JwtPanel() {
  const { t } = useCryptoI18n();
  const [sub, setSub] = useState<Sub>('decode');
  const [token, setToken] = useState('');
  return (
    <div>
      <Tabs tabs={[{ id: 'decode', label: t.tabJwtDecode }, { id: 'verify', label: t.tabJwtVerify }, { id: 'generate', label: t.tabJwtGenerate }]} value={sub} onChange={setSub} />
      {sub === 'decode' && <Decode token={token} setToken={setToken} />}
      {sub === 'verify' && <Verify token={token} setToken={setToken} />}
      {sub === 'generate' && <Generate />}
    </div>
  );
}
