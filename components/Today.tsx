'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { blockers, testState, type Addon, type Blocker } from '@/lib/core'
import AddonForm from './AddonForm'
import Samples from './Samples'
import { Drop } from './Scan'
import { Bar, StatusChip } from './Status'
import { useStore } from './store'

const to = (a: Addon, b: Blocker) => `/addons/${a.id}?tab=${b.tab === 'info' ? 'final' : b.tab}`
export default function Today() {
  const { ws } = useStore(), router = useRouter(), [open, setOpen] = useState(false)
  // 출시에 가장 가까운 애드온부터
  const wait = ws.addons.map(a => ({ a, left: blockers(a, ws.versions) })).filter(x => x.left.length).sort((x, y) => x.left.length - y.left.length)
  const all = wait.flatMap(x => x.left.map(b => ({ a: x.a, b }))), n = wait[0]
  const fails = ws.addons.flatMap(a => ws.versions.filter(v => testState(a, v) === 'fail').map(v => ({ a, v })))
  return <div className="stack">
    <section className="hero">
      {!ws.addons.length ? <><h1>애드온을 올리면<br />팔 준비를 도와드려요</h1><p>정보를 자동으로 뽑고, 새 Blender에서 고장 날 곳을 찾아 드려요.</p></>
        : n ? <><p>출시에 가장 가까운 애드온</p><h1>{n.a.name},<br />{n.left.length}건만 확인하면 돼요</h1><p>{n.left[0].text}</p></>
        : <><h1>모두 출시할 준비가 됐어요</h1><p>Superhive에는 직접 올려 주세요.</p></>}
      {n ? <Link className="btn" href={to(n.a, n.left[0])}>이어서 하기</Link> : null}
    </section>
    <Drop />
    {!ws.addons.length && <Samples />}
    {!ws.addons.length && <button className="lnk" style={{ minHeight: 44, justifySelf: 'center' }} onClick={() => setOpen(true)}>파일이 없으면 직접 적기</button>}
    {fails.length > 0 && <section className="card"><h2>시험 실패</h2><div>{fails.map(({ a, v }) => <Link className="li" key={a.id + v} href={`/addons/${a.id}?tab=test`}><span className="grow"><b className="el">{a.name}</b><span className="mu el">{a.tests[v].memo}</span></span><span className="chip bad">{v}</span></Link>)}</div></section>}
    {ws.addons.length > 0 && <div className="two">
      <section className="card"><h2>남은 일 {all.length}건</h2>{all.length ? <div>{all.slice(0, 6).map(({ a, b }, i) => <Link className="li" key={i} href={to(a, b)}><span className="grow"><b className="el">{b.text}</b><span className="mu el">{a.name}</span></span></Link>)}</div> : <p className="mu">남은 일이 없어요.</p>}</section>
      <section className="card"><h2>내 애드온 {ws.addons.length}개</h2><div>{ws.addons.slice(0, 6).map(a => <Link className="li" key={a.id} href={`/addons/${a.id}`}><span className="grow stack" style={{ gap: 8 }}><b className="el">{a.name}</b><Bar a={a} versions={ws.versions} /></span><StatusChip a={a} versions={ws.versions} /></Link>)}</div></section>
    </div>}
    {open && <AddonForm onClose={() => setOpen(false)} onSaved={x => router.push(`/addons/${x}`)} />}
  </div>
}
