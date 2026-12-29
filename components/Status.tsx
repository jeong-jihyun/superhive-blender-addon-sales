import { blockers, steps, testState, type Addon, type TestState } from '@/lib/core'
export function StatusChip({ a, versions }: { a: Addon; versions: string[] }) {
  const n = blockers(a, versions).length
  return n ? <span className="chip wa">출시 보류 {n}건</span> : <span className="chip ok">출시 준비 완료</span>
}
export function Bar({ a, versions }: { a: Addon; versions: string[] }) {
  const s = steps(a, versions), now = s.indexOf(false)
  return <span className="bar" role="img" aria-label={`출처, 시험, 출시 점검 중 ${s.filter(Boolean).length}가지 완료`}>{s.map((d, i) => <i key={i} className={d ? 'd' : i === now ? 'c' : ''} />)}</span>
}
export const TEST_LABEL: Record<TestState, string> = { pass: '통과', fail: '실패', old: '다시 시험', none: '미검증' }
export function Cells({ a, versions, onPick }: { a: Addon; versions: string[]; onPick: (v: string) => void }) {
  return <div className="cells">{versions.map(v => { const s = testState(a, v); return <button key={v} className={`cell ${s}`} aria-label={`${a.name} Blender ${v} ${TEST_LABEL[s]}`} onClick={() => onPick(v)}><small>{v}</small>{TEST_LABEL[s]}</button> })}</div>
}
