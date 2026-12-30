'use client'
import { useEffect, useState } from 'react'
import { blockers, draft, NEED_SHOTS, report, type Addon } from '@/lib/core'
import { getFile } from '@/lib/files'
import { useStore } from './store'

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'addon'
/** 판매 자료 한 번에 받기: 소개 글, 그림, 검사 결과, 애드온 ZIP을 묶는다. */
export default function Pack({ a }: { a: Addon }) {
  const { ws, say } = useStore(), [have, setHave] = useState<{ zip: boolean; shots: number } | null>(null), [busy, setBusy] = useState(false)
  const shots = a.shots ?? [], keys = shots.map(s => s.id).join()
  useEffect(() => {
    let off = false
    const look = async () => { const z = await getFile(`zip:${a.id}`), g = await Promise.all(keys.split(',').filter(Boolean).map(k => getFile(`shot:${k}`))); if (!off) setHave({ zip: !!z, shots: g.filter(Boolean).length }) }
    void look(); addEventListener('as:files', look)
    return () => { off = true; removeEventListener('as:files', look) }
  }, [a.id, keys, a.scan?.at])
  const en = draft(a, ws.versions, 'en'), gap = /\((not|no) /.test(en), n = have?.shots ?? 0, left = blockers(a, ws.versions).length
  const rows: [string, string, string, boolean][] = [
    ['영어 소개 글', 'listing-en.txt', gap ? '빈칸 있음' : '준비됨', !gap],
    ['한국어 소개 글', 'listing-ko.txt', '준비됨', true],
    ['판매 그림', 'images 폴더, JPG 1920×960', !shots.length ? '없음' : n < shots.length ? `${shots.length}장 중 ${n}장` : `${n}장`, n >= NEED_SHOTS && n === shots.length],
    ['검사 결과', 'check.txt', a.scan ? '준비됨' : '없음', !!a.scan],
    ['애드온 ZIP', a.scan?.file ?? '파일 검사에서 올려 주세요', have?.zip ? '준비됨' : a.scan ? '이 기기에 없음' : '없음', !!have?.zip],
  ]
  const save = async () => {
    setBusy(true)
    try {
      const [{ zipSync, strToU8 }, { exportShot }] = await Promise.all([import('fflate'), import('@/lib/image')])
      const out: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = { 'listing-en.txt': strToU8(en), 'listing-ko.txt': strToU8(draft(a, ws.versions, 'ko')) }, raw = async (b: Blob): Promise<[Uint8Array, { level: 0 }]> => [new Uint8Array(await b.arrayBuffer()), { level: 0 }]
      if (a.scan) out['check.txt'] = strToU8(report(a))
      await document.fonts?.ready
      let i = 0; for (const s of shots) { const b = await getFile(`shot:${s.id}`); if (b) { i++; out[`images/${String(i).padStart(2, '0')}${i === 1 ? '-featured' : ''}.jpg`] = await raw(await exportShot(b, s)) } }
      const z = await getFile(`zip:${a.id}`); if (z && a.scan) out[a.scan.file.replace(/[\\/]/g, '_')] = await raw(z)
      const u = URL.createObjectURL(new Blob([zipSync(out) as BlobPart], { type: 'application/zip' })), l = document.createElement('a')
      l.href = u; l.download = `${slug(a.name)}-${a.version}-sale-kit.zip`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 60000)
      say('판매 자료를 묶었어요')
    } catch { say('묶지 못했어요. 그림 수를 줄이거나 다시 눌러 주세요') }
    setBusy(false)
  }
  return <section className="card"><h2>판매 자료 한 번에 받기</h2>
    <div>{rows.map(([t, f, s, ok]) => <div className="li" key={t}><span className="grow"><b className="el">{t}</b><span className="mu el">{f}</span></span><span className={`chip ${ok ? '' : 'wa'}`}>{s}</span></div>)}</div>
    {left > 0 && <p className="note wa">아직 {left}건이 남아 있어요. 지금 받아서 미리 볼 수는 있지만, 다 끝낸 뒤에 올려 주세요.</p>}
    <button className="btn" disabled={busy || !have} onClick={() => void save()}>{busy ? '묶고 있어요' : '판매 자료 내려받기'}</button>
    <p className="mu">Superhive에 자동으로 올리지는 않아요. 받은 자료를 판매자 화면에 직접 넣어 주세요.</p>
  </section>
}
