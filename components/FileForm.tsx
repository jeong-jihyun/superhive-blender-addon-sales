'use client'
import { useState } from 'react'
import { checkFile, type Addon, type FileRow } from '@/lib/core'
import Dialog from './Dialog'
import { usePatch, useStore } from './store'

const KNOWN = ['GPL-3.0-or-later', 'GPL-2.0-or-later', 'LGPL-3.0-or-later', 'MIT', 'BSD-3-Clause', 'Apache-2.0', 'CC0-1.0', 'CC-BY-4.0']
export default function FileForm({ addon, file, onClose }: { addon: Addon; file?: FileRow; onClose: () => void }) {
  const { say } = useStore(), patch = usePatch()
  const [v, set] = useState({ name: file?.name ?? '', source: file?.source ?? '', license: file?.license ?? '', ok: file?.ok ?? false })
  const [other, setOther] = useState(!!file?.license && !KNOWN.includes(file.license)), [err, setErr] = useState('')
  const put = (x: Partial<typeof v>) => { setErr(''); set({ ...v, ...x }) }
  return <Dialog label="파일 출처" onClose={onClose}><form noValidate onSubmit={e => {
    e.preventDefault(); const m = checkFile(v); if (m) return setErr(m)
    const f: FileRow = { id: file?.id ?? crypto.randomUUID(), name: v.name.trim(), source: v.source.trim(), license: v.license.trim(), ok: v.ok }
    patch(addon.id, a => ({ files: file ? a.files.map(x => (x.id === f.id ? f : x)) : [...a.files, f] })); say('출처를 저장했어요'); onClose()
  }}>
    <h2>{file ? '파일 출처 고치기' : '파일 추가'}</h2>
    <label htmlFor="l-name">파일 이름<input id="l-name" maxLength={120} placeholder="예: icon.svg" value={v.name} onChange={e => put({ name: e.target.value })} /></label>
    <div className="stack" style={{ gap: 8 }}><label htmlFor="l-src">출처<input id="l-src" maxLength={500} placeholder="원문 주소나 만든 사람" value={v.source} onChange={e => put({ source: e.target.value })} /></label><button type="button" className="btn s m" style={{ justifySelf: 'start' }} onClick={() => put({ source: '직접 작성' })}>직접 만들었어요</button></div>
    <label htmlFor="l-lic">라이선스<select id="l-lic" value={other ? '*' : v.license} onChange={e => { const o = e.target.value === '*'; setOther(o); put({ license: o ? '' : e.target.value }) }}><option value="">아직 몰라요</option>{KNOWN.map(k => <option key={k}>{k}</option>)}<option value="*">다른 라이선스 적기</option></select></label>
    {other && <label htmlFor="l-other">라이선스 이름<input id="l-other" maxLength={80} value={v.license} onChange={e => put({ license: e.target.value })} /></label>}
    <label className="ck"><input id="l-ok" type="checkbox" checked={v.ok} onChange={e => put({ ok: e.target.checked })} />원문과 조건을 직접 확인했어요</label>
    {err && <p className="note bad" role="alert">{err}</p>}
    <div className="row"><button type="button" className="btn s" onClick={onClose}>취소</button><button className="btn">저장</button></div>
    {file && <button type="button" className="btn s d" onClick={() => { patch(addon.id, a => ({ files: a.files.filter(x => x.id !== file.id) })); say('목록에서 뺐어요'); onClose() }}>이 파일 빼기</button>}
  </form></Dialog>
}
