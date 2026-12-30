// 화면과 서버가 함께 쓰는 순수 함수. 저장 형식을 바꿀 때는 clean()에서 옛 형식을 받아 줄 것.
import { cleanScan, isBad, RULES, tidy, type Scan } from './scan.ts'
import { MAX_SALES, order, type Import, type Sale } from './sales.ts'

export type FileRow = { id: string; name: string; source: string; license: string; ok: boolean }
export type TestRow = { result: 'pass' | 'fail'; os: string; date: string; memo: string; link: string; version: string }
export const CHECKS = [
  ['guide', '설치 방법을 적었어요', '설치 방법을 적어 주세요'],
  ['log', '바뀐 점을 적었어요', '바뀐 점을 적어 주세요'],
  ['pkg', '묶음 파일에 넣을 것과 뺄 것을 확인했어요', '묶음 파일에 넣을 것과 뺄 것을 확인해 주세요'],
  ['mark', '상품 페이지에 라이선스를 적었어요', '상품 페이지에 라이선스를 적어 주세요'],
] as const
export type CheckKey = (typeof CHECKS)[number][0]
/** 판매 그림. 그림 파일은 올린 기기에만 있고(lib/files.ts), 여기에는 순서와 설정만 남긴다. */
export type Shot = { id: string; cap: string; fit: 'cover' | 'contain'; w: number }
// Superhive 상품 안내(2026-12 확인): 그림 5장 이상, 2:1, 가로 1200px 이상, 상품 글은 영어
export const NEED_SHOTS = 5, MAX_SHOTS = 12, MIN_SHOT_W = 1200
export type Addon = { id: string; name: string; task: string; limits: string; intro: string; version: string; files: FileRow[]; tests: Record<string, TestRow>; checks: CheckKey[]; scan?: Scan; shots?: Shot[]; introEn?: string; limitsEn?: string; createdAt: number; updatedAt: number }
export type Workspace = { addons: Addon[]; removed: Record<string, number>; versions: string[]; versionsAt: number; sales: Sale[]; imports: Import[]; salesClearedAt: number }

export const newAddon = (id: string, i: AddonInput, at: number): Addon => ({ id, ...i, intro: '', files: [], tests: {}, checks: [], createdAt: at, updatedAt: at })

export const DEFAULT_VERSIONS = ['4.5 LTS', '5.2 LTS', '5.3']
export const MAX_VERSIONS = 6
export const empty = (): Workspace => ({ addons: [], removed: {}, versions: [...DEFAULT_VERSIONS], versionsAt: 0, sales: [], imports: [], salesClearedAt: 0 })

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

// 애드온 버전이 바뀌면 예전 시험은 근거가 되지 않는다.
export type TestState = 'pass' | 'fail' | 'old' | 'none'
export const testState = (a: Addon, blender: string): TestState => {
  const t = a.tests[blender]
  return !t ? 'none' : t.version !== a.version ? 'old' : t.result
}
export const supported = (a: Addon, versions: string[]) => versions.filter(v => testState(a, v) === 'pass')

export type Tab = 'scan' | 'license' | 'test' | 'final' | 'page' | 'shots'
export type Blocker = { tab: Tab | 'info'; text: string }
// 출시 점검: 하나라도 남아 있으면 출시 보류
export function blockers(a: Addon, versions: string[]): Blocker[] {
  const b: Blocker[] = []
  if (!a.task.trim()) b.push({ tab: 'info', text: '줄여 주는 반복 작업을 적어 주세요' })
  if (!a.files.length) b.push({ tab: 'license', text: '사용한 파일의 출처를 적어 주세요' })
  for (const f of a.files) if (!f.ok) b.push({ tab: 'license', text: `${f.name}의 출처를 확인해 주세요` })
  if (a.scan) { const n = isBad(a.scan).length; if (n) b.push({ tab: 'scan', text: `파일 검사에서 찾은 문제 ${n}개를 고쳐 주세요` }) }
  if (!supported(a, versions).length) b.push({ tab: 'test', text: '통과한 Blender 버전이 하나 이상 필요해요' })
  const n = NEED_SHOTS - (a.shots?.length ?? 0)
  if (n > 0) b.push({ tab: 'shots', text: `판매 그림이 ${n}장 더 필요해요` })
  if (a.intro.trim().length < 20) b.push({ tab: 'page', text: '하는 일을 20자 이상 적어 주세요' })
  if (introEn(a).trim().length < 20) b.push({ tab: 'page', text: '영어 소개를 20자 이상 적어 주세요' })
  if (!a.limits.trim()) b.push({ tab: 'page', text: '알려진 제한을 적어 주세요' })
  for (const [k, , t] of CHECKS) if (!a.checks.includes(k)) b.push({ tab: 'final', text: t })
  return b
}
export const steps = (a: Addon, versions: string[]) => {
  const left = new Set(blockers(a, versions).map(x => x.tab))
  return [!left.has('license'), !left.has('test') && !left.has('scan'), !left.has('final') && !left.has('shots') && !left.has('page') && !left.has('info')]
}

