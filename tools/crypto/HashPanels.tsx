'use client';
import { useEffect, useState } from 'react';
import CopyButton from '@/components/CopyButton';
import { hashAlgos, getHash, hmac } from './lib/hashes';
import { parseBytes, toHex, type ByteFormat } from './lib/bytes';
import Tabs from '@/components/Tabs';
import { DataInput, Field, Msg, bytesOf, emptyData, type Data } from './shared';
import { useCryptoI18n } from './i18n';

const getWeakMsg = (id: string, weak: string | undefined, lang: string) => {
  if (!weak) return null;
  if (lang !== 'en') return weak;
  if (id === 'md5') return 'MD5 is broken for security (collisions are easy to create). Use only for non-security checksums.';
  if (id === 'sha1') return 'SHA-1 is considered weak (practical collision attacks exist). Choose SHA-256 or higher.';
  if (id === 'crc32') return 'CRC32 is only an error-detection checksum, not a cryptographic hash.';
  return weak;
};

export function HashPanel() {
  const { lang, t } = useCryptoI18n();
  const [op, setOp] = useState<'generate' | 'verify'>('generate');
  const [data, setData] = useState<Data>(emptyData());
  const [algo, setAlgo] = useState('sha256');
  const [all, setAll] = useState(false);
  const [upper, setUpper] = useState(false);
  const [expected, setExpected] = useState('');
  const [expectedFmt, setExpectedFmt] = useState<MacFmt>('hex');
  const [res, setRes] = useState<{ id: string; label: string; hex: string; weak?: string; fail?: string }[]>([]);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const bytes = bytesOf(data);
        const list = op === 'generate' && all ? hashAlgos : [getHash(algo)];
        const out: { id: string; label: string; hex: string; weak?: string; fail?: string }[] = [];
        let singleBytes: Uint8Array | null = null;
        for (const a of list) {
          try {
            const raw = await a.fn(bytes);
            if (list.length === 1) singleBytes = raw;
            out.push({ id: a.id, label: a.label, weak: a.weak, hex: toHex(raw) });
          } catch (e) {
            out.push({ id: a.id, label: a.label, hex: '', fail: e instanceof Error ? e.message : String(e) });
          }
        }
        if (list.length === 1 && out[0]?.fail) throw new Error(out[0].fail);
        if (dead) return;
        setRes(out);
        if (op === 'verify' && expected.trim() && singleBytes) {
          setVerdict(sameBytes(singleBytes, parseMac(expected, expectedFmt)));
        } else {
          setVerdict(null);
        }
        setErr('');
      } catch (e) {
        if (!dead) { setRes([]); setVerdict(null); setErr(e instanceof Error ? e.message : String(e)); }
      }
    })();
    return () => { dead = true; };
  }, [data, algo, all, op, expected, expectedFmt]);

  const cur = getHash(algo);
  const fmt = (h: string) => (upper ? h.toUpperCase() : h);
  const curWeak = getWeakMsg(cur.id, cur.weak, lang);
  const computedHex = res[0]?.hex ? fmt(res[0].hex) : '';

  return (
    <div className="stack wide">
      <Tabs tabs={[{ id: 'generate', label: t.hashGenerate }, { id: 'verify', label: t.hashVerify }]} value={op} onChange={setOp} />
      <div className="form-row">
        <Field label={t.algorithm}><select className="input" disabled={op === 'generate' && all} value={algo} onChange={(e) => setAlgo(e.target.value)}>{hashAlgos.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></Field>
        {op === 'generate' && <label className="chk"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {t.computeAll}</label>}
        <label className="chk"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} /> {t.uppercase}</label>
      </div>
      <Msg warn={!(op === 'generate' && all) ? curWeak : null} err={err} />
      <DataInput label={t.inputLabel} value={data} onChange={setData} />
      {op === 'verify' ? (
        <>
          <div className="form-row">
            <div style={{ flex: '1 1 320px' }}><Field label={t.hashExpected}><input className="input mono" type="text" autoComplete="off" spellCheck={false} value={expected} onChange={(e) => setExpected(e.target.value)} placeholder={t.hashExpectedPlaceholder} /></Field></div>
            <Field label={t.hashExpectedFmt}><select className="input" value={expectedFmt} onChange={(e) => setExpectedFmt(e.target.value as MacFmt)}><option value="hex">Hex</option><option value="base64">Base64</option><option value="base64url">Base64URL</option></select></Field>
          </div>
          {verdict === true && <div className="status ok" role="status">{t.hashMatch}</div>}
          {verdict === false && !err && <div className="status err" role="alert">{t.hashMismatch}</div>}
          <div className="kv"><span>{t.hashComputed}</span><code>{computedHex || '—'}</code><CopyButton text={computedHex} /></div>
          <p className="text-mut small">{t.hashVerifyNotice}</p>
        </>
      ) : (
        <>
          <div className="tw"><table><thead><tr><th>{t.algorithm}</th><th>{t.result}</th><th /></tr></thead><tbody>
            {res.map((r) => (
              <tr key={r.id}><td>{r.label}{r.weak && <> <span className="badge bad">{t.weakBadge}</span></>}</td><td className="mono">{r.fail ? <span className="text-mut">{t.failPrefix}{r.fail}</span> : fmt(r.hex)}</td><td>{!r.fail && <CopyButton text={fmt(r.hex)} />}</td></tr>
            ))}
          </tbody></table></div>
          <p className="text-mut small">{t.hashNotice}</p>
        </>
      )}
    </div>
  );
}

