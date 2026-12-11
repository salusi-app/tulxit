// Mesin OCR: pembungkus tipis Tesseract.js (dimuat malas saat dipakai) dan perencana lokasi aset.
// Aset (worker, inti WASM, data bahasa) bisa di-host sendiri di /ocr/ lewat `npm run ocr:assets`; tanpa itu Tesseract.js
// memakai CDN bawaannya (hanya berkas mesin/model yang diunduh; gambar tidak pernah dikirim ke mana pun).
export const OCR_BASE = '/ocr/';

export interface Lang { id: string; label: string }
/** `id` memakai kode Tesseract; kombinasi dipisah "+". Tiga pertama adalah aset yang disiapkan skrip secara bawaan. */
export const LANGS: Lang[] = [
  { id: 'eng', label: 'English' },
  { id: 'ind', label: 'Indonesia' },
  { id: 'ind+eng', label: 'Indonesia + English' },
  { id: 'ara', label: 'العربية (Arabic)' },
  { id: 'chi_sim', label: '简体中文 (Chinese, Simplified)' },
  { id: 'chi_tra', label: '繁體中文 (Chinese, Traditional)' },
  { id: 'deu', label: 'Deutsch (German)' },
  { id: 'fra', label: 'Français (French)' },
  { id: 'hin', label: 'हिन्दी (Hindi)' },
  { id: 'ita', label: 'Italiano (Italian)' },
  { id: 'jpn', label: '日本語 (Japanese)' },
  { id: 'kor', label: '한국어 (Korean)' },
  { id: 'nld', label: 'Nederlands (Dutch)' },
  { id: 'por', label: 'Português (Portuguese)' },
  { id: 'rus', label: 'Русский (Russian)' },
  { id: 'spa', label: 'Español (Spanish)' },
  { id: 'tha', label: 'ไทย (Thai)' },
  { id: 'tur', label: 'Türkçe (Turkish)' },
  { id: 'vie', label: 'Tiếng Việt (Vietnamese)' },
];
export const isLang = (v: unknown): v is string => typeof v === 'string' && LANGS.some((l) => l.id === v);

export type Psm = 'auto' | 'block' | 'line' | 'sparse';
/** Nilai tessedit_pageseg_mode: 3 = otomatis, 6 = satu blok, 7 = satu baris, 11 = teks tersebar. */
export const PSM_VALUE: Record<Psm, string> = { auto: '3', block: '6', line: '7', sparse: '11' };

export interface Manifest { worker: string; core: string; lang: string; langs: string[] }
const SAFE = /^[A-Za-z0-9._/-]+$/;
/** Validasi /ocr/manifest.json (dibuat skrip). Jalur harus relatif dan aman; bentuk yang salah dianggap tidak ada. */
export function parseManifest(raw: unknown): Manifest | null {
  if (!raw || typeof raw !== 'object') return null;
  const m = raw as Record<string, unknown>;
  const ok = (v: unknown): v is string => typeof v === 'string' && SAFE.test(v) && !v.includes('..') && !v.startsWith('/');
  if (!ok(m.worker) || !ok(m.core) || !ok(m.lang) || !Array.isArray(m.langs) || !m.langs.every((l) => typeof l === 'string' && /^[a-z_]+$/.test(l))) return null;
  return { worker: m.worker, core: m.core.replace(/\/+$/, ''), lang: m.lang.replace(/\/+$/, ''), langs: m.langs as string[] };
}

export interface AssetPlan { workerPath?: string; corePath?: string; langPath?: string; local: boolean }
/** Jalur WAJIB absolut: worker dimulai lewat Blob URL sehingga jalur relatif tidak dapat di-resolve. */
export function planAssets(langs: string[], manifest: Manifest | null, origin: string, base = OCR_BASE): AssetPlan {
  if (!manifest) return { local: false };
  const url = (p: string) => new URL(base + p, origin).href;
  const allLocal = langs.length > 0 && langs.every((l) => manifest.langs.includes(l));
  return { workerPath: url(manifest.worker), corePath: url(manifest.core), ...(allLocal ? { langPath: url(manifest.lang) } : {}), local: allLocal };
}

