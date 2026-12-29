import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { cookieOpt, loginReady } from '@/lib/server'

export async function GET(req: Request) {
  const origin = new URL(req.url).origin
  if (!loginReady()) return NextResponse.redirect(`${origin}/settings?login=notready`)
  const state = randomBytes(24).toString('base64url'), verifier = randomBytes(48).toString('base64url')
  const u = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  u.search = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: `${origin}/api/auth/google/callback`, response_type: 'code', scope: 'openid email profile', state, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account' }).toString()
  const res = NextResponse.redirect(u)
  res.cookies.set('as_oauth', `${state}.${verifier}`, { ...cookieOpt, maxAge: 600 })
  return res
}
