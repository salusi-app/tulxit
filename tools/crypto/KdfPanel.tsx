'use client';
import { useState } from 'react';
import { Dice5 } from 'lucide-react';
import Tabs from '@/components/Tabs';
import { ARGON2_DEFAULT, argon2idHash, argon2idVerify, bcryptHash, bcryptVerify, pbkdf2, scrypt, type Pbkdf2Hash } from './lib/kdf';
import { parseBytes, randomBytes, toHex, utf8 } from './lib/bytes';
import { Field, Msg, TextOut, randomHex, useTask } from './shared';
import { useCryptoI18n } from './i18n';

type Sub = 'bcrypt' | 'argon2' | 'scrypt' | 'pbkdf2';

function Verdict({ ok }: { ok: boolean | null }) {
  const { t } = useCryptoI18n();
  if (ok === null) return null;
  return ok ? <div className="status ok">{t.matchPw}</div> : <div className="status err" role="alert">{t.noMatchPw}</div>;
}

function Bcrypt() {
  const { t } = useCryptoI18n();
  const [pw, setPw] = useState('');
  const [cost, setCost] = useState(12);
  const [hash, setHash] = useState('');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [check, setCheck] = useState('');
  const task = useTask();
  const tooLong = utf8(pw).length > 72;
  return (
    <div className="stack wide">
      <div className="grid2">
        <Field label="Password"><input className="input" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Field label={t.bcryptRounds(cost)}><input className="input" type="number" min={4} max={16} value={cost} onChange={(e) => setCost(Number(e.target.value))} /></Field>
      </div>
      <Msg warn={tooLong ? t.bcryptTooLong : null} err={task.err} />
      <div className="toolbar">
        <button type="button" className="btn btn-primary" disabled={task.busy} onClick={() => task.run(async () => { setHash(''); setHash(await bcryptHash(pw, cost)); })}>{task.busy ? t.computing : t.createHashBtn}</button>
      </div>
      <TextOut label={t.bcryptHashLabel} value={hash} />
      <h3>{t.verificationHead}</h3>
      <Field label={t.hashToCheck}><input className="input mono" value={check} onChange={(e) => setCheck(e.target.value)} /></Field>
      <div className="toolbar"><button type="button" className="btn" disabled={task.busy} onClick={() => task.run(async () => { setVerdict(null); setVerdict(await bcryptVerify(pw, check || hash)); })}>{t.verifyPwBtn}</button></div>
      <Verdict ok={verdict} />
      <p className="text-mut small">{t.bcryptNotice}</p>
    </div>
  );
}

function Argon2() {
  const { t } = useCryptoI18n();
  const [pw, setPw] = useState('');
  const [mem, setMem] = useState(ARGON2_DEFAULT.memoryKiB);
  const [it, setIt] = useState(ARGON2_DEFAULT.iterations);
  const [par, setPar] = useState(ARGON2_DEFAULT.parallelism);
  const [len, setLen] = useState(ARGON2_DEFAULT.hashLength);
  const [hash, setHash] = useState('');
  const [check, setCheck] = useState('');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const task = useTask();
  return (
    <div className="stack wide">
      <div className="grid2">
        <Field label="Password"><input className="input" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Field label={t.memKib}><input className="input" type="number" min={8} value={mem} onChange={(e) => setMem(Number(e.target.value))} /></Field>
        <Field label={t.iterT}><input className="input" type="number" min={1} value={it} onChange={(e) => setIt(Number(e.target.value))} /></Field>
        <Field label={t.parP}><input className="input" type="number" min={1} value={par} onChange={(e) => setPar(Number(e.target.value))} /></Field>
        <Field label={t.hashLenBytes}><input className="input" type="number" min={4} value={len} onChange={(e) => setLen(Number(e.target.value))} /></Field>
      </div>
      <Msg err={task.err} />
      <div className="toolbar"><button type="button" className="btn btn-primary" disabled={task.busy} onClick={() => task.run(async () => { setHash(''); setHash(await argon2idHash(pw, randomBytes(16), { memoryKiB: mem, iterations: it, parallelism: par, hashLength: len })); })}>{task.busy ? t.computing : t.createArgon2Btn}</button></div>
      <TextOut label={t.argon2HashLabel} value={hash} />
      <h3>{t.verificationHead}</h3>
      <Field label={t.hashToCheck}><input className="input mono" value={check} onChange={(e) => setCheck(e.target.value)} /></Field>
      <div className="toolbar"><button type="button" className="btn" disabled={task.busy} onClick={() => task.run(async () => { setVerdict(null); setVerdict(await argon2idVerify(pw, check || hash)); })}>{t.verifyPwBtn}</button></div>
      <Verdict ok={verdict} />
      <p className="text-mut small">{t.argon2Notice}</p>
    </div>
  );
}

