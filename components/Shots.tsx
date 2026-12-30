'use client'
import { useEffect, useRef, useState } from 'react'
import { MAX_SHOTS, MIN_SHOT_W, NEED_SHOTS, type Addon, type Shot } from '@/lib/core'
import { delFile, getFile, putFile } from '@/lib/files'
import { paint, shrink } from '@/lib/image'
import { usePatch, useStore } from './store'

/** 저장된 그림을 2:1로 보여 준다. 다른 기기에서 올린 그림이면 이 기기에는 파일이 없다. */
function Preview({ s, n }: { s: Shot; n: number }) {
  const ref = useRef<HTMLCanvasElement>(null), [img, setImg] = useState<ImageBitmap | null | undefined>(undefined)
  useEffect(() => {
    let off = false
    const load = async () => { const b = await getFile(`shot:${s.id}`), i = b ? await createImageBitmap(b).catch(() => null) : null; if (!off) setImg(i); else i?.close() }
    void load(); addEventListener('as:files', load)
    return () => { off = true; removeEventListener('as:files', load) }
  }, [s.id])
  useEffect(() => { if (img && ref.current) { const c = ref.current, go = () => paint(c, img, s); go(); void document.fonts?.ready.then(go) } }, [img, s])
  return img === null ? <div className="shotp">이 그림은 올린 기기에만 있어요</div> : <canvas ref={ref} className="shotp" width={960} height={480} role="img" aria-label={`${n}번째 그림 미리 보기`} />
}

export default function Shots({ a }: { a: Addon }) {
  const patch = usePatch(), { say } = useStore(), [over, setOver] = useState(false), [busy, setBusy] = useState(false)
  const list = a.shots ?? [], left = NEED_SHOTS - list.length
  const set = (f: (l: Shot[]) => Shot[]) => patch(a.id, x => ({ shots: f(x.shots ?? []) }))
  const one = (id: string, v: Partial<Shot>) => set(l => l.map(s => (s.id === id ? { ...s, ...v } : s)))
  const move = (i: number, d: number) => set(l => { const c = [...l];[c[i], c[i + d]] = [c[i + d], c[i]]; return c })
  const add = async (files: File[]) => {
    if (!files.length || busy) return
    setBusy(true); const got: Shot[] = []; let bad = 0; const room = MAX_SHOTS - list.length
    for (const f of files.slice(0, room)) try { const { blob, w } = await shrink(f), id = crypto.randomUUID(); await putFile(`shot:${id}`, blob); got.push({ id, cap: '', fit: 'cover', w }) } catch { bad++ }
    if (got.length) set(l => [...l, ...got].slice(0, MAX_SHOTS))
    setBusy(false); say(bad ? `그림 ${bad}장을 읽지 못했어요` : files.length > room ? `${MAX_SHOTS}장까지 넣을 수 있어요` : `그림 ${got.length}장을 넣었어요`)
  }
  return <>
    <label className={`drop ${over ? 'on' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); void add([...e.dataTransfer.files]) }}>
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="8.5" cy="10" r="1.5" /><path d="M4 17l5-4 3 2 4-4 5 5" /></svg>
      <b>{busy ? '그림을 넣고 있어요' : '스크린샷 올리기'}</b><span className="mu">여러 장을 한 번에 고를 수 있어요. 2:1로 자동으로 맞춰요</span>
      <input type="file" accept="image/*" multiple disabled={busy} onChange={e => { const f = [...(e.target.files ?? [])]; e.target.value = ''; void add(f) }} />
    </label>
    <p className={`note ${left > 0 ? 'wa' : ''}`}>{left > 0 ? `지금 ${list.length}장이에요. Superhive에 올리려면 ${left}장이 더 필요해요.` : `${list.length}장이에요. Superhive에 필요한 ${NEED_SHOTS}장을 채웠어요.`}</p>
    {list.length > 0 && <div className="shots">{list.map((s, i) => <section className="card" key={s.id}>
      <div className="row"><h2>{i ? `그림 ${i + 1}` : '대표 그림'}</h2>{s.w < MIN_SHOT_W && <span className="chip wa">원본이 작아 흐려요</span>}</div>
      <Preview s={s} n={i + 1} />
      <button className="btn s m" style={{ width: '100%' }} onClick={() => one(s.id, { fit: s.fit === 'cover' ? 'contain' : 'cover' })}>{s.fit === 'cover' ? '전체가 보이게 바꾸기' : '화면에 꽉 차게 바꾸기'}</button>
      <label htmlFor={`cap-${s.id}`}>그림 위 글 (선택)<input id={`cap-${s.id}`} maxLength={60} placeholder="예: Before and after" value={s.cap} onChange={e => one(s.id, { cap: e.target.value })} /></label>
      <div className="acts"><button className="btn s m" disabled={!i} aria-label={`${i + 1}번째 그림 앞으로`} onClick={() => move(i, -1)}>앞으로</button><button className="btn s m" disabled={i === list.length - 1} aria-label={`${i + 1}번째 그림 뒤로`} onClick={() => move(i, 1)}>뒤로</button><button className="btn s m d" aria-label={`${i + 1}번째 그림 빼기`} onClick={() => { set(l => l.filter(x => x.id !== s.id)); void delFile(`shot:${s.id}`) }}>빼기</button></div>
    </section>)}</div>}
    {list.length > 0 && <p className="mu">Superhive는 그림 위 글을 권하지 않아요. 설명에 꼭 필요할 때만 넣고, 로고나 상표는 넣지 마세요.</p>}
  </>
}
