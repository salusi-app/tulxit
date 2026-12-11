'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import Tabs from '@/components/Tabs';
import { useApp } from '@/lib/context';
import { encodeQr, mailPayload, scanWarning, toSvg, vcardPayload, wifiPayload, type Ecc } from './lib/qr';
import { contrast, luminance, parseColor } from '../color/lib/color';
import { copyText } from '../formatter/ui';
import { qrDict } from './i18n';

type Kind = 'text' | 'wifi' | 'vcard' | 'email';
const HEX = /^#[0-9a-f]{6}$/i;

function download(blob: Blob, name: string) {
  const u = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  a.click();
  URL.revokeObjectURL(u);
}

function Make() {
  const { lang } = useApp();
  const d = qrDict[lang].make;

  const [kind, setKind] = useState<Kind>('text');
  const [text, setText] = useState('https://example.com');
  const [wifi, setWifi] = useState({ ssid: '', password: '', type: 'WPA' as 'WPA' | 'WEP' | 'nopass', hidden: false });
  const [vc, setVc] = useState({ first: '', last: '', phone: '', email: '', org: '', url: '' });
  const [mail, setMail] = useState({ to: '', subject: '', body: '' });
  const [ecc, setEcc] = useState<Ecc>('M');
  const [margin, setMargin] = useState(4);
  const [px, setPx] = useState(512);
  const [fg, setFg] = useState('#000000');
  const [bg, setBg] = useState('#ffffff');
  const [done, setDone] = useState('');

  const res = useMemo(() => {
    try {
      const payload = kind === 'text' ? text : kind === 'wifi' ? wifiPayload(wifi) : kind === 'vcard' ? vcardPayload(vc) : mailPayload(mail);
      if (!payload) return { qr: null, payload: '', err: '' };
      return { qr: encodeQr(payload, { ecc }), payload, err: '' };
    } catch (e) {
      return { qr: null, payload: '', err: e instanceof Error ? e.message : String(e) };
    }
  }, [kind, text, wifi, vc, mail, ecc]);

  const f = parseColor(fg), b = parseColor(bg);
  const warn = f && b ? scanWarning(luminance(f), luminance(b), contrast(f, b)) : null;
  const svg = res.qr && HEX.test(fg) && HEX.test(bg) ? toSvg(res.qr, { margin, fg, bg }) : '';
  const flash = (m: string) => { setDone(m); setTimeout(() => setDone(''), 1200); };

  function savePng() {
    if (!res.qr) return;
    const n = res.qr.size + margin * 2, scale = Math.max(1, Math.floor(px / n)), c = document.createElement('canvas');
    c.width = c.height = n * scale;
    const x = c.getContext('2d')!;
    x.fillStyle = bg;
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = fg;
    res.qr.modules.forEach((row, y) => row.forEach((on, xx) => { if (on) x.fillRect((xx + margin) * scale, (y + margin) * scale, scale, scale); }));
    c.toBlob((bl) => bl && download(bl, 'qr.png'), 'image/png');
  }

  const I = (label: string, v: string, set: (s: string) => void, type = 'text') => (
    <label className="field" key={label}>{label}<input className="input" type={type} aria-label={label} value={v} onChange={(e) => set(e.target.value)} /></label>
  );

  return (
    <div className="panes">
      <div className="stack" style={{ maxWidth: 'none' }}>
        <label className="inline">{d.type}
          <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
            <option value="text">{d.types.text}</option>
            <option value="wifi">{d.types.wifi}</option>
            <option value="vcard">{d.types.vcard}</option>
            <option value="email">{d.types.email}</option>
          </select>
        </label>
        {kind === 'text' && <label className="field">{d.content}<textarea className="editor small-editor" aria-label={d.contentAria} value={text} onChange={(e) => setText(e.target.value)} /></label>}
        {kind === 'wifi' && (
          <>
            {I(d.ssid, wifi.ssid, (s) => setWifi({ ...wifi, ssid: s }))}
            {wifi.type !== 'nopass' && I(d.password, wifi.password, (s) => setWifi({ ...wifi, password: s }))}
            <label className="inline">{d.security}
              <select value={wifi.type} onChange={(e) => setWifi({ ...wifi, type: e.target.value as 'WPA' | 'WEP' | 'nopass' })}>
                <option value="WPA">WPA/WPA2/WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">{d.securityOpen}</option>
              </select>
            </label>
            <label className="chk"><input type="checkbox" checked={wifi.hidden} onChange={(e) => setWifi({ ...wifi, hidden: e.target.checked })} /> {d.hiddenNet}</label>
          </>
        )}
        {kind === 'vcard' && (
          <>
            {I(d.firstName, vc.first, (s) => setVc({ ...vc, first: s }))}
            {I(d.lastName, vc.last, (s) => setVc({ ...vc, last: s }))}
            {I(d.phone, vc.phone, (s) => setVc({ ...vc, phone: s }))}
            {I(d.emailField, vc.email, (s) => setVc({ ...vc, email: s }))}
            {I(d.org, vc.org, (s) => setVc({ ...vc, org: s }))}
            {I(d.website, vc.url, (s) => setVc({ ...vc, url: s }))}
          </>
        )}
        {kind === 'email' && (
          <>
            {I(d.to, mail.to, (s) => setMail({ ...mail, to: s }))}
            {I(d.subject, mail.subject, (s) => setMail({ ...mail, subject: s }))}
            <label className="field">{d.emailBody}<textarea className="editor small-editor" aria-label={d.emailBodyAria} value={mail.body} onChange={(e) => setMail({ ...mail, body: e.target.value })} /></label>
          </>
        )}
        <div className="form-row">
          <label className="inline">{d.ecc}
            <select value={ecc} onChange={(e) => setEcc(e.target.value as Ecc)}>
              <option value="L">L (7%)</option>
              <option value="M">M (15%)</option>
              <option value="Q">Q (25%)</option>
              <option value="H">H (30%)</option>
            </select>
          </label>
          <label className="inline">{d.margin}<input className="input narrow" type="number" min={0} max={16} value={margin} onChange={(e) => setMargin(Math.min(16, Math.max(0, Number(e.target.value) || 0)))} aria-label={d.marginAria} /></label>
          <label className="inline">{d.pngSize}<input className="input narrow" type="number" min={64} max={4096} step={64} value={px} onChange={(e) => setPx(Math.min(4096, Math.max(64, Number(e.target.value) || 512)))} aria-label={d.pngSizeAria} /></label>
        </div>
        <div className="form-row">
          <label className="inline">{d.fgColor}<input type="color" aria-label={d.fgColor} value={fg} onChange={(e) => setFg(e.target.value)} /></label>
          <label className="inline">{d.bgColor}<input type="color" aria-label={d.bgColor} value={bg} onChange={(e) => setBg(e.target.value)} /></label>
        </div>
        {warn && <p className="warn" role="status">{warn}</p>}
      </div>
      <div>
        {res.err && <p className="status err" role="alert">{res.err}</p>}
        <div className="qr-box" aria-live="polite">
          {svg ? <div style={{ width: 'min(100%, 340px)' }} dangerouslySetInnerHTML={{ __html: svg }} /> : <span className="text-mut">{d.emptyPrompt}</span>}
        </div>
        {res.qr && (
          <p className="text-mut small">{d.info(res.qr.version, res.qr.size, res.qr.ecc, res.qr.ecc !== ecc, res.qr.mode)}</p>
        )}
        <div className="toolbar">
          <button type="button" className="btn" disabled={!svg} onClick={() => download(new Blob([svg], { type: 'image/svg+xml' }), 'qr.svg')}><Download size={16} /> SVG</button>
          <button type="button" className="btn" disabled={!svg} onClick={savePng}><Download size={16} /> PNG</button>
          <button type="button" className="btn" disabled={!res.payload} onClick={async () => { flash((await copyText(res.payload)) ? d.copiedPayload : d.copyFailed); }}>{d.copyPayload}</button>
          {done && <span role="status" className="text-mut small">{done}</span>}
        </div>
        <p className="text-mut small">{d.footnote}</p>
      </div>
    </div>
  );
}

