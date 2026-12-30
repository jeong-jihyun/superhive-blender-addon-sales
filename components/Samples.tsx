'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { addSamples, isSample, sampleOf, SAMPLES } from '@/lib/samples'
import { dropFiles } from '@/lib/files'
import { sampleFiles } from '@/lib/sampleArt'
import Dialog from './Dialog'
import { useStore } from './store'

/** 예시 애드온 고르기: 하나씩 보기, 모두 넣기, 모두 지우기 */
export default function Samples() {
  const { ws, edit, say } = useStore(), router = useRouter(), [open, setOpen] = useState<'list' | 'del' | null>(null)
  const mine = ws.addons.filter(isSample), left = SAMPLES.filter(s => !sampleOf(ws, s.id))
  const add = (ids: string[]) => { const next = addSamples(ws, ids, Date.now(), () => crypto.randomUUID()); edit(w => ({ ...w, addons: [...next.addons.filter(a => !w.addons.some(x => x.id === a.id)), ...w.addons] })); void sampleFiles(next.addons.filter(a => !ws.addons.some(x => x.id === a.id))).catch(() => say('예시 그림을 만들지 못했어요')); return next }
  const see = (id: string) => { const a = sampleOf(ws, id) ?? sampleOf(add([id]), id); setOpen(null); if (a) router.push(`/addons/${a.id}`) }
  const wipe = () => {
    const ids = new Set(mine.map(a => a.id))
    edit(w => ({ ...w, addons: w.addons.filter(a => !ids.has(a.id)), removed: { ...w.removed, ...Object.fromEntries(w.addons.filter(a => ids.has(a.id)).map(a => [a.id, Math.max(Date.now(), a.updatedAt)])) } }))
    void dropFiles(mine); setOpen(null); say(`예시 ${ids.size}개를 지웠어요`); router.replace('/addons')
  }
  return <>
    <button className="btn s" onClick={() => setOpen('list')}>예시 애드온 {SAMPLES.length}개 보기</button>
    {open === 'list' && <Dialog label="예시 애드온" onClose={() => setOpen(null)}><div>
      <div className="row"><h2>예시 애드온 {SAMPLES.length}개</h2><button className="btn s m" onClick={() => setOpen(null)}>닫기</button></div>
      <p className="mu">실제로 등록한 것처럼 출처, 시험, 소개 글까지 채워져 있어요. 지어낸 애드온이라 판매하지는 않아요.</p>
      {left.length > 0 && <button className="btn" onClick={() => { add(left.map(s => s.id)); setOpen(null); say(`예시 ${left.length}개를 넣었어요`); router.push('/addons') }}>{left.length === SAMPLES.length ? `${left.length}개 모두 넣기` : `나머지 ${left.length}개 모두 넣기`}</button>}
      <div>{SAMPLES.map(s => <button className="li" key={s.id} onClick={() => see(s.id)}><span className="grow"><b style={{ display: 'block' }}>{s.name}</b><span className="mu" style={{ display: 'block' }}>{s.see}</span></span>{sampleOf(ws, s.id) && <span className="chip">넣음</span>}</button>)}</div>
      {mine.length > 0 && <button className="btn s d" onClick={() => setOpen('del')}>넣은 예시 {mine.length}개 모두 지우기</button>}
    </div></Dialog>}
    {open === 'del' && <Dialog key="del" label="예시 모두 지우기" onClose={() => setOpen(null)}><div><h2>예시 {mine.length}개를 지울까요?</h2><p>직접 등록한 애드온은 그대로 남아요. 예시는 언제든 다시 넣을 수 있어요.</p><div className="row"><button className="btn s" onClick={() => setOpen(null)}>취소</button><button className="btn" onClick={wipe}>지우기</button></div></div></Dialog>}
  </>
}
