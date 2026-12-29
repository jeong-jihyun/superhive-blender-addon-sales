'use client'
import { useState } from 'react'
import { checkTest, type Addon } from '@/lib/core'
import Dialog from './Dialog'
import { usePatch, useStore } from './store'

const today = () => new Intl.DateTimeFormat('sv-SE').format(new Date())
export default function TestForm({ addon, blender, onClose }: { addon: Addon; blender: string; onClose: () => void }) {
  const { say } = useStore(), patch = usePatch(), old = addon.tests[blender]
  const [v, set] = useState({ result: old?.result ?? 'pass' as 'pass' | 'fail', os: old?.os || 'Windows 11', date: old && old.version === addon.version ? old.date : today(), memo: old?.memo ?? '', link: old?.link ?? '' })
  const [err, setErr] = useState('')
  const on = (k: keyof typeof v) => (e: { target: { value: string } }) => { setErr(''); set({ ...v, [k]: e.target.value }) }
  return <Dialog label="시험 결과" onClose={onClose}><form noValidate onSubmit={e => {
    e.preventDefault(); const m = checkTest(v); if (m) return setErr(m)
    patch(addon.id, a => ({ tests: { ...a.tests, [blender]: { ...v, memo: v.memo.trim(), link: v.link.trim(), version: a.version } } }))
    say(v.result === 'fail' ? `${blender} 버전을 지원 버전에서 뺐어요` : '시험 결과를 저장했어요'); onClose()
  }}>
    <div><h2>Blender {blender}</h2><p className="mu">{addon.name} v{addon.version}</p></div>
    {old && old.version !== addon.version && <p className="note wa">지난 시험은 v{old.version}에서 한 거예요. 지금 버전으로 다시 시험해 주세요.</p>}
    <fieldset><legend>결과</legend><div className="two2">{([['pass', '통과'], ['fail', '실패']] as const).map(([k, n]) => <label className="pickr" key={k}><input type="radio" name="r" checked={v.result === k} onChange={() => { setErr(''); set({ ...v, result: k }) }} />{n}</label>)}</div></fieldset>
    <label htmlFor="t-os">운영체제<select id="t-os" value={v.os} onChange={on('os')}>{['Windows 11', 'Windows 10', 'macOS', 'Linux'].map(o => <option key={o}>{o}</option>)}</select></label>
    <label htmlFor="t-date">시험한 날짜<input id="t-date" type="date" value={v.date} onChange={on('date')} /></label>
    <label htmlFor="t-memo">확인한 내용<textarea id="t-memo" maxLength={1000} placeholder="예: 설치하고 이름 바꾸기 버튼을 눌러 봄" value={v.memo} onChange={on('memo')} /></label>
    <label htmlFor="t-link">증거 링크<input id="t-link" inputMode="url" maxLength={500} placeholder="화면 사진이나 영상 주소, 없으면 비워 두기" value={v.link} onChange={on('link')} /></label>
    {err && <p className="note bad" role="alert">{err}</p>}
    <div className="row"><button type="button" className="btn s" onClick={onClose}>취소</button><button className="btn">저장</button></div>
    {old && <button type="button" className="btn s d" onClick={() => { patch(addon.id, a => { const { [blender]: _, ...rest } = a.tests; return { tests: rest } }); say('시험 기록을 지웠어요'); onClose() }}>이 시험 기록 지우기</button>}
  </form></Dialog>
}
