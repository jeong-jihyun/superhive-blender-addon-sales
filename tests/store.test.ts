import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { clean } from '../lib/core.ts'
import { DAY_RUNS, deleteUser, getRun, getSetting, load, migrate, save, setRun, setSetting, signIn, signOut, startRun, userOf, type Query } from '../lib/store.ts'

test('로그인·사용자별 저장·충돌·탈퇴', async () => {
  const pg = new PGlite()
  const q: Query = async (t, p) => (await pg.query(t, p as never[])).rows as Record<string, unknown>[]
  await migrate(q); await migrate(q)
  const t1 = await signIn(q, { sub: 'g1', name: '하나', email: 'a@x' }), t2 = await signIn(q, { sub: 'g2', name: '둘', email: 'b@x' })
  const u1 = (await userOf(q, t1))!, u2 = (await userOf(q, t2))!
  assert.notEqual(u1.id, u2.id); assert.equal(await userOf(q, 'wrong'), null)
  assert.equal((await userOf(q, await signIn(q, { sub: 'g1', name: '하나2', email: 'a@x' })))!.id, u1.id)
  const d = clean({ addons: [{ id: 'a', name: '첫 도구' }] })
  assert.equal(await save(q, u1.id, d, 0), 1); assert.equal(await save(q, u1.id, d, 0), null)
  assert.equal(await save(q, u1.id, d, 1), 2); assert.equal(await save(q, u1.id, d, 1), null)
  assert.equal((await load(q, u1.id)).data.addons.length, 1); assert.equal((await load(q, u2.id)).data.addons.length, 0)
  assert.ok(!JSON.stringify(await q('select * from sessions')).includes(t1))
  await signOut(q, t2); assert.equal(await userOf(q, t2), null)
  await q(`update sessions set expires_at = now() - interval '1 day'`); assert.equal(await userOf(q, t1), null)
  await deleteUser(q, u1.id); assert.equal((await q('select * from workspaces')).length, 0)
})

test('Blender 시험 기록: 겹침, 하루 횟수, 남의 기록, 멈춘 시험', async () => {
  const pg = new PGlite(), q: Query = async (t, p) => (await pg.query(t, p as never[])).rows as Record<string, unknown>[], id = () => crypto.randomUUID()
  await migrate(q)
  const u = (await userOf(q, await signIn(q, { sub: 'a', name: 'a', email: 'a@x' })))!.id, o = (await userOf(q, await signIn(q, { sub: 'b', name: 'b', email: 'b@x' })))!.id
  const x = id(); assert.equal(await startRun(q, u, x), 'ok'); assert.equal(await startRun(q, u, id()), 'busy'); assert.equal(await startRun(q, o, id()), 'ok')
  await setRun(q, x, 'setup'); assert.equal((await getRun(q, u, x))!.status, 'setup'); assert.equal(await getRun(q, o, x), null)
  await setRun(q, x, 'done', [{ v: '5.3', ok: true, text: '' }]); assert.deepEqual((await getRun(q, u, x))!.result, [{ v: '5.3', ok: true, text: '' }])
  for (let i = 1; i < DAY_RUNS; i++) { const y = id(); assert.equal(await startRun(q, u, y), 'ok'); await setRun(q, y, 'error') }
  assert.equal(await startRun(q, u, id()), 'day')
  await q(`update blender_runs set at = now() - interval '10 minutes', status = 'run' where id = $1`, [x]); assert.equal((await getRun(q, u, x))!.status, 'error')
  await setSetting(q, 'k', '1'); await setSetting(q, 'k', '2'); assert.equal(await getSetting(q, 'k'), '2')
})
