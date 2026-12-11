// Ekspor SVG ke PNG di browser (canvas) dan unduh/salin. Tidak ada data yang keluar dari browser.
export const MAX_PX = 16000;

export function svgSize(svg: string): { w: number; h: number } {
  const w = /<svg[^>]*\swidth="([\d.]+)"/.exec(svg), h = /<svg[^>]*\sheight="([\d.]+)"/.exec(svg);
  if (!w || !h) throw new Error('SVG tanpa ukuran.');
  return { w: Number(w[1]), h: Number(h[1]) };
}
export const svgDataUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

export async function svgToPngBlob(svg: string, scale: number): Promise<Blob> {
  const { w, h } = svgSize(svg);
  if (w * scale > MAX_PX || h * scale > MAX_PX) throw new Error(`Gambar terlalu besar untuk skala ${scale}x (maks ${MAX_PX}px). Pilih skala lebih kecil.`);
  const img = new Image();
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('Gagal memuat SVG ke canvas.')); img.src = svgDataUrl(svg); });
  const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const ctx = c.getContext('2d'); if (!ctx) throw new Error('Canvas tidak tersedia.');
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Gagal membuat PNG.'))), 'image/png'));
}

export function downloadBlob(name: string, blob: Blob) { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }
export const downloadText = (name: string, text: string, type: string) => downloadBlob(name, new Blob([text], { type }));

/** Salin PNG ke clipboard; false bila browser tidak mendukung ClipboardItem. */
export async function copyPng(blob: Blob): Promise<boolean> {
  try { if (typeof ClipboardItem === 'undefined') return false; await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return true; } catch { return false; }
}
