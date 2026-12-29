import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { clean } from '../lib/core.ts'
import { deleteUser, load, migrate, save, signIn, signOut, userOf, type Query } from '../lib/store.ts'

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