// BarcodeDetector
type Detector = { detect: (s: ImageBitmapSource) => Promise<{ rawValue: string }[]> };
const getDetector = (): Detector | null => {
  const B = (globalThis as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
  return B ? new B({ formats: ['qr_code'] }) : null;
};

function Read() {
  const { lang } = useApp();
  const d = qrDict[lang].read;

  const [supported, setSupported] = useState<boolean | null>(null);
  const [result, setResult] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [cam, setCam] = useState(false);
  const video = useRef<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);

  useEffect(() => {
    setSupported(!!getDetector());
    return () => stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setCam(false);
  }

  async function fromFile(file: File) {
    const detector = getDetector();
    if (!detector) return;
    try {
      const bmp = await createImageBitmap(file);
      const r = await detector.detect(bmp);
      bmp.close();
      setResult(r.map((x) => x.rawValue));
      setMsg(r.length ? '' : d.noQrFound);
    } catch {
      setMsg(d.readError);
    }
  }

  async function startCam() {
    const detector = getDetector();
    if (!detector) return;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      stream.current = s;
      setCam(true);
      setMsg('');
      await new Promise((r) => setTimeout(r, 50));
      const v = video.current!;
      v.srcObject = s;
      await v.play();
      const loop = async () => {
        if (!stream.current) return;
        try {
          const r = await detector.detect(v);
          if (r.length) {
            setResult(r.map((x) => x.rawValue));
            stop();
            return;
          }
        } catch { /* frame not ready */ }
        setTimeout(loop, 250);
      };
      loop();
    } catch (e) {
      setMsg(e instanceof DOMException && e.name === 'NotAllowedError' ? d.camDenied : d.camUnavailable);
      stop();
    }
  }

  if (supported === null) return null;
  if (!supported) {
    return (
      <div className="callout">
        <p><b>{d.notSupportedTitle}</b> {d.notSupportedBody}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="toolbar" style={{ rowGap: 8 }}>
        <label className="btn" style={{ cursor: 'pointer' }}>
          {d.chooseImage}
          <input type="file" accept="image/*" hidden aria-label={d.chooseImageAria} onChange={(e) => { const f = e.target.files?.[0]; if (f) fromFile(f); e.target.value = ''; }} />
        </label>
        {!cam ? (
          <button type="button" className="btn" onClick={startCam}>{d.scanCamera}</button>
        ) : (
          <button type="button" className="btn" onClick={stop}>{d.stopCamera}</button>
        )}
      </div>
      {cam && <video ref={video} muted playsInline aria-label={d.camPreviewAria} style={{ width: '100%', maxWidth: 420, borderRadius: 12, marginTop: 8 }} />}
      {msg && <p className="status err" role="alert">{msg}</p>}
      {result.map((r, i) => (
        <div key={i} className="stack" style={{ marginTop: 12 }}>
          <div className="pw-row" aria-label={d.qrAria(i + 1)}>{r}</div>
          {/^https?:\/\//i.test(r) && <p className="warn">{d.linkWarn}</p>}
          <div className="toolbar">
            <button type="button" className="btn" onClick={() => copyText(r)}>{d.copy}</button>
            {/^https?:\/\//i.test(r) && <a className="btn" href={r} target="_blank" rel="noopener noreferrer nofollow">{d.openLink}</a>}
          </div>
        </div>
      ))}
      <p className="text-mut small">{d.footnote}</p>
    </div>
  );
}

export default function Qr() {
  const { lang } = useApp();
  const d = qrDict[lang];
  const [tab, setTab] = useState<'make' | 'read'>('make');

  return (
    <div>
      <Tabs
        tabs={[
          { id: 'make' as const, label: d.tabs.make },
          { id: 'read' as const, label: d.tabs.read },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'make' ? <Make /> : <Read />}
    </div>
  );
}
