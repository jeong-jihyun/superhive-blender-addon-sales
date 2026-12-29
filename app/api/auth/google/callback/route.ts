import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { cookieOpt, db, loginReady, SESSION } from '@/lib/server'
import { SESSION_DAYS, signIn } from '@/lib/store'

export async function GET(req: Request) {
  const url = new URL(req.url)
  const back = (r: string) => { const x = NextResponse.redirect(`${url.origin}/settings?login=${r}`); x.cookies.delete('as_oauth'); return x }
  const [state, verifier] = ((await cookies()).get('as_oauth')?.value ?? '').split('.')
  const code = url.searchParams.get('code')
  if (url.searchParams.get('error')) return back('cancel')
  if (!loginReady() || !code || !state || !verifier || url.searchParams.get('state') !== state) return back('fail')
  try {
    const t = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, redirect_uri: `${url.origin}/api/auth/google/callback`, grant_type: 'authorization_code', code_verifier: verifier }) })
    if (!t.ok) throw new Error(`token ${t.status}`)
    const { access_token } = await t.json()
    const p = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${access_token}` } })
    if (!p.ok) throw new Error(`userinfo ${p.status}`)
    const me = await p.json()
    if (typeof me.sub !== 'string') throw new Error('no sub')
    const token = await signIn(await db(), { sub: me.sub, name: String(me.name ?? '제작자'), email: String(me.email ?? '') })
    const res = back('ok')
    res.cookies.set(SESSION, token, { ...cookieOpt, maxAge: SESSION_DAYS * 86400 })
    return res
  } catch (e) {
    console.error('google login failed', e instanceof Error ? e.message : e)
    return back('fail')
  }
}