// 검사한 파일을 애드온 기록에 옮긴다. 직접 적은 내용은 덮어쓰지 않고, 이름과 버전만 파일을 따른다.
export function applyScan(a: Addon, s: Scan, uid: () => string): Partial<Addon> {
  const version = tidy(s.version) || a.version, have = new Set(a.files.map(f => f.name))
  const files = have.has('Python 코드') || s.kind === 'none' ? a.files : [...a.files, { id: uid(), name: 'Python 코드', source: '', license: s.license.slice(0, 80), ok: false }]
  const skip = (a.scan?.skip ?? []).filter(k => s.issues.some(i => i.r === k))
  return { name: s.name.trim().length > 1 ? s.name.trim().slice(0, 60) : a.name, version, intro: a.intro || s.tag, files, checks: version === a.version ? a.checks : [], scan: { ...s, skip } }
}
export const sameAddon = (a: Addon, s: Scan) => (s.key && a.scan?.key ? a.scan.key === s.key : !!s.name && a.name.toLowerCase() === s.name.trim().toLowerCase())

export function checkFile(f: Omit<FileRow, 'id'>): string | null {
  if (!f.name.trim()) return '파일 이름을 적어 주세요'
  if (f.ok && (!f.source.trim() || !f.license.trim())) return '확인으로 바꾸려면 출처와 라이선스가 필요해요'
  return null
}
export function checkTest(t: Pick<TestRow, 'result' | 'memo' | 'link' | 'date'>): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return '시험한 날짜를 골라 주세요'
  if (t.result === 'fail' && !t.memo.trim()) return '실패한 이유를 적어 주세요'
  if (t.link.trim() && !isLink(t.link)) return '링크는 https://로 시작해야 해요'
  return null
}
export const isLink = (s: string) => /^https?:\/\/[^\s]+$/i.test(s.trim())

// 소개 글 초안. 통과한 버전과 확인한 라이선스만 들어간다.
/** 영어 소개를 따로 적지 않았으면 애드온 파일의 짧은 소개를 쓴다. */
export const introEn = (a: Addon) => a.introEn ?? a.scan?.tag ?? ''
const install = (a: Addon) => ['1. Download the ZIP file. Do not unzip it.', `2. In Blender, open Edit > Preferences > ${a.scan?.kind === 'old' ? 'Add-ons' : 'Get Extensions'}.`, '3. Open the menu in the top right corner and choose Install from Disk.', '4. Select the ZIP file and check that the add-on is enabled.'].join('\n')
/** 판매 자료에 넣는 검사 결과 */
export const report = (a: Addon) => !a.scan ? '검사한 파일이 없어요.' : [`${a.name} v${a.version} 검사 결과`, `파일: ${a.scan.file}`, ...(a.scan.issues.length ? a.scan.issues.map(i => `${a.scan!.skip.includes(i.r) ? '[괜찮다고 표시함]' : i.lv === 'bad' ? '[고쳐야 해요]' : '[확인하세요]'} ${RULES[i.r].t}\n${RULES[i.r].why}${i.at.map(x => `\n- ${x}`).join('')}`) : ['알려진 문제를 찾지 못했어요.'])].join('\n\n')
export function draft(a: Addon, versions: string[], lang: 'ko' | 'en'): string {
  const ko = lang === 'ko', v = supported(a, versions).join(', ')
  const lic = [...new Set(a.files.filter(f => f.ok).map(f => f.license))].join(', ')
  const part = (h: string, body: string, none: string) => `${h}\n${body.trim() || none}`
  return [`${a.name} v${a.version}`, (ko ? a.intro : introEn(a)).trim() || (ko ? '(하는 일을 아직 적지 않음)' : '(not written yet)'),
    ...(a.scan?.ops.length ? [part(ko ? '기능' : 'Features', a.scan.ops.map(o => `- ${o.label}${o.desc ? `: ${o.desc}` : ''}`).join('\n'), '')] : []),
    part(ko ? '지원 버전' : 'Compatibility', v && `Blender ${v}`, ko ? '(시험을 통과한 버전 없음)' : '(no tested version yet)'),
    ...(ko ? [] : [part('Installation', install(a), '')]),
    part(ko ? '알려진 제한' : 'Known limitations', ko ? a.limits : a.limitsEn ?? '', ko ? '(아직 적지 않음)' : '(not written yet)'),
    part(ko ? '라이선스' : 'License', lic, ko ? '(아직 확인하지 않음)' : '(not confirmed yet)')].join('\n\n')
}

