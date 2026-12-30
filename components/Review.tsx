'use client'
import Link from 'next/link'
import { useState } from 'react'
import { supported } from '@/lib/core'
import { Cells, StatusChip } from './Status'
import TestForm from './TestForm'
import { useStore } from './store'
export default function Review() {
  const { ws } = useStore(), [t, setT] = useState<[string, string] | null>(null), a = ws.addons.find(x => x.id === t?.[0])
  if (!ws.addons.length) return <div className="stack"><h1>검수</h1><div className="card"><h2>검수할 애드온이 없어요</h2><p className="mu">애드온을 등록하면 버전 시험과 출시 점검을 한눈에 볼 수 있어요.</p><Link className="btn" href="/addons">애드온 등록하러 가기</Link></div></div>
  return <div className="stack"><h1>검수</h1>
    <section className="card"><div><h2>버전 시험</h2><p className="mu">칸을 눌러 결과를 적어 주세요. 자동 시험은 애드온마다 ‘버전 시험’에서 할 수 있어요.</p></div><div>{ws.addons.map(x => <div className="tr" key={x.id}><b className="el">{x.name}</b><Cells a={x} versions={ws.versions} onPick={v => setT([x.id, v])} /></div>)}</div></section>
    <section className="card"><h2>출시 점검</h2><div>{ws.addons.map(x => <Link className="li" key={x.id} href={`/addons/${x.id}?tab=final`}><span className="grow"><b className="el">{x.name}</b><span className="mu el">지원 버전 {supported(x, ws.versions).join(', ') || '없음'}</span></span><StatusChip a={x} versions={ws.versions} /></Link>)}</div></section>
    {t && a && <TestForm addon={a} blender={t[1]} onClose={() => setT(null)} />}
  </div>
}
