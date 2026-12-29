import { neon } from '@neondatabase/serverless'
import { cookies } from 'next/headers'
import { migrate, userOf, type Query } from './store'

export const SESSION = 'as_session'
export const loginReady = () => Boolean(process.env.DATABASE_URL && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)

let ready: Promise<Query> | undefined
export function db(): Promise<Query> {
  return (ready ??= (async () => {
    const sql = neon(process.env.DATABASE_URL!)
    const q: Query = (t, p = []) => sql.query(t, p) as Promise<Record<string, unknown>[]>
    await migrate(q)
    return q
  })().catch(e => { ready = undefined; throw e }))
}
export async function session() {
  const token = (await cookies()).get(SESSION)?.value
  if (!token || !loginReady()) return null
  const q = await db()
  const user = await userOf(q, token)
  return user && { q, user, token }
}
// 다른 사이트에서 보낸 변경 요청을 막는다.
export const sameOrigin = (req: Request) => req.headers.get('origin') === new URL(req.url).origin
export const fail = (status: number, message: string) => Response.json({ error: message }, { status })
export const cookieOpt = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' }