// 내려받은 파일에서 되살리기: 없던 것만 더하고, 지금 있는 기록은 더 최근 것을 남긴다.
export function restore(now: Workspace, file: Workspace, at: number): Workspace {
  const have = new Set(now.addons.map(x => x.id)), keys = new Set(now.sales.map(x => x.k))
  return merge(now, { ...file, removed: {}, versionsAt: 0, salesClearedAt: 0, addons: file.addons.map(x => (have.has(x.id) ? x : { ...x, updatedAt: at })), sales: file.sales.filter(x => !keys.has(x.k)).map(x => ({ ...x, t: at })), imports: file.imports.filter(x => x.at > now.salesClearedAt) })
}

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
  // 판매: 같은 줄은 나중에 넣은 값으로, 모두 지운 시각보다 먼저 넣은 것은 버린다.
  const salesClearedAt = Math.max(a.salesClearedAt, b.salesClearedAt), sm = new Map<string, Sale>(), im = new Map<number, Import>()
  for (const x of [...a.sales, ...b.sales]) if (x.t > salesClearedAt && x.t >= (sm.get(x.k)?.t ?? 0)) sm.set(x.k, x)
  for (const x of [...a.imports, ...b.imports]) if (x.at > salesClearedAt) im.set(x.at, x)
  return { addons, removed, versions: [...v.versions], versionsAt: v.versionsAt, sales: order([...sm.values()]), imports: [...im.values()].sort((x, y) => y.at - x.at), salesClearedAt }
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0)
const isId = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && v !== '__proto__'

const cleanFiles = (raw: unknown): FileRow[] => (Array.isArray(raw) ? raw : []).slice(0, 300).flatMap(x => {
  if (!x || typeof x !== 'object' || !isId(x.id) || !str(x.name, 120).trim()) return []
  const f = { id: x.id, name: str(x.name, 120), source: str(x.source, 500), license: str(x.license, 80), ok: x.ok === true }
  return [{ ...f, ok: f.ok && !checkFile(f) }]
})
const cleanShots = (raw: unknown): Shot[] => (Array.isArray(raw) ? raw : []).slice(0, MAX_SHOTS).flatMap((x, i, all) => (x && isId(x.id) && all.findIndex(y => y?.id === x.id) === i ? [{ id: x.id, cap: str(x.cap, 60), fit: x.fit === 'contain' ? 'contain' as const : 'cover' as const, w: num(x.w) }] : []))
const cleanTests = (raw: unknown): Record<string, TestRow> => {
  const out: Record<string, TestRow> = {}
  if (raw && typeof raw === 'object') for (const [k, x] of Object.entries(raw as Record<string, Record<string, unknown>>).slice(0, 40)) {
    if (checkVersion(k, []) || !x || (x.result !== 'pass' && x.result !== 'fail')) continue
    out[k] = { result: x.result, os: str(x.os, 40), date: str(x.date, 10), memo: str(x.memo, 1000), link: str(x.link, 500), version: str(x.version, 14) }
  }
  return out
}

// 저장소나 요청에서 온 값을 믿지 않고 형식에 맞는 것만 남긴다.
export function clean(raw: unknown): Workspace {
  const w = empty()
  if (!raw || typeof raw !== 'object') return w
  const r = raw as Record<string, unknown>
  if (Array.isArray(r.addons)) for (const x of r.addons.slice(0, 1000)) {
    if (!x || typeof x !== 'object') continue
    const o = x as Record<string, unknown>
    if (!isId(o.id) || !str(o.name, 60).trim() || w.addons.some(k => k.id === o.id)) continue
    const sc = cleanScan(o.scan), sh = cleanShots(o.shots)
    w.addons.push({ id: o.id, name: str(o.name, 60), task: str(o.task, 500), limits: str(o.limits, 500), intro: str(o.intro, 500), version: str(o.version, 14) || '0.1.0', files: cleanFiles(o.files), tests: cleanTests(o.tests), checks: CHECKS.map(c => c[0]).filter(k => Array.isArray(o.checks) && o.checks.includes(k)), ...(sc && { scan: sc }), ...(sh.length && { shots: sh }), ...(typeof o.introEn === 'string' && { introEn: str(o.introEn, 500) }), ...(typeof o.limitsEn === 'string' && { limitsEn: str(o.limitsEn, 500) }), createdAt: num(o.createdAt), updatedAt: num(o.updatedAt) })
  }
  if (r.removed && typeof r.removed === 'object') for (const [k, v] of Object.entries(r.removed).slice(-2000)) if (isId(k)) w.removed[k] = num(v)
  if (Array.isArray(r.versions)) {
    const vs: string[] = []
    for (const v of r.versions) if (typeof v === 'string' && !checkVersion(v, vs)) vs.push(v)
    if (vs.length) { w.versions = vs; w.versionsAt = num(r.versionsAt) }
  }
  if (Array.isArray(r.sales)) {
    const seen = new Set<string>()
    for (const x of r.sales.slice(0, MAX_SALES)) {
      if (!x || !isId(x.k) || seen.has(x.k) || !str(x.p, 120) || !Number.isInteger(x.a) || !Number.isInteger(x.e)) continue
      seen.add(x.k); w.sales.push({ k: x.k, d: /^\d{4}-\d{2}-\d{2}$/.test(x.d) ? x.d : '', p: str(x.p, 120), a: x.a, e: x.e, r: x.r === true, t: num(x.t) })
    }
    order(w.sales)
  }
  if (Array.isArray(r.imports)) w.imports = r.imports.slice(0, 200).filter(x => x && num(x.at)).map(x => ({ at: num(x.at), name: str(x.name, 120), n: num(x.n) }))
  w.salesClearedAt = num(r.salesClearedAt)
  return w
}
