'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { applyRuns, BLENDERS, isAuto, MAX_ZIP, shortVer, type Outcome } from '@/lib/blender'
import type { Addon } from '@/lib/core'
import { getFile } from '@/lib/files'
import { usePatch, useStore } from './store'

type Job = { id: string; version: string; t: number }
const key = (id: string) => `as:run:${id}`
const load = (id: string): Job | null => { try { return JSON.parse(sessionStorage.getItem(key(id)) ?? 'null') } catch { return null } }
const keep = (id: string, j: Job | null) => { try { if (j) sessionStorage.setItem(key(id), JSON.stringify(j)); else sessionStorage.removeItem(key(id)) } catch { /* 새로고침하면 이어 보지 못할 뿐이다 */ } }

/** 올린 애드온을 실제 Blender에 설치하고 켜 본다. 시험은 서버에서 돌고, 화면을 떠났다 와도 이어서 확인한다. */
export default function AutoTest({ a, onScan }: { a: Addon; onScan: () => void }) {
  const { ws, user, loginReady, say } = useStore(), patch = usePatch()
  const [zip, setZip] = useState<Blob | null | undefined>(undefined), [job, setJob] = useState<Job | null>(null), [setup, setSetup] = useState(false), [err, setErr] = useState(''), [done, setDone] = useState<Outcome[] | null>(null)
  const vs = ws.versions.filter(v => BLENDERS[shortVer(v)]), skip = ws.versions.filter(v => !BLENDERS[shortVer(v)]), list = useRef(ws.versions); list.current = ws.versions
  useEffect(() => { let off = false; void getFile(`zip:${a.id}`).then(z => { if (!off) setZip(z ?? null) }); setJob(load(a.id)); setDone(null); setErr(''); return () => { off = true } }, [a.id, a.scan?.at])
  useEffect(() => {
    if (!job) return
    let off = false, miss = 0
    const end = (m: string) => { keep(a.id, null); setJob(null); setSetup(false); setErr(m) }
    const tick = async () => {
      try {
        const r = await fetch(`/api/blender?id=${job.id}`), j = await r.json()
        if (off) return
        miss = 0
        if (!r.ok) return end(j.error)
        if (j.status === 'done') {
          const got = j.result as Outcome[]
          patch(a.id, x => applyRuns(x, list.current, got, job.version, new Intl.DateTimeFormat('sv-SE').format(new Date())))
          end(''); setDone(got); return say(got.every(o => o.ok) ? '모든 버전을 통과했어요' : '문제가 있는 버전이 있어요')
        }
        if (j.status === 'error') return end('시험을 끝내지 못했어요. 잠시 뒤 다시 눌러 주세요')
        setSetup(j.status === 'setup')
      } catch { if (++miss > 20) return end('연결이 끊겼어요. 인터넷을 확인하고 다시 눌러 주세요') }
      if (!off) timer = setTimeout(tick, 3000)
    }
    let timer = setTimeout(tick, 1500)
    return () => { off = true; clearTimeout(timer) }
  }, [job, a.id, patch, say]) // eslint-disable-line
  const start = async () => {
    if (!zip) return
    setErr(''); setDone(null)
    const j: Job = { id: '', version: a.version, t: Date.now() }; setJob(null)
    try {
      const r = await fetch(`/api/blender?v=${vs.map(shortVer).join()}&name=${encodeURIComponent(a.scan?.file ?? 'addon.zip')}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: zip }), x = await r.json()
      if (!r.ok) return setErr(x.error)
      j.id = x.id; keep(a.id, j); setJob(j)
    } catch { setErr('시험을 시작하지 못했어요. 인터넷을 확인해 주세요') }
  }
  const own = done?.some(o => { const k = ws.versions.find(v => shortVer(v) === o.v), t = k && a.tests[k]; return t && t.version === a.version && !isAuto(t) })
  return <section className="card"><h2>Blender에서 자동으로 시험하기</h2>
    <p className="mu">실제 Blender {vs.join(', ')}에 설치하고, 켜고, 끄고, 다시 켜 봐요.</p>
    {!user ? <><p className="note">{loginReady ? '로그인하면 쓸 수 있어요. 시험 서버를 아무나 쓰지 못하게 하기 위해서예요.' : '지금은 로그인을 쓸 수 없어 자동 시험도 쉬고 있어요.'}</p>{loginReady && <Link className="btn s" href="/settings">로그인하러 가기</Link>}</>
      : zip === null ? <><p className="note wa">이 기기에 애드온 파일이 없어요. 파일 검사에서 ZIP을 올려 주세요.</p><button className="btn s" onClick={onScan}>파일 검사로 가기</button></>
      : zip && zip.size > MAX_ZIP ? <p className="note wa">4MB가 넘는 파일은 자동으로 시험할 수 없어요. 내 Blender에서 시험한 뒤 아래에 결과를 적어 주세요.</p>
      : !vs.length ? <p className="note wa">자동 시험은 4.5, 5.2, 5.3에서 할 수 있어요. 설정에서 버전을 더해 주세요.</p>
      : <><button className="btn" disabled={!!job || !zip} onClick={() => void start()}>{job ? '시험하고 있어요' : '자동 시험 시작'}</button>
        {job && <p className="note" role="status">{setup ? '처음이라 Blender를 준비하고 있어요. 3분쯤 걸려요.' : '보통 1분 안에 끝나요.'} 다른 화면을 봐도 시험은 계속돼요.</p>}
        <p className="mu">시험할 때만 파일을 서버로 보내고, 끝나면 바로 지워요.{skip.length > 0 && ` ${skip.join(', ')} 버전은 자동으로 시험할 수 없어요.`}</p></>}
    {err && <p className="note bad" role="alert">{err}</p>}
    {done && <div>{done.map(o => <div className="li" key={o.v}><span className="grow"><b>Blender {o.v}</b><span className="mu" style={{ display: 'block', overflowWrap: 'anywhere' }}>{o.text}</span></span><span className={`chip ${o.ok ? '' : 'bad'}`}>{o.ok ? '통과' : '실패'}</span></div>)}</div>}
    {own && <p className="note">직접 적은 결과는 바꾸지 않았어요. 아래에서 고칠 수 있어요.</p>}
  </section>
}
