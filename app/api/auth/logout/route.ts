import { NextResponse } from 'next/server'
import { fail, sameOrigin, session, SESSION } from '@/lib/server'
import { signOut } from '@/lib/store'

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail(403, '허용되지 않은 요청이에요')
  const s = await session()
  if (s) await signOut(s.q, s.token)
  const res = NextResponse.json({ ok: true })
  res.cookies.delete(SESSION)
  return res
}
