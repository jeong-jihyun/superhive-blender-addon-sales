'use client'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { checkVersion, clean, restore } from '@/lib/core'
import Dialog from './Dialog'
import { STATUS } from './Shell'
import { useStore } from './store'

const MSG: Record<string, string> = { ok: '로그인했어요', cancel: '로그인을 취소했어요', fail: '로그인하지 못했어요. 다시 눌러 주세요', notready: '구글 로그인을 준비하고 있어요' }
export default function Settings() {
  const { ws, edit, say, user, loginReady, status, logout, erase } = useStore()
  const [v, setV] = useState(''), [err, setErr] = useState(''), [ask, setAsk] = useState(false)
  const login = useSearchParams().get('login'), router = useRouter()
  useEffect(() => { if (login && MSG[login]) { say(MSG[login]); router.replace('/settings') } }, [login, say, router])
  const versions = (f: (x: string[]) => string[]) => edit(w => ({ ...w, versions: f(w.versions), versionsAt: Date.now() }))
  const save = () => {
    const u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'addonsmith', savedAt: new Date().toISOString(), ...ws }, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a'); a.href = u; a.download = '손끝도구-기록.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000)
  }
  const back = useRef<HTMLInputElement>(null)
  const load = async (f?: File) => {
    if (back.current) back.current.value = ''
    if (!f) return
    try {
      const j = JSON.parse(await f.text()); if (j?.app !== 'addonsmith') throw new Error()
      const w = clean(j); edit(now => restore(now, w, Date.now())); say(`애드온 ${w.addons.length}개, 판매 ${w.sales.length}건을 불러왔어요`)
    } catch { say('손끝도구에서 내려받은 파일이 아니에요') }
  }
  return <div className="stack"><h1>설정</h1><div className="two">
    <section className="card"><h2>계정</h2>
      {user ? <><div><b className="el">{user.name || user.email}</b>{user.name && <span className="mu el">{user.email}</span>}</div><p className="note">{STATUS[status]}. PC와 휴대폰에서 같은 기록을 볼 수 있어요.</p>{status === 'expired' && <a className="btn" href="/api/auth/google/start">구글로 다시 로그인</a>}<button className="btn s" onClick={logout}>로그아웃</button></>
        : loginReady ? <><p className="mu">로그인하면 PC와 휴대폰에서 같은 기록을 볼 수 있어요. 이 기기에 적은 기록도 계정으로 옮겨요.</p><a className="btn" href="/api/auth/google/start">구글로 로그인</a><p className="mu">구글에서 이름과 이메일만 받아요.</p></>
        : <p className="note wa">구글 로그인을 준비하고 있어요. 지금 적는 기록은 이 기기에만 저장돼요.</p>}
    </section>
    <section className="card"><h2>시험할 Blender 버전</h2>
      <div>{ws.versions.map(x => <div className="li" key={x}><b className="grow">{x}</b><button className="btn s m" aria-label={`${x} 빼기`} disabled={ws.versions.length === 1} onClick={() => versions(l => l.filter(y => y !== x))}>빼기</button></div>)}</div>
      <form className="row" onSubmit={e => { e.preventDefault(); const x = v.trim(), m = checkVersion(x, ws.versions); setErr(m ?? ''); if (!m) { versions(l => [...l, x]); setV('') } }}><input id="nv" aria-label="추가할 버전" aria-invalid={!!err} placeholder="예: 5.4" value={v} onChange={e => { setV(e.target.value); setErr('') }} /><button className="btn m" style={{ minHeight: 52 }}>추가</button></form>{err && <span className="err" role="alert">{err}</span>}
    </section>
    <section className="card"><h2>이용 요금</h2><p><b>모든 기능이 무료예요.</b></p><p className="mu">요금제, 결제, 광고가 없어요.</p><Link className="lnk" href="/privacy">개인정보 안내</Link></section>
    <section className="card"><h2>내 기록</h2><p className="mu">내려받는 파일에 판매 그림과 애드온 ZIP은 들어 있지 않아요.</p><button className="btn s" onClick={save}>파일로 내려받기</button><button className="btn s" onClick={() => back.current?.click()}>파일에서 불러오기</button><input ref={back} id="back" type="file" accept=".json,application/json" hidden onChange={e => void load(e.target.files?.[0])} /><button className="btn s d" onClick={() => setAsk(true)}>{user ? '계정과 기록 모두 지우기' : '이 기기의 기록 모두 지우기'}</button></section>
  </div>
  {ask && <Dialog label="기록 모두 지우기" onClose={() => setAsk(false)}><div><h2>기록을 모두 지울까요?</h2><p>애드온 {ws.addons.length}개, 판매 {ws.sales.length}건{user && '와 계정 정보'}가 지워지고, 되돌릴 수 없어요.</p><div className="row"><button className="btn s" onClick={() => setAsk(false)}>취소</button><button className="btn" onClick={async () => { await erase(); setAsk(false) }}>모두 지우기</button></div></div></Dialog>}
  </div>
}