function Scrypt() {
  const { t } = useCryptoI18n();
  const [pw, setPw] = useState('');
  const [salt, setSalt] = useState('');
  const [n, setN] = useState(16384);
  const [r, setR] = useState(8);
  const [p, setP] = useState(1);
  const [len, setLen] = useState(32);
  const [out, setOut] = useState('');
  const task = useTask();
  return (
    <div className="stack wide">
      <div className="grid2">
        <Field label="Password"><input className="input" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Field label={t.saltHex} hint={<button type="button" className="link-btn" onClick={() => setSalt(randomHex(16))}><Dice5 size={14} /> {t.randomBtn}</button>}><input className="input mono" value={salt} onChange={(e) => setSalt(e.target.value)} /></Field>
        <Field label={t.nPowerTwo}><input className="input" type="number" value={n} onChange={(e) => setN(Number(e.target.value))} /></Field>
        <Field label="r"><input className="input" type="number" min={1} value={r} onChange={(e) => setR(Number(e.target.value))} /></Field>
        <Field label="p"><input className="input" type="number" min={1} value={p} onChange={(e) => setP(Number(e.target.value))} /></Field>
        <Field label={t.outLenBytes}><input className="input" type="number" min={1} value={len} onChange={(e) => setLen(Number(e.target.value))} /></Field>
      </div>
      <Msg err={task.err} />
      <div className="toolbar"><button type="button" className="btn btn-primary" disabled={task.busy} onClick={() => task.run(async () => { setOut(''); setOut(toHex(await scrypt(utf8(pw), parseBytes(salt, 'hex'), n, r, p, len))); })}>{task.busy ? t.computing : t.computeScryptBtn}</button></div>
      <TextOut label={t.result + ' (hex)'} value={out} />
      <p className="text-mut small">{t.scryptNotice}</p>
    </div>
  );
}

function Pbkdf2Panel() {
  const { lang, t } = useCryptoI18n();
  const [pw, setPw] = useState('');
  const [salt, setSalt] = useState('');
  const [it, setIt] = useState(600000);
  const [hash, setHash] = useState<Pbkdf2Hash>('SHA-256');
  const [len, setLen] = useState(32);
  const [out, setOut] = useState('');
  const task = useTask();
  return (
    <div className="stack wide">
      <div className="grid2">
        <Field label="Password"><input className="input" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        <Field label={t.saltHex} hint={<button type="button" className="link-btn" onClick={() => setSalt(randomHex(16))}><Dice5 size={14} /> {t.randomBtn}</button>}><input className="input mono" value={salt} onChange={(e) => setSalt(e.target.value)} /></Field>
        <Field label={t.pbkdf2Iter}><input className="input" type="number" min={1} value={it} onChange={(e) => setIt(Number(e.target.value))} /></Field>
        <Field label={t.hashLabel}><select className="input" value={hash} onChange={(e) => setHash(e.target.value as Pbkdf2Hash)}><option>SHA-256</option><option>SHA-512</option><option>SHA-384</option><option>SHA-1</option></select></Field>
        <Field label={t.outLenBytes}><input className="input" type="number" min={1} value={len} onChange={(e) => setLen(Number(e.target.value))} /></Field>
      </div>
      <Msg err={task.err} warn={it < 100000 ? (lang === 'en' ? 'Iterations below 100,000 are considered low. OWASP recommends 600,000 for PBKDF2-HMAC-SHA256.' : 'Iterasi di bawah 100.000 dianggap rendah. OWASP menyarankan 600.000 untuk PBKDF2-HMAC-SHA256.') : null} />
      <div className="toolbar"><button type="button" className="btn btn-primary" disabled={task.busy} onClick={() => task.run(async () => { setOut(''); setOut(toHex(await pbkdf2(utf8(pw), parseBytes(salt, 'hex'), it, hash, len))); })}>{task.busy ? t.computing : (lang === 'en' ? 'Compute PBKDF2' : 'Hitung PBKDF2')}</button></div>
      <TextOut label={t.result + ' (hex)'} value={out} />
    </div>
  );
}

export default function KdfPanel() {
  const [sub, setSub] = useState<Sub>('argon2');
  return (
    <div>
      <Tabs tabs={[{ id: 'argon2', label: 'Argon2id' }, { id: 'bcrypt', label: 'bcrypt' }, { id: 'scrypt', label: 'scrypt' }, { id: 'pbkdf2', label: 'PBKDF2' }]} value={sub} onChange={setSub} />
      {sub === 'argon2' && <Argon2 />}
      {sub === 'bcrypt' && <Bcrypt />}
      {sub === 'scrypt' && <Scrypt />}
      {sub === 'pbkdf2' && <Pbkdf2Panel />}
    </div>
  );
}
