import { NextResponse } from 'next/server'
import { fail, loginReady, sameOrigin, session, SESSION } from '@/lib/server'
import { deleteUser } from '@/lib/store'

export async function GET() {
  const s = await session()
  return Response.json({ loginReady: loginReady(), user: s && { name: s.user.name, email: s.user.email } }, { headers: { 'cache-control': 'no-store' } })
}
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail(403, '허용되지 않은 요청이에요')
  const s = await session()
  if (!s) return fail(401, '로그인이 필요해요')
  await deleteUser(s.q, s.user.id)
  const res = NextResponse.json({ ok: true })
  res.cookies.delete(SESSION)
  return res
}
