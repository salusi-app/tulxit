// Jembatan browser: dekode gambar dan gambar ulang ke canvas (rotasi, skala) sebelum pemrosesan piksel.
import { planScale, processPixels, rotatedSize, type PixelOpts, type Rotation, type ScaleMode } from './pixels';

export interface RenderOpts extends PixelOpts { rotation: Rotation; scale: ScaleMode }

/** Dekode berkas gambar; orientasi EXIF diterapkan otomatis oleh createImageBitmap. */
export async function decodeImage(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file);
}

export function renderForOcr(src: ImageBitmap, o: RenderOpts, target?: HTMLCanvasElement): HTMLCanvasElement {
  const rot = rotatedSize(src.width, src.height, o.rotation);
  const { w, h } = planScale(rot.w, rot.h, o.scale);
  const canvas = target ?? document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('canvas 2D tidak tersedia');
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2); ctx.rotate((o.rotation * Math.PI) / 180);
  const sw = o.rotation === 90 || o.rotation === 270 ? h : w, sh = o.rotation === 90 || o.rotation === 270 ? w : h;
  ctx.drawImage(src, -sw / 2, -sh / 2, sw, sh);
  ctx.restore();
  const img = ctx.getImageData(0, 0, w, h);
  processPixels(img.data, o);
  ctx.putImageData(img, 0, 0);
  return canvas;
}