type MacFmt = 'hex' | 'base64' | 'base64url';

/** Bandingkan dua byte array dengan waktu tetap (tidak berhenti di byte pertama yang berbeda). */
function sameBytes(a: Uint8Array, b: Uint8Array) {
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return d === 0;
}

/** Terima hex / Base64 / Base64URL; awalan seperti "sha256=" (gaya webhook) dibuang. */
function parseMac(input: string, fmt: MacFmt): Uint8Array {
  const s = input.trim().replace(/^[a-z0-9-]+=(?=[0-9a-z+/_-])/i, '');
  return parseBytes(s, fmt === 'base64url' ? 'base64' : fmt);
}

export function HmacPanel() {
  const { lang, t } = useCryptoI18n();
  const [op, setOp] = useState<'generate' | 'verify'>('generate');
  const [data, setData] = useState<Data>(emptyData());
  const [algo, setAlgo] = useState('sha256');
  const [key, setKey] = useState('');
  const [keyFmt, setKeyFmt] = useState<ByteFormat>('utf8');
  const [mac, setMac] = useState('');
  const [macFmt, setMacFmt] = useState<MacFmt>('hex');
  const [out, setOut] = useState('');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [err, setErr] = useState('');
  const list = hashAlgos.filter((a) => a.hmac);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        if (!key) { if (!dead) { setOut(''); setVerdict(null); setErr(''); } return; }
        const calc = await hmac(getHash(algo), parseBytes(key, keyFmt), bytesOf(data));
        if (dead) return;
        setOut(toHex(calc));
        if (op === 'verify' && mac.trim()) setVerdict(sameBytes(calc, parseMac(mac, macFmt)));
        else setVerdict(null);
        setErr('');
      } catch (e) { if (!dead) { setOut(''); setVerdict(null); setErr(e instanceof Error ? e.message : String(e)); } }
    })();
    return () => { dead = true; };
  }, [data, algo, key, keyFmt, op, mac, macFmt]);

  const rawWarn = getHash(algo).weak;
  const weakBase = getWeakMsg(algo, rawWarn, lang);
  return (
    <div className="stack wide">
      <Tabs tabs={[{ id: 'generate', label: t.hmacGenerate }, { id: 'verify', label: t.hmacVerify }]} value={op} onChange={setOp} />
      <div className="form-row">
        <Field label={t.hashForHmac}><select className="input" value={algo} onChange={(e) => setAlgo(e.target.value)}>{list.map((a) => <option key={a.id} value={a.id}>HMAC-{a.label}</option>)}</select></Field>
        <Field label={t.keyFormat}><select className="input" value={keyFmt} onChange={(e) => setKeyFmt(e.target.value as ByteFormat)}><option value="utf8">{t.fmtText}</option><option value="hex">Hex</option><option value="base64">Base64</option></select></Field>
      </div>
      <Field label={t.secretKey}><input className="input" type="text" autoComplete="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder={t.hmacKeyPlaceholder} /></Field>
      <Msg warn={weakBase ? `${weakBase} (HMAC-${getHash(algo).label} ${t.hmacWeakSuffix})` : null} err={err} />
      <DataInput label={t.messageInput} value={data} onChange={setData} />
      {op === 'verify' && (
        <>
          <div className="form-row">
            <Field label={t.hmacExpected}><input className="input mono" type="text" autoComplete="off" spellCheck={false} value={mac} onChange={(e) => setMac(e.target.value)} placeholder={t.hmacExpectedPlaceholder} /></Field>
            <Field label={t.hmacExpectedFmt}><select className="input" value={macFmt} onChange={(e) => setMacFmt(e.target.value as MacFmt)}><option value="hex">Hex</option><option value="base64">Base64</option><option value="base64url">Base64URL</option></select></Field>
          </div>
          {verdict === true && <div className="status ok" role="status">{t.hmacMatch}</div>}
          {verdict === false && !err && <div className="status err" role="alert">{t.hmacMismatch}</div>}
        </>
      )}
      <div className="kv"><span>{op === 'verify' ? t.hmacComputed : `HMAC-${getHash(algo).label} (hex)`}</span><code>{out || '—'}</code><CopyButton text={out} /></div>
      <p className="text-mut small">{op === 'verify' ? t.hmacVerifyNotice : t.hmacNotice}</p>
    </div>
  );
}
