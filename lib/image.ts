// 판매 그림을 2:1로 맞추기. 미리 보기와 내려받는 그림이 같은 함수를 쓴다.
import type { Shot } from './core.ts'
export const OUT_W = 1920, OUT_H = 960
const FONT = '"Pretendard Variable",Pretendard,"Apple SD Gothic Neo",sans-serif'
export const jpg = (c: HTMLCanvasElement, q = 0.92) => new Promise<Blob>((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('jpg'))), 'image/jpeg', q))
export function canvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

/** 고른 사진을 보관할 크기로 줄인다. 긴 쪽 3000px까지 */
export async function shrink(f: Blob): Promise<{ blob: Blob; w: number }> {
  const b = await createImageBitmap(f), k = Math.min(1, 3000 / Math.max(b.width, b.height)), c = canvas(Math.max(1, Math.round(b.width * k)), Math.max(1, Math.round(b.height * k))), g = c.getContext('2d')!
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, c.width, c.height); b.close()
  return { blob: await jpg(c), w: c.width }
}
export function paint(c: HTMLCanvasElement, img: ImageBitmap, s: Shot) {
  const g = c.getContext('2d')!, W = c.width, H = c.height, k = (s.fit === 'cover' ? Math.max : Math.min)(W / img.width, H / img.height), w = img.width * k, h = img.height * k
  g.fillStyle = '#EDF2F5'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h)
  const t0 = s.cap.trim(); if (!t0) return
  const f = Math.round(W * 0.042); g.font = `800 ${f}px ${FONT}`
  let t = t0; while (g.measureText(t).width > W * 0.92 && t.length > 2) t = t.slice(0, -2) + '…'
  g.fillStyle = 'rgba(15,36,48,.92)'; g.fillRect(0, H - f * 2, W, f * 2); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, W * 0.04, H - f)
}
/** 가로에서 실제로 쓰이는 원본 폭. 꽉 채울 때 잘린 만큼은 빼지 않아도 폭은 그대로다. */
export async function exportShot(blob: Blob, s: Shot) { const b = await createImageBitmap(blob), c = canvas(OUT_W, OUT_H); paint(c, b, s); b.close(); return jpg(c) }
