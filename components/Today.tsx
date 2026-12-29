'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { missing, todos } from '@/lib/core'
import AddonForm from './AddonForm'
import { useStore } from './store'

export default function Today() {
  const { ws } = useStore(), router = useRouter(), [open, setOpen] = useState(false)
  const t = todos(ws), n = t[0]
  return <div className="stack">
    <section className="hero">
      {!ws.addons.length ? <><h1>되풀이하는 작업부터<br />적어 볼까요</h1><p>손으로 반복하는 일을 적으면 첫 애드온이 돼요.</p></>
        : n ? <><p>이어서 할 일</p><h1>{n.addon.name}</h1><p>{n.text}</p></>
        : <><h1>기본 정보를 모두 적었어요</h1><p>출처 확인과 버전 시험은 2단계에서 열려요.</p></>}
      {n ? <Link className="btn" href={`/addons/${n.addon.id}`}>이어서 하기</Link> : <button className="btn" onClick={() => setOpen(true)}>{ws.addons.length ? '새 애드온 등록' : '첫 애드온 등록'}</button>}
    </section>
    {ws.addons.length > 0 && <div className="two">
      <section className="card"><h2>남은 일 {t.length}건</h2>{t.length ? <div>{t.slice(0, 5).map(x => <Link className="li" key={x.addon.id + x.text} href={`/addons/${x.addon.id}`}><span className="grow"><b className="el">{x.text}</b><span className="mu el">{x.addon.name}</span></span></Link>)}</div> : <p className="mu">남은 일이 없어요.</p>}</section>
      <section className="card"><h2>내 애드온 {ws.addons.length}개</h2><div>{ws.addons.slice(0, 5).map(a => <Link className="li" key={a.id} href={`/addons/${a.id}`}><span className="grow"><b className="el">{a.name}</b><span className="mu el">v{a.version}</span></span>{missing(a).length ? <span className="chip wa">적을 내용 {missing(a).length}건</span> : <span className="chip">기본 정보 완료</span>}</Link>)}</div></section>
    </div>}
    {open && <AddonForm onClose={() => setOpen(false)} onSaved={x => router.push(`/addons/${x}`)} />}
  </div>
}
