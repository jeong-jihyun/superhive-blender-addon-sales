// 예시 애드온의 판매 그림과 ZIP을 이 기기에 만든다. 실제 화면을 찍은 것이 아니라 그린 그림이다.
import type { Addon } from './core.ts'
import { putFile } from './files.ts'
import { canvas, jpg } from './image.ts'
import { SAMPLES, sampleZip, shotTitles } from './samples.ts'
const TONES = [['#F8C792', '#F2A65A', '#D9863A'], ['#9CC4D8', '#5E97B3', '#3E748F'], ['#B8D8B0', '#82B378', '#5D8F55'], ['#E6B3B8', '#CC7C85', '#A85A64']]
function art(a: Addon, title: string, n: number, seed: number) {
  const c = canvas(1920, 960), g = c.getContext('2d')!, F = '"Pretendard Variable",Pretendard,sans-serif'
  const poly = (col: string, p: number[][]) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill() }
  const cube = (x: number, y: number, s: number, t: string[]) => { const q = (l: number[][]) => l.map(([i, j]) => [x + i * s, y + j * s]); poly(t[0], q([[0, -1], [.87, -.5], [0, 0], [-.87, -.5]])); poly(t[1], q([[-.87, -.5], [0, 0], [0, 1], [-.87, .5]])); poly(t[2], q([[.87, -.5], [0, 0], [0, 1], [.87, .5]])) }
  g.fillStyle = '#2B2F33'; g.fillRect(0, 0, 1920, 960); g.strokeStyle = '#363B40'; g.lineWidth = 2
  for (let i = -960; i < 1920; i += 96) { g.beginPath(); g.moveTo(i, 960); g.lineTo(i + 1920, 0); g.moveTo(i, 0); g.lineTo(i + 1920, 960); g.stroke() }
  const k = 2 + ((seed + n) % 4); for (let i = 0; i < k; i++) cube(700 + (i - (k - 1) / 2) * 300, 500 + ((i + n) % 2) * 60, 150 - k * 8, TONES[(seed + i * (n % 2 ? 1 : 2)) % 4])
  g.fillStyle = '#1E2124'; g.fillRect(1380, 0, 540, 960); g.fillStyle = '#fff'; g.font = `800 40px ${F}`; g.fillText(a.scan!.name, 1424, 104); g.fillStyle = '#AEB8BF'; g.font = `500 30px ${F}`; g.fillText(title, 1424, 156)
  a.scan!.ops.slice(0, 4).forEach((o, i) => { g.fillStyle = i === n % Math.max(1, a.scan!.ops.length) ? '#F2A65A' : '#3A4046'; g.beginPath(); g.roundRect(1424, 216 + i * 108, 452, 84, 14); g.fill(); g.fillStyle = i === n % Math.max(1, a.scan!.ops.length) ? '#0F2430' : '#fff'; g.font = `700 32px ${F}`; g.fillText(o.label, 1456, 269 + i * 108) })
  return jpg(c)
}
export async function sampleFiles(list: Addon[]) {
  await document.fonts?.ready
  for (const a of list) {
    const i = SAMPLES.findIndex(s => s.name === a.scan?.name); if (i < 0) continue
    await putFile(`zip:${a.id}`, new Blob([sampleZip(SAMPLES[i].id) as BlobPart], { type: 'application/zip' }))
    const t = shotTitles(a); for (const [n, s] of (a.shots ?? []).entries()) await putFile(`shot:${s.id}`, await art(a, t[n] ?? '', n, i))
  }
  dispatchEvent(new Event('as:files'))
}
