// 브라우저에서 ZIP을 읽는다. 코드와 정보 파일만 풀고, 나머지는 이름만 본다. 파일은 기기 밖으로 나가지 않는다.
import { strFromU8, unzipSync } from 'fflate'
import type { Entry } from './scan.ts'
export const MAX_ZIP = 200 * 1024 * 1024
const want = (p: string) => /\.py$|(^|\/)blender_manifest\.toml$|(^|\/)(LICEN[CS]E|COPYING)[^/]*$/i.test(p)
export function readZip(bytes: Uint8Array): Entry[] {
  const all: Entry[] = []; let total = 0
  const got = unzipSync(bytes, { filter: f => {
    if (f.name.endsWith('/')) return false
    if (all.length >= 20000) throw new Error('many')
    all.push({ path: f.name.replace(/\\/g, '/') })
    const ok = want(f.name) && f.originalSize < 3e6 && (total += f.originalSize) < 6e7
    return ok
  } })
  const text = new Map(Object.entries(got).map(([k, v]) => [k.replace(/\\/g, '/'), strFromU8(v)]))
  return all.map(e => (text.has(e.path) ? { ...e, text: text.get(e.path) } : e))
}
export async function readFile(f: File): Promise<Entry[]> {
  if (f.size > MAX_ZIP) throw new Error('big')
  if (/\.py$/i.test(f.name)) return [{ path: f.name, text: await f.text() }]
  return readZip(new Uint8Array(await f.arrayBuffer()))
}