export async function loadManifest(fetcher: typeof fetch = fetch): Promise<Manifest | null> {
  try {
    const r = await fetcher(OCR_BASE + 'manifest.json', { cache: 'no-cache' });
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null;
    return parseManifest(await r.json());
  } catch { return null; }
}

export type Stage = 'core' | 'init' | 'lang' | 'recognize' | 'other';
export interface Progress { stage: Stage; value: number }
const STAGES: [RegExp, Stage][] = [[/core/i, 'core'], [/traineddata|language/i, 'lang'], [/initializ/i, 'init'], [/recogniz/i, 'recognize']];
/** Status logger Tesseract.js ("loading tesseract core", "recognizing text", ...) dipetakan ke tahap tetap. */
export function toProgress(m: { status?: string; progress?: number }): Progress {
  const stage = STAGES.find(([re]) => re.test(m.status ?? ''))?.[1] ?? 'other';
  const v = typeof m.progress === 'number' && Number.isFinite(m.progress) ? Math.min(1, Math.max(0, m.progress)) : 0;
  return { stage, value: v };
}

interface TessWorker {
  recognize(image: unknown): Promise<{ data: { text: string; confidence: number } }>;
  setParameters(p: Record<string, string>): Promise<unknown>;
  terminate(): Promise<unknown>;
}
type CreateWorker = (langs: string, oem: number, options: Record<string, unknown>) => Promise<TessWorker>;

export interface OcrResult { text: string; confidence: number; local: boolean }
export class Cancelled extends Error { constructor() { super('cancelled'); this.name = 'Cancelled'; } }

/** Satu worker dipakai ulang selama bahasa tidak berubah (memuat mesin dan data bahasa mahal). */
export class OcrSession {
  private worker: TessWorker | null = null;
  private key = '';
  private local = false;
  private onProgress: (p: Progress) => void = () => {};
  private cancel: ((e: Error) => void) | null = null;

  async recognize(image: HTMLCanvasElement, o: { lang: string; psm: Psm; manifest: Manifest | null }, onProgress: (p: Progress) => void): Promise<OcrResult> {
    this.onProgress = onProgress;
    const work = (async () => {
      if (!this.worker || this.key !== o.lang) {
        await this.dispose();
        const mod = (await import('tesseract.js')) as unknown as { createWorker?: CreateWorker; default?: { createWorker?: CreateWorker } };
        const createWorker = mod.createWorker ?? mod.default?.createWorker;
        if (!createWorker) throw new Error('tesseract.js: createWorker tidak ditemukan');
        const plan = planAssets(o.lang.split('+'), o.manifest, location.origin);
        const { local, ...paths } = plan;
        this.worker = await createWorker(o.lang, 1 /* OEM LSTM saja */, { ...paths, ...(paths.workerPath ? { workerBlobURL: false } : {}), logger: (m: { status?: string; progress?: number }) => this.onProgress(toProgress(m)) });
        this.key = o.lang; this.local = local;
      }
      await this.worker.setParameters({ tessedit_pageseg_mode: PSM_VALUE[o.psm], user_defined_dpi: '300' });
      const { data } = await this.worker.recognize(image);
      return { text: data.text ?? '', confidence: Number.isFinite(data.confidence) ? Math.round(data.confidence) : 0, local: this.local };
    })();
    const aborted = new Promise<never>((_, rej) => { this.cancel = rej; });
    try { return await Promise.race([work, aborted]); } finally { this.cancel = null; }
  }

  /** Batalkan proses berjalan: worker dihentikan dan dibuat ulang pada pemakaian berikutnya. */
  async abort() { this.cancel?.(new Cancelled()); await this.dispose(); }
  async dispose() { const w = this.worker; this.worker = null; this.key = ''; if (w) { try { await w.terminate(); } catch { /* abaikan */ } } }
}
