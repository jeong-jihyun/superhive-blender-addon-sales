import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blockers, checkAddon, checkFile, checkTest, checkVersion, clean, draft, empty, merge, newAddon, steps, supported, testState, type Addon, type TestRow } from '../lib/core.ts'
const A = (id: string, updatedAt: number, name = '도구 ' + id): Addon => ({ ...newAddon(id, { name, task: '', limits: '', version: '0.1.0' }, 1), updatedAt })
const W = (addons: Addon[], removed = {}) => ({ ...empty(), addons, removed })

test('입력 규칙', () => {
  assert.deepEqual(checkAddon({ name: '이름', task: '', limits: '', version: '1.4.0' }), {})
  assert.ok(checkAddon({ name: '가', task: '', limits: '', version: '1.4' }).name)
  assert.ok(checkAddon({ name: '이름', task: '', limits: '', version: '1.4' }).version)
  assert.equal(checkVersion('5.4', ['5.3']), null)
  assert.ok(checkVersion('3.6', [])); assert.ok(checkVersion('5.2', ['5.2 LTS'])); assert.ok(checkVersion('아무거나', []))
})
const T = (result: 'pass' | 'fail', version = '0.1.0'): TestRow => ({ result, os: 'Windows 11', date: '2026-12-29', memo: '확인', link: '', version })
const V = ['4.5 LTS', '5.3']
const done = (): Addon => ({ ...A('a', 1), task: '일', limits: '제한', intro: '이름을 규칙대로 한꺼번에 바꿔 주는 도구예요', files: [{ id: 'f', name: 'a.py', source: '직접 작성', license: 'GPL-3.0-or-later', ok: true }], tests: { '4.5 LTS': T('pass'), '5.3': T('fail') }, checks: ['guide', 'log', 'pkg', 'mark'], introEn: 'Rename many objects at once', shots: [1, 2, 3, 4, 5].map(i => ({ id: 's' + i, cap: '', fit: 'cover' as const, w: 1920 })) })
test('출시 점검: 모두 갖추면 통과, 하나라도 빠지면 보류', () => {
  assert.deepEqual(blockers(done(), V), []); assert.deepEqual(steps(done(), V), [true, true, true])
  assert.equal(blockers(A('n', 1), V).length, 11)
  const cases: Partial<Addon>[] = [{ files: [] }, { files: [{ ...done().files[0], ok: false }] }, { tests: {} }, { tests: { '5.3': T('fail') } }, { checks: ['guide'] }, { intro: '짧음' }, { limits: ' ' }, { task: '' }, { shots: done().shots!.slice(1) }, { introEn: '' }]
  for (const c of cases) assert.ok(blockers({ ...done(), ...c }, V).length > 0, JSON.stringify(c))
})
test('실패·예전 버전·목록에 없는 시험은 지원 버전이 아니다', () => {
  assert.deepEqual(supported(done(), V), ['4.5 LTS']); assert.deepEqual(supported(done(), ['5.3']), [])
  const up = { ...done(), version: '0.2.0' }
  assert.equal(testState(up, '4.5 LTS'), 'old'); assert.deepEqual(supported(up, V), []); assert.equal(testState(up, '5.4'), 'none')
})
test('소개 글에는 통과한 버전과 확인한 라이선스만 들어간다', () => {
  const a = done(); a.files.push({ id: 'g', name: 'x.svg', source: '', license: 'CC-BY-4.0', ok: false })
  const t = draft(a, V, 'ko'); assert.ok(t.includes('Blender 4.5 LTS') && !t.includes('5.3') && !t.includes('CC-BY')); assert.ok(draft(a, V, 'en').includes('Compatibility'))
})
test('영어 소개 글은 영어 칸만 쓰고, 없으면 빈칸이라고 적는다', () => {
  const a = { ...done(), limitsEn: undefined }, t = draft(a, V, 'en')
  assert.ok(t.includes('Rename many objects at once') && t.includes('Install from Disk') && t.includes('(not written yet)') && !/[가-힣]/.test(t.replace(a.name, '')))
  assert.ok(!draft({ ...a, limitsEn: 'None known' }, V, 'en').includes('(not'))
})
test('그림 설정: 이상한 값과 겹친 그림은 거른다', () => {
  const w = clean({ addons: [{ ...done(), shots: [{ id: 'a', cap: 'x'.repeat(90), fit: '?', w: 'a' }, { id: 'a' }, null, { id: '../b' }, ...Array.from({ length: 20 }, (_, i) => ({ id: 'k' + i, fit: 'contain', w: 10 }))] }] }).addons[0].shots!
  assert.equal(w[0].cap.length, 60); assert.deepEqual([w[0].fit, w[0].w, w[1].id, w[1].fit], ['cover', 0, 'k0', 'contain']); assert.ok(w.length <= 12)
})
test('출처·시험 입력 규칙', () => {
  assert.ok(checkFile({ name: 'a', source: '', license: 'MIT', ok: true })); assert.equal(checkFile({ name: 'a', source: '', license: '', ok: false }), null)
  assert.ok(checkTest({ result: 'fail', memo: '', link: '', date: '2026-12-29' })); assert.ok(checkTest({ result: 'pass', memo: '', link: 'javascript:alert(1)', date: '2026-12-29' }))
  assert.equal(checkTest({ result: 'pass', memo: '', link: '', date: '2026-12-29' }), null)
})
test('저장했다 읽어도 그대로고, 1단계 기록도 읽힌다', () => {
  const w = W([done()]); assert.deepEqual(clean(JSON.parse(JSON.stringify(w))), w)
  const old = clean({ addons: [{ id: 'o', name: '옛 기록', task: '일', limits: '', version: '1.0.0', createdAt: 1, updatedAt: 1 }] }).addons[0]
  assert.deepEqual([old.files, old.tests, old.checks, old.intro], [[], {}, [], ''])
  assert.equal(clean({ addons: [{ ...done(), files: [{ id: 'x', name: 'a', source: '', license: '', ok: true }] }] }).addons[0].files[0].ok, false)
})
test('합치기: 나중에 고친 쪽이 남는다', () => {
  const m = merge(W([A('a', 1, '옛이름')]), W([A('a', 2, '새이름'), A('b', 1)]))
  assert.equal(m.addons.length, 2); assert.equal(m.addons.find(x => x.id === 'a')!.name, '새이름')
})
test('합치기: 지운 것은 되살아나지 않고, 지운 뒤 고친 것은 남는다', () => {
  assert.equal(merge(W([], { a: 5 }), W([A('a', 3)])).addons.length, 0)
  assert.equal(merge(W([], { a: 5 }), W([A('a', 9)])).addons.length, 1)
})
test('합치기는 순서와 상관없이 같다', () => {
  const x = W([A('a', 1), A('c', 4)], { b: 2 }), y = W([A('a', 3, '다른'), A('b', 1)], { c: 3 })
  assert.deepEqual(merge(x, y), merge(y, x))
})
test('이상한 값은 걸러낸다', () => {
  assert.deepEqual(clean('x'), empty())
  const w = clean({ addons: [null, { id: '../x', name: 'a' }, { id: 'ok', name: '정상', task: 3 }, { id: 'ok', name: '중복' }], versions: ['3.0', '5.3', '5.3'], removed: { z: 'no' } })
  assert.equal(w.addons.length, 1); assert.deepEqual(w.versions, ['5.3']); assert.equal(w.addons[0].task, '')
})
