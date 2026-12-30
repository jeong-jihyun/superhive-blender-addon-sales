import { randomUUID } from 'node:crypto'
import { after } from 'next/server'
import { BLENDERS, MAX_ZIP } from '@/lib/blender'
import { runBlender } from '@/lib/runBlender'
import { fail, sameOrigin, session } from '@/lib/server'
import { DAY_RUNS, getRun, setRun, startRun } from '@/lib/store'

export const maxDuration = 300
const STOP = { busy: [409, '이미 시험하고 있어요. 끝난 뒤에 다시 눌러 주세요'], day: [429, `하루에 ${DAY_RUNS}번까지 시험할 수 있어요. 내일 다시 해 주세요`], month: [429, '이번 달 무료 시험 횟수를 다 썼어요'] } as const

export async function GET(req: Request) {
  const s = await session(), id = new URL(req.url).searchParams.get('id') ?? ''
  if (!s) return fail(401, '로그인이 필요해요')
  const r = /^[0-9a-f-]{36}$/.test(id) ? await getRun(s.q, s.user.id, id) : null
  return r ? Response.json(r, { headers: { 'cache-control': 'no-store' } }) : fail(404, '시험 기록을 찾지 못했어요')
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, '허용되지 않은 요청이에요')
  const s = await session()
  if (!s) return fail(401, '로그인이 필요해요')
  const p = new URL(req.url).searchParams, versions = [...new Set((p.get('v') ?? '').split(','))].filter(v => Object.hasOwn(BLENDERS, v))
  // 옛 방식 .py 애드온은 파일 이름이 모듈 이름이 된다.
  const raw = p.get('name') ?? '', py = /\.py$/i.test(raw), name = py ? `${raw.slice(0, -3).replace(/\W+/g, '_').slice(0, 60) || 'addon'}.py` : 'addon.zip'
  if (!versions.length) return fail(400, '시험할 수 있는 버전이 없어요')
  if (Number(req.headers.get('content-length')) > MAX_ZIP) return fail(413, '파일이 너무 커요')
  const file = new Uint8Array(await req.arrayBuffer())
  if (!file.length || file.length > MAX_ZIP) return fail(413, '파일이 비었거나 너무 커요')
  if (!py && !(file[0] === 0x50 && file[1] === 0x4b)) return fail(400, 'ZIP 파일이 아니에요')
  const id = randomUUID(), ok = await startRun(s.q, s.user.id, id)
  if (ok !== 'ok') return fail(STOP[ok][0], STOP[ok][1])
  after(async () => {
    try { await setRun(s.q, id, 'done', await runBlender(s.q, file, name, versions, () => setRun(s.q, id, 'setup'))) }
    catch (e) { console.error('blender run', e); await setRun(s.q, id, 'error') }
  })
  return Response.json({ id })
}
