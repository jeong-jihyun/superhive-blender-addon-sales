import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applyRuns, outcomes } from '../lib/blender.ts'
import { DEFAULT_VERSIONS, newAddon, testState } from '../lib/core.ts'

const line = (v: string, c: number, r: object) => `@@${v} ${c} ${JSON.stringify(r)}`
test('시험 결과 풀이', () => {
  const o = outcomes(['잡음', line('4.5', 0, { step: 'done', ops: 3, panels: 1, left: 2 }), line('5.2', 0, { step: 'enable', err: "ModuleNotFoundError: No module named 'bgl'", at: 'quick/preview.py:2' }), line('5.3', 0, { step: 'install', err: 'RuntimeError: NOT_FOUND' }), '@!5.3 ERROR missing "license" from a.zip', line('9.9', 0, { step: 'done' }), line('4.5', 0, {})].join('\n'))
  assert.deepEqual(o.map(x => [x.v, x.ok]), [['4.5', true], ['5.2', false], ['5.3', false]])
  assert.match(o[0].text, /기능 3개.*2개가 남아/); assert.match(o[1].text, /켤 때 오류.*bgl.*preview\.py 2번째 줄/); assert.match(o[2].text, /설치하지 못했어요: missing "license"/)
  assert.match(outcomes(line('5.3', 124, { step: 'enable' }))[0].text, /1분 안에/); assert.match(outcomes(line('5.3', 139, {}))[0].text, /도중에 꺼졌/)
})
test('버전 시험에 옮기기: 직접 적은 결과는 그대로', () => {
  const a = newAddon('a', { name: 'A', task: '', limits: '', version: '1.0.0' }, 1), own = { result: 'fail' as const, os: 'Windows 11', date: '2026-12-01', memo: '눌러 봄', link: '', version: '1.0.0' }
  a.tests = { '5.3': own, '5.2 LTS': { ...own, version: '0.9.0' } }
  const run = [{ v: '4.5', ok: true, text: 'x' }, { v: '5.2', ok: true, text: 'x' }, { v: '5.3', ok: true, text: 'x' }]
  const b = { ...a, ...applyRuns(a, DEFAULT_VERSIONS, run, '1.0.0', '2026-12-31') }
  assert.deepEqual(DEFAULT_VERSIONS.map(v => testState(b, v)), ['pass', 'pass', 'fail']); assert.equal(b.tests['5.3'], own)
  const c = { ...b, ...applyRuns(b, DEFAULT_VERSIONS, [{ v: '4.5', ok: false, text: 'y' }], '1.0.0', '2026-12-31') }
  assert.equal(testState(c, '4.5 LTS'), 'fail')
})
