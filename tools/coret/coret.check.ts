// Uji logika Coret-coret (data, validasi, penggambaran) dengan konteks kanvas tiruan. Jalankan: npm run check:coret
import { eq, finish } from '../formatter/check-util';
import { COLORS, LINE_HEIGHT, MAX_OPS, MAX_POINTS_PER_STROKE, MAX_TEXT_CHARS, PAGE_MAX, addPoint, contentBounds, exportRect, drawAll, drawDot, drawLabel, drawLastSegment, drawStroke, eraserWidth, fontCss, fontFamily, parseOps, penWidth, textPx, totalPoints, type Label, type Op, type Stroke } from './lib/draw';

type Call = [string, ...unknown[]];
function fake() {
  const calls: Call[] = []; const props: Record<string, unknown> = {};
  const target: Record<string, unknown> = {};
  const ctx = new Proxy(target, {
    get(_t, k: string) { if (k in props) return props[k]; return (...a: unknown[]) => { calls.push([k, ...a]); }; },
    set(_t, k: string, v) { props[k] = v; calls.push([`set:${k}`, v]); return true; },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls, props };
}
const s = (p: number[], o: Partial<Stroke> = {}): Stroke => ({ k: 's', e: false, c: '#e03131', w: 4, p, ...o });
const names = (c: Call[]) => c.map((x) => x[0]);

// --- ukuran dan font
eq('pen/eraser/teks mengikuti ukuran', [penWidth(4), eraserWidth(4), textPx(4), textPx(24)], [4, 12, 22, 54]);
eq('font: Comic Sans pertama, cadangan cursive', fontFamily().split(', ').slice(0, 2).concat(fontFamily().split(', ').slice(-1)), ["'Comic Sans MS'", "'Comic Sans'", 'cursive']);
eq('font: extra disisipkan setelah Comic Sans', fontFamily("'__Comic_Neue_x'").split(', ').indexOf("'__Comic_Neue_x'"), 2);
eq('fontCss', fontCss(20), `20px ${fontFamily()}`);
eq('palet: 10 warna hex unik', [COLORS.length, new Set(COLORS).size, COLORS.every((c) => /^#[0-9a-f]{6}$/.test(c))], [10, 10, true]);

// --- parseOps: data valid utuh
const good: Op[] = [s([10, 10, 20.5, 30]), s([5, 5], { e: true, w: 12 }), { k: 't', c: '#1971c2', s: 22, x: 100, y: 50, t: 'Halo\ndunia 😀' }];
eq('parseOps: data valid tidak berubah', parseOps(JSON.parse(JSON.stringify(good))), good);
eq('parseOps: bukan array -> []', [parseOps(null), parseOps({}), parseOps('x'), parseOps(5), parseOps(undefined)], [[], [], [], [], []]);
eq('parseOps: elemen rusak dibuang, sisanya selamat', parseOps([null, 5, 'x', [], { k: 'z' }, good[0], { k: 's' }, { k: 's', w: 4, p: 'x' }, { k: 's', w: 4, p: [1] }, { k: 't', t: 'tanpa posisi' }]), [good[0]]);
eq('parseOps: warna tidak valid -> default (tidak ada injeksi CSS)', parseOps([{ k: 's', e: false, c: 'red; background:url(x)', w: 4, p: [1, 1, 2, 2] }, { k: 's', c: '#GGGGGG', w: 4, p: [1, 1] }, { k: 't', c: '</style>', s: 20, x: 1, y: 1, t: 'a' }]).map((o) => o.c), ['#1d2330', '#1d2330', '#1d2330']);
eq('parseOps: warna dinormalkan huruf kecil', parseOps([{ k: 's', c: '#AABBCC', w: 4, p: [1, 1] }])[0].c, '#aabbcc');
eq('parseOps: angka di luar batas dijepit; NaN/Infinity/string memotong titik', (() => { const o = parseOps([{ k: 's', c: '#000000', w: 9999, p: [1e9, -1e9, 5, 5, NaN, 1, 7, 7] }])[0] as Stroke; return [o.w, o.p]; })(), [120, [PAGE_MAX + 50, -50, 5, 5]]);
eq('parseOps: lebar nol/negatif/NaN -> coretan dibuang', parseOps([{ k: 's', w: NaN, p: [1, 1] }, { k: 's', w: 'a', p: [1, 1] }]).length, 0);
eq('parseOps: koordinat ganjil dipangkas', (parseOps([{ k: 's', w: 4, p: [1, 2, 3, 4, 5] }])[0] as Stroke).p, [1, 2, 3, 4]);
eq('parseOps: teks dibersihkan, dibatasi, tanpa karakter kontrol', (() => { const o = parseOps([{ k: 't', c: '#000000', s: 20, x: 1, y: 1, t: 'a\u0000b\u0007c\nd' + 'x'.repeat(1000) }])[0] as Label; return [o.t.slice(0, 5), o.t.length]; })(), ['abc\nd', MAX_TEXT_CHARS]);
eq('parseOps: teks kosong/spasi dibuang; ukuran font dijepit', [parseOps([{ k: 't', s: 20, x: 1, y: 1, t: '   ' }]).length, (parseOps([{ k: 't', s: 9999, x: 1, y: 1, t: 'a' }])[0] as Label).s, (parseOps([{ k: 't', s: 1, x: 1, y: 1, t: 'a' }])[0] as Label).s], [0, 160, 8]);
eq('parseOps: batas jumlah op', parseOps(Array.from({ length: MAX_OPS + 500 }, () => ({ k: 's', w: 4, p: [1, 1] }))).length, MAX_OPS);
eq('parseOps: batas titik per coretan', (parseOps([{ k: 's', w: 4, p: Array.from({ length: MAX_POINTS_PER_STROKE * 2 + 100 }, (_, i) => i % 1000) }])[0] as Stroke).p.length, MAX_POINTS_PER_STROKE * 2);
eq('parseOps: batas total titik menghentikan pembacaan', (() => { const big = { k: 's', w: 4, p: Array.from({ length: MAX_POINTS_PER_STROKE * 2 }, (_, i) => (i % 500)) }; return parseOps(Array.from({ length: 200 }, () => big)).length; })() <= 76, true);
eq('parseOps: prototype pollution diabaikan', (() => { const o = JSON.parse('[{"k":"s","w":4,"p":[1,1],"__proto__":{"polluted":1},"constructor":{"x":1}}]'); parseOps(o); return ({} as Record<string, unknown>).polluted; })(), undefined);
eq('parseOps: koordinat dibulatkan 1 desimal', (parseOps([{ k: 's', w: 4, p: [1.23456, 2.98765] }])[0] as Stroke).p, [1.2, 3]);
eq('totalPoints', totalPoints(good), 2 + 1 + 1);

// --- addPoint
{
  const st = s([10, 10]);
  eq('addPoint: terlalu dekat diabaikan', [addPoint(st, 10.3, 10.3), st.p.length], [false, 2]);
  eq('addPoint: cukup jauh ditambahkan (dibulatkan)', [addPoint(st, 15.55, 12), st.p], [true, [10, 10, 15.6, 12]]);
  const big = s(Array.from({ length: MAX_POINTS_PER_STROKE * 2 }, (_, i) => i)); eq('addPoint: batas panjang coretan', [addPoint(big, 99999, 1), big.p.length], [false, MAX_POINTS_PER_STROKE * 2]);
}

// --- penggambaran
{
  const f = fake(); drawDot(f.ctx, s([5, 6], { w: 10 }));
  eq('drawDot: bulatan berjari-jari w/2, diisi, state disimpan/dipulihkan', [names(f.calls).filter((n) => !n.startsWith('set:')), f.calls.find((c) => c[0] === 'arc')], [['save', 'beginPath', 'arc', 'fill', 'restore'], ['arc', 5, 6, 5, 0, Math.PI * 2]]);
}
{
  const f = fake(); drawStroke(f.ctx, s([0, 0, 10, 10, 20, 0, 30, 10]));
  const q = f.calls.filter((c) => c[0] === 'quadraticCurveTo');
  eq('drawStroke: kurva kuadratik lewat titik tengah, berakhir di titik terakhir', [q.length, q[0].slice(1), q[1].slice(1), f.calls.find((c) => c[0] === 'lineTo')!.slice(1)], [2, [10, 10, 15, 5], [20, 0, 25, 5], [30, 10]]);
  eq('drawStroke: gaya garis (merah, bulat, normal)', [f.props.strokeStyle, f.props.lineWidth, f.props.lineCap, f.props.lineJoin, f.props.globalCompositeOperation], ['#e03131', 4, 'round', 'round', 'source-over']);
}
{
  const f = fake(); drawStroke(f.ctx, s([0, 0, 50, 50], { e: true, w: 12 }));
  eq('penghapus: destination-out, lebar tersendiri, tanpa warna pengguna', [f.props.globalCompositeOperation, f.props.strokeStyle, f.props.lineWidth], ['destination-out', '#000000', 12]);
}
{
  const f = fake(); drawStroke(f.ctx, s([7, 8]));
  eq('drawStroke: satu titik = bulatan', f.calls.some((c) => c[0] === 'arc'), true);
  const g = fake(); drawStroke(g.ctx, s([])); eq('drawStroke: kosong tidak menggambar', g.calls.length, 0);
}
{
  const f = fake(); drawLastSegment(f.ctx, s([0, 0, 10, 10]));
  eq('drawLastSegment: 2 titik = garis lurus', [f.calls.find((c) => c[0] === 'moveTo')!.slice(1), f.calls.find((c) => c[0] === 'lineTo')!.slice(1)], [[0, 0], [10, 10]]);
  const g = fake(); drawLastSegment(g.ctx, s([0, 0, 10, 10, 20, 0]));
  eq('drawLastSegment: 3+ titik = lengkung dari titik tengah sebelumnya', [g.calls.find((c) => c[0] === 'moveTo')!.slice(1), g.calls.find((c) => c[0] === 'quadraticCurveTo')!.slice(1)], [[5, 5], [10, 10, 15, 5]]);
  const h = fake(); drawLastSegment(h.ctx, s([1, 1])); eq('drawLastSegment: <2 titik tidak menggambar', h.calls.length, 0);
}
{
  const f = fake(); drawLabel(f.ctx, { k: 't', c: '#1971c2', s: 20, x: 100, y: 40, t: 'baris1\nbaris2' }, "'__Comic_Neue_x'");
  const ft = f.calls.filter((c) => c[0] === 'fillText');
  eq('drawLabel: tiap baris digambar dengan jarak 1,25 x ukuran', ft.map((c) => c.slice(1)), [['baris1', 100, 40], ['baris2', 100, 40 + 20 * LINE_HEIGHT]]);
  eq('drawLabel: font Comic Sans + extra, warna, anchor atas-kiri', [String(f.props.font).startsWith("20px 'Comic Sans MS', 'Comic Sans', '__Comic_Neue_x'"), f.props.fillStyle, f.props.textBaseline, f.props.textAlign, f.props.globalCompositeOperation], [true, '#1971c2', 'top', 'left', 'source-over']);
}
{
  const f = fake(); drawAll(f.ctx, [s([0, 0, 5, 5]), { k: 't', c: '#000000', s: 20, x: 1, y: 1, t: 'x' }, s([1, 1, 9, 9], { e: true })]);
  const order = f.calls.filter((c) => ['stroke', 'fillText'].includes(c[0] as string)).map((c) => c[0]);
  eq('drawAll: urutan data dipertahankan (penghapus setelah teks menghapus teks)', order, ['stroke', 'fillText', 'stroke']);
}

// --- batas isi dan area ekspor
{
  const f = fake(); const withMeasure = new Proxy(f.ctx as object, { get(t, k: string) { if (k === 'measureText') return (s: string) => ({ width: s.length * 10 }); return (f.ctx as unknown as Record<string, unknown>)[k]; }, set(t, k: string, v) { (f.ctx as unknown as Record<string, unknown>)[k] = v; return true; } }) as unknown as CanvasRenderingContext2D;
  eq('contentBounds: kosong -> null', contentBounds(withMeasure, []), null);
  eq('contentBounds: coretan memperhitungkan setengah lebar garis', contentBounds(withMeasure, [s([10, 20, 110, 70], { w: 10 })]), { x0: 5, y0: 15, x1: 115, y1: 75 });
  eq('contentBounds: penghapus tidak dihitung sebagai isi', contentBounds(withMeasure, [s([0, 0, 900, 900], { e: true, w: 50 })]), null);
  eq('contentBounds: teks diukur (lebar terpanjang x tinggi baris x 1,25)', contentBounds(withMeasure, [{ k: 't', c: '#000000', s: 20, x: 100, y: 50, t: 'ab\nabcd' }]), { x0: 100, y0: 50, x1: 140, y1: 50 + 2 * 20 * LINE_HEIGHT });
  eq('contentBounds: gabungan beberapa elemen', contentBounds(withMeasure, [s([0, 0, 10, 10], { w: 2 }), s([500, 400, 510, 410], { w: 2 })]), { x0: -1, y0: -1, x1: 511, y1: 411 });
}
eq('exportRect: tanpa isi -> persis ukuran kanvas', exportRect(null, 1000, 600), { x: 0, y: 0, w: 1000, h: 600 });
eq('exportRect: isi muat di dalam kanvas -> persis ukuran kanvas (padding tidak memperlebar)', exportRect({ x0: 5, y0: 5, x1: 995, y1: 595 }, 1000, 600), { x: 0, y: 0, w: 1000, h: 600 });
eq('exportRect: isi melewati tepi kanan/bawah -> area melebar + padding', exportRect({ x0: 100, y0: 100, x1: 1500, y1: 900 }, 1000, 600), { x: 0, y: 0, w: 1524, h: 924 });
eq('exportRect: isi melewati tepi kiri/atas -> bergeser (koordinat negatif)', exportRect({ x0: -30, y0: -10, x1: 200, y1: 200 }, 1000, 600), { x: -50, y: -34, w: 1050, h: 634 });
eq('exportRect: dibatasi PAGE_MAX', exportRect({ x0: 0, y0: 0, x1: 1e9, y1: 1e9 }, 1000, 600).w <= PAGE_MAX + 50, true);
finish();
