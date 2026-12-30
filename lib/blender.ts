// Blender 자동 시험의 버전 목록과 결과 풀이. 화면과 서버가 함께 쓴다.
import type { Addon, TestRow } from './core.ts'

/** 시험할 수 있는 버전. 고치면 다음 시험 때 환경을 새로 만든다. */
export const BLENDERS: Record<string, string> = { '4.5': '4.5.18', '5.2': '5.2.6', '5.3': '5.3.1' }
export const MAX_ZIP = 4_000_000
export const shortVer = (v: string) => v.replace(' LTS', '')
export type Outcome = { v: string; ok: boolean; text: string }

const where = (at: string) => { const m = /([^/]+):(\d+)$/.exec(at); return m ? ` (${m[1]} ${m[2]}번째 줄)` : '' }
const STEP: Record<string, string> = { install: '설치하지 못했어요', enable: '켤 때 오류가 나요', disable: '끌 때 오류가 나요', again: '껐다가 다시 켤 때 오류가 나요' }
const s = (v: unknown, n = 300) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n) : '')
/** run.sh가 찍은 줄을 읽는다. 애드온이 찍은 글자가 섞일 수 있어 형식이 맞는 줄만 받는다. */
export function outcomes(log: string): Outcome[] {
  const out: Outcome[] = [], line = log.split('\n'), extra = (v: string) => s(line.find(l => l.startsWith(`@!${v} `))?.slice(v.length + 3)).replace(/^ERROR\s*/, '')
  for (const l of line) {
    const m = /^@@(\d+\.\d+) (\d+) (\{.*\})$/.exec(l)
    if (!m || !BLENDERS[m[1]] || out.some(o => o.v === m[1])) continue
    let r: Record<string, unknown>
    try { r = JSON.parse(m[3]) } catch { r = {} }
    const code = Number(m[2]), step = s(r.step, 20), err = s(r.err), n = Number(r.ops) || 0, p = Number(r.panels) || 0, left = Number(r.left) || 0
    if (step === 'done') { out.push({ v: m[1], ok: true, text: `설치, 켜기, 끄기, 다시 켜기를 통과했어요. 기능 ${n}개, 패널 ${p}개가 등록돼요.${left ? ` 끈 뒤에도 ${left}개가 남아 있으니 unregister를 확인해 주세요.` : ''}` }); continue }
    const why = code === 124 || code === 137 ? '1분 안에 끝나지 않았어요' : !err ? `Blender가 도중에 꺼졌어요 (${STEP[step] ? `${step} 단계` : '시작 단계'})`
      : err.includes('NO_FOLDER') ? 'ZIP 안에서 애드온 폴더를 찾지 못했어요' : `${STEP[step] ?? '오류가 나요'}: ${/NOT_FOUND|NOT_ENABLED/.test(err) ? extra(m[1]) || 'Blender가 애드온을 받아들이지 않았어요' : err}${where(s(r.at))}`
    out.push({ v: m[1], ok: false, text: why })
  }
  return out
}

const AUTO = '자동 시험: '
export const isAuto = (t?: TestRow) => !!t?.memo.startsWith(AUTO)
/** 결과를 버전 시험에 옮긴다. 이 버전에 직접 적은 결과가 있으면 건드리지 않는다. */
export function applyRuns(a: Addon, versions: string[], list: Outcome[], version: string, date: string): Partial<Addon> {
  const tests = { ...a.tests }
  for (const o of list) {
    const k = versions.find(v => shortVer(v) === o.v), old = k ? tests[k] : undefined
    if (k && !(old && old.version === version && !isAuto(old))) tests[k] = { result: o.ok ? 'pass' : 'fail', os: 'Linux', date, memo: (AUTO + o.text).slice(0, 1000), link: '', version }
  }
  return { tests }
}
