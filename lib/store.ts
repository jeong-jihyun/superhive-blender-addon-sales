import { createHash, randomBytes } from 'node:crypto'
import { clean, type Workspace } from './core.ts'

export type Query = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>
export type User = { id: string; name: string; email: string }
export const SESSION_DAYS = 90
const hash = (t: string) => createHash('sha256').update(t).digest('hex')

export async function migrate(q: Query) {
  await q(`create table if not exists users (id bigint generated always as identity primary key, google_sub text unique not null, name text not null, email text not null, created_at timestamptz not null default now())`)
  await q(`create table if not exists sessions (token_hash text primary key, user_id bigint not null references users(id) on delete cascade, expires_at timestamptz not null)`)
  await q(`create table if not exists workspaces (user_id bigint primary key references users(id) on delete cascade, data jsonb not null, revision integer not null default 1, updated_at timestamptz not null default now())`)
  await q(`create table if not exists settings (key text primary key, value text not null)`)
  await q(`create table if not exists blender_runs (id uuid primary key, user_id bigint not null references users(id) on delete cascade, status text not null default 'run', result jsonb, at timestamptz not null default now())`)
}

export async function signIn(q: Query, p: { sub: string; name: string; email: string }): Promise<string> {
  const [u] = await q(`insert into users (google_sub, name, email) values ($1,$2,$3) on conflict (google_sub) do update set name = excluded.name, email = excluded.email returning id`, [p.sub, p.name.slice(0, 100), p.email.slice(0, 200)])
  const token = randomBytes(32).toString('base64url')
  await q(`delete from sessions where expires_at < now()`)
  // 비밀 값 원문은 저장하지 않고 해시만 남긴다.
  await q(`insert into sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))`, [hash(token), u.id, SESSION_DAYS])
  return token
}

export async function userOf(q: Query, token: string | undefined): Promise<User | null> {
  if (!token) return null
  const [u] = await q(`select u.id, u.name, u.email from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [hash(token)])
  return u ? { id: String(u.id), name: String(u.name), email: String(u.email) } : null
}

export const signOut = (q: Query, token: string) => q(`delete from sessions where token_hash = $1`, [hash(token)])
export const deleteUser = (q: Query, id: string) => q(`delete from users where id = $1`, [id])

export async function load(q: Query, userId: string): Promise<{ data: Workspace; revision: number }> {
  const [r] = await q(`select data, revision from workspaces where user_id = $1`, [userId])
  return r ? { data: clean(r.data), revision: Number(r.revision) } : { data: clean(null), revision: 0 }
}

// 내가 본 판(revision)이 그대로일 때만 저장한다. 다른 기기가 먼저 저장했으면 null.
export async function save(q: Query, userId: string, data: Workspace, revision: number): Promise<number | null> {
  const json = JSON.stringify(data)
  const rows = revision === 0
    ? await q(`insert into workspaces (user_id, data) values ($1, $2::jsonb) on conflict (user_id) do nothing returning revision`, [userId, json])
    : await q(`update workspaces set data = $2::jsonb, revision = revision + 1, updated_at = now() where user_id = $1 and revision = $3 returning revision`, [userId, json, revision])
  return rows[0] ? Number(rows[0].revision) : null
}

// Blender 자동 시험 기록. Vercel 무료 한도(월 CPU 5시간)를 넘지 않게 횟수를 막는다.
export const DAY_RUNS = 20, MONTH_RUNS = 400
export async function startRun(q: Query, userId: string, id: string): Promise<'ok' | 'busy' | 'day' | 'month'> {
  await q(`delete from blender_runs where at < now() - interval '31 days'`)
  const [c] = await q(`select count(*) filter (where user_id = $1 and at > now() - interval '1 day') as day, count(*) filter (where user_id = $1 and status in ('run','setup') and at > now() - interval '6 minutes') as busy, count(*) as month from blender_runs`, [userId])
  if (Number(c.busy)) return 'busy'
  if (Number(c.day) >= DAY_RUNS) return 'day'
  if (Number(c.month) >= MONTH_RUNS) return 'month'
  await q(`insert into blender_runs (id, user_id) values ($1, $2)`, [id, userId])
  return 'ok'
}
export const setRun = (q: Query, id: string, status: 'run' | 'setup' | 'done' | 'error', result: unknown = null) => q(`update blender_runs set status = $2, result = $3::jsonb where id = $1`, [id, status, JSON.stringify(result)])
export async function getRun(q: Query, userId: string, id: string) {
  const [r] = await q(`select status, result, at < now() - interval '6 minutes' as late from blender_runs where id = $1 and user_id = $2`, [id, userId])
  return r ? { status: r.late && (r.status === 'run' || r.status === 'setup') ? 'error' : String(r.status), result: r.result } : null
}
export const getSetting = async (q: Query, key: string) => (await q(`select value from settings where key = $1`, [key]))[0]?.value as string | undefined
export const setSetting = (q: Query, key: string, value: string) => q(`insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value`, [key, value])
