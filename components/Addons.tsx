'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { missing } from '@/lib/core'
import AddonForm from './AddonForm'
import Dialog from './Dialog'
import { useStore } from './store'

const day = (t: number) => new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(t)
export default function Addons({ id }: { id?: string }) {
  const { ws, edit, say } = useStore(), router = useRouter()
  const [q, setQ] = useState(''), [open, setOpen] = useState<'new' | 'edit' | 'del' | null>(null)
  const a = ws.addons.find(x => x.id === id), k = q.trim().toLowerCase()
  const list = ws.addons.filter(x => (x.name + ' ' + x.task).toLowerCase().includes(k))
  const chip = (n: number) => n ? <span className="chip wa">적을 내용 {n}건</span> : <span className="chip">기본 정보 완료</span>
  return <div className={`md ${id ? 'open' : ''}`}>
    <section className="lst stack">
      <div className="row"><h1>애드온</h1><button className="btn m" onClick={() => setOpen('new')}>새 애드온</button></div>
      {ws.addons.length > 0 && <input id="q" type="search" aria-label="애드온 검색" placeholder="이름이나 작업으로 검색" value={q} onChange={e => setQ(e.target.value)} />}
      {!ws.addons.length ? <div className="card"><h2>되풀이하는 작업부터 적어 볼까요</h2><p className="mu">손으로 반복하는 일을 하나 적으면 첫 애드온이 돼요.</p></div>
        : !list.length ? <p className="mu">찾는 애드온이 없어요.</p>
        : <div className="pick">{list.map(x => <Link key={x.id} href={`/addons/${x.id}`} className={`card ${x.id === id ? 'on' : ''}`} aria-current={x.id === id ? 'true' : undefined}><span className="row"><b className="el">{x.name}</b><span className="mu">v{x.version}</span></span><span className="mu el">{x.task || '아직 적지 않았어요'}</span>{chip(missing(x).length)}</Link>)}</div>}
    </section>
    <section className="det stack">
      {id && <Link href="/addons" className="back">목록으로</Link>}
      {a ? <>
        <div className="card"><div className="row"><h1 className="el">{a.name}</h1><button className="btn s m" onClick={() => setOpen('edit')}>고치기</button></div><p className="mu">v{a.version} · {day(a.updatedAt)}에 고침</p>
          <dl style={{ marginTop: 8 }}><div><dt>줄여 주는 반복 작업</dt><dd>{a.task || '아직 적지 않았어요'}</dd></div><div><dt>알려진 제한</dt><dd>{a.limits || '아직 적지 않았어요'}</dd></div></dl></div>
        <div className="card"><h2>다음에 열리는 기능</h2><p className="mu">출처와 라이선스, Blender 버전별 시험은 2단계에서 이 자리에 들어와요.</p></div>
        <button className="btn s d" onClick={() => setOpen('del')}>이 애드온 지우기</button>
      </> : <div className="card"><h2>{id ? '애드온을 찾을 수 없어요' : '애드온을 골라 주세요'}</h2><p className="mu">{id ? '지웠거나 다른 계정의 애드온일 수 있어요.' : '왼쪽에서 고르면 자세한 내용을 볼 수 있어요.'}</p></div>}
    </section>
    {open === 'new' && <AddonForm onClose={() => setOpen(null)} onSaved={x => router.push(`/addons/${x}`)} />}
    {open === 'edit' && a && <AddonForm addon={a} onClose={() => setOpen(null)} />}
    {open === 'del' && a && <Dialog label="애드온 지우기" onClose={() => setOpen(null)}><div><h2>{a.name}</h2><p>이 애드온을 지울까요? 지우면 되돌릴 수 없어요.</p><div className="row"><button className="btn s" onClick={() => setOpen(null)}>취소</button><button className="btn" onClick={() => { edit(w => ({ ...w, addons: w.addons.filter(x => x.id !== a.id), removed: { ...w.removed, [a.id]: Date.now() } })); setOpen(null); say('애드온을 지웠어요'); router.replace('/addons') }}>지우기</button></div></div></Dialog>}
  </div>
}
