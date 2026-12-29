import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkAddon, checkVersion, clean, empty, merge, missing, type Addon } from '../lib/core.ts'
const A = (id: string, updatedAt: number, name = '도구 ' + id): Addon => ({ id, name, task: '', limits: '', version: '0.1.0', createdAt: 1, updatedAt })
const W = (addons: Addon[], removed = {}) => ({ ...empty(), addons, removed })

test('입력 규칙', () => {
  assert.deepEqual(checkAddon({ name: '이름', task: '', limits: '', version: '1.4.0' }), {})
  assert.ok(checkAddon({ name: '가', task: '', limits: '', version: '1.4' }).name)
  assert.ok(checkAddon({ name: '이름', task: '', limits: '', version: '1.4' }).version)
  assert.equal(checkVersion('5.4', ['5.3']), null)
  assert.ok(checkVersion('3.6', [])); assert.ok(checkVersion('5.2', ['5.2 LTS'])); assert.ok(checkVersion('아무거나', []))
})
test('빠진 정보', () => assert.equal(missing(A('a', 1)).length, 2))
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
