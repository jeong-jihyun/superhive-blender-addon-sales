// 화면과 서버가 함께 쓰는 순수 함수. 저장 형식을 바꿀 때는 clean()에서 옛 형식을 받아 줄 것.
export type Addon = { id: string; name: string; task: string; limits: string; version: string; createdAt: number; updatedAt: number }
export type Workspace = { addons: Addon[]; removed: Record<string, number>; versions: string[]; versionsAt: number }

export const DEFAULT_VERSIONS = ['4.5 LTS', '5.2 LTS', '5.3']
export const MAX_VERSIONS = 6
export const empty = (): Workspace => ({ addons: [], removed: {}, versions: [...DEFAULT_VERSIONS], versionsAt: 0 })

export type AddonInput = Pick<Addon, 'name' | 'task' | 'limits' | 'version'>
export function checkAddon(i: AddonInput): Partial<Record<keyof AddonInput, string>> {
  const e: Partial<Record<keyof AddonInput, string>> = {}
  const n = i.name.trim().length
  if (n < 2 || n > 60) e.name = '이름은 2자에서 60자 사이로 적어 주세요'
  if (!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(i.version.trim())) e.version = '버전은 1.4.0처럼 적어 주세요'
  if (i.task.length > 500) e.task = '500자까지 적을 수 있어요'
  if (i.limits.length > 500) e.limits = '500자까지 적을 수 있어요'
  return e
}

export function checkVersion(v: string, list: string[]): string | null {
  const m = /^(\d+)\.\d+( LTS)?$/.exec(v)
  if (!m || Number(m[1]) < 4) return '4.0 이상 버전을 5.4처럼 적어 주세요'
  if (list.some(x => x.replace(' LTS', '') === v.replace(' LTS', ''))) return '이미 있는 버전이에요'
  if (list.length >= MAX_VERSIONS) return `버전은 ${MAX_VERSIONS}개까지 넣을 수 있어요`
  return null
}

export type Todo = { addon: Addon; text: string }
export const missing = (a: Addon): string[] => [
  ...(a.task.trim() ? [] : ['줄여 주는 반복 작업을 적어 주세요']),
  ...(a.limits.trim() ? [] : ['알려진 제한을 적어 주세요']),
]
export const todos = (w: Workspace): Todo[] => w.addons.flatMap(addon => missing(addon).map(text => ({ addon, text })))

// 두 기기의 기록 합치기: 애드온마다 나중에 고친 쪽을 남기고, 지운 뒤 고치지 않은 것은 지운 채로 둔다.
export function merge(a: Workspace, b: Workspace): Workspace {
  const removed: Record<string, number> = { ...a.removed }
  for (const [id, at] of Object.entries(b.removed)) removed[id] = Math.max(removed[id] ?? 0, at)
  const map = new Map<string, Addon>()
  for (const x of [...a.addons, ...b.addons]) {
    const old = map.get(x.id)
    if (!old || x.updatedAt > old.updatedAt) map.set(x.id, x)
  }
  const addons = [...map.values()].filter(x => !(removed[x.id] >= x.updatedAt)).sort((x, y) => y.createdAt - x.createdAt || x.id.localeCompare(y.id))
  for (const x of addons) delete removed[x.id]
  const v = b.versionsAt > a.versionsAt ? b : a
  return { addons, removed, versions: [...v.versions], versionsAt: v.versionsAt }
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)
const isId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && v !== '__proto__'

// 저장소나 요청에서 온 값을 믿지 않고 형식에 맞는 것만 남긴다.
export function clean(raw: unknown): Workspace {
  const w = empty()
  if (!raw || typeof raw !== 'object') return w
  const r = raw as Record<string, unknown>
  if (Array.isArray(r.addons)) for (const x of r.addons.slice(0, 1000)) {
    if (!x || typeof x !== 'object') continue
    const o = x as Record<string, unknown>
    if (!isId(o.id) || !str(o.name, 60).trim() || w.addons.some(k => k.id === o.id)) continue
    w.addons.push({ id: o.id, name: str(o.name, 60), task: str(o.task, 500), limits: str(o.limits, 500), version: str(o.version, 14) || '0.1.0', createdAt: num(o.createdAt), updatedAt: num(o.updatedAt) })
  }
  if (r.removed && typeof r.removed === 'object') for (const [k, v] of Object.entries(r.removed).slice(-2000)) if (isId(k)) w.removed[k] = num(v)
  if (Array.isArray(r.versions)) {
    const vs: string[] = []
    for (const v of r.versions) if (typeof v === 'string' && !checkVersion(v, vs)) vs.push(v)
    if (vs.length) { w.versions = vs; w.versionsAt = num(r.versionsAt) }
  }
  return w
}
