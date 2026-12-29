import { clean } from '@/lib/core'
import { fail, sameOrigin, session } from '@/lib/server'
import { load, save } from '@/lib/store'

export async function GET() {
  const s = await session()
  return s ? Response.json(await load(s.q, s.user.id), { headers: { 'cache-control': 'no-store' } }) : fail(401, '로그인이 필요해요')
}
export async function PUT(req: Request) {
  if (!sameOrigin(req)) return fail(403, '허용되지 않은 요청이에요')
  const s = await session()
  if (!s) return fail(401, '로그인이 필요해요')
  const text = await req.text()
  if (text.length > 2_000_000) return fail(413, '기록이 너무 커요')
  let body: { data?: unknown; revision?: unknown }
  try { body = JSON.parse(text) } catch { return fail(400, '형식이 맞지 않아요') }
  if (!body || typeof body.data !== 'object' || !Number.isInteger(body.revision)) return fail(400, '형식이 맞지 않아요')
  const revision = await save(s.q, s.user.id, clean(body.data), body.revision as number)
  // 다른 기기가 먼저 저장한 경우: 최신 기록을 돌려주면 화면에서 합쳐 다시 보낸다.
  return revision === null ? Response.json(await load(s.q, s.user.id), { status: 409 }) : Response.json({ revision })
}
