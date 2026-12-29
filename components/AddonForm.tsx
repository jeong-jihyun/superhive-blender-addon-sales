'use client'
import { useState } from 'react'
import { checkAddon, newAddon, type Addon, type AddonInput } from '@/lib/core'
import Dialog from './Dialog'
import { usePatch, useStore } from './store'

export default function AddonForm({ addon, onClose, onSaved }: { addon?: Addon; onClose: () => void; onSaved?: (id: string) => void }) {
  const { edit, say } = useStore(), patch = usePatch()
  const [v, set] = useState<AddonInput>({ name: addon?.name ?? '', task: addon?.task ?? '', limits: addon?.limits ?? '', version: addon?.version ?? '0.1.0' })
  const [tried, setTried] = useState(false)
  const err = tried ? checkAddon(v) : {}
  const field = (k: keyof AddonInput, label: string, hint: string, long = false) => {
    const p = { id: `f-${k}`, value: v[k], placeholder: hint, 'aria-invalid': !!err[k], 'aria-describedby': err[k] ? `e-${k}` : undefined, onChange: (e: { target: { value: string } }) => set({ ...v, [k]: e.target.value }) }
    return <label htmlFor={p.id}>{label}{long ? <textarea {...p} /> : <input {...p} />}{err[k] && <span className="err" id={`e-${k}`}>{err[k]}</span>}</label>
  }
  return <Dialog label={addon ? '기본 정보 고치기' : '새 애드온'} onClose={onClose}>
    <form noValidate onSubmit={e => {
      e.preventDefault(); setTried(true)
      if (Object.keys(checkAddon(v)).length) return
      const t = Date.now(), id = addon?.id ?? crypto.randomUUID()
      const next = { name: v.name.trim(), task: v.task.trim(), limits: v.limits.trim(), version: v.version.trim() }
      // 버전이 바뀌면 예전 출시 점검은 무효. 시험 기록은 남기되 다시 시험으로 표시된다.
      if (addon) patch(id, a => ({ ...next, checks: next.version === a.version ? a.checks : [] }))
      else edit(w => ({ ...w, addons: [newAddon(id, next, t), ...w.addons] }))
      say(addon ? '고친 내용을 저장했어요' : '애드온을 등록했어요'); onClose(); onSaved?.(id)
    }}>
      <h2>{addon ? '기본 정보 고치기' : '새 애드온'}</h2>
      {field('name', '이름', '예: 모델 이름 정리')}
      {field('task', '줄여 주는 반복 작업', '예: 오브젝트 이름을 하나씩 바꾸는 일', true)}
      {field('version', '애드온 버전', '예: 1.4.0')}
      {addon && v.version.trim() !== addon.version && <p className="note wa">버전을 바꾸면 Blender 시험과 출시 점검을 다시 해야 해요.</p>}
      {field('limits', '알려진 제한', '나중에 적어도 돼요', true)}
      <div className="row"><button type="button" className="btn s" onClick={onClose}>취소</button><button className="btn">저장</button></div>
    </form>
  </Dialog>
}
