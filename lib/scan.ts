// 애드온 파일 검사기. 파일 목록과 코드 글자만 받아 정보를 뽑고 알려진 문제를 찾는다. 코드를 실행하지 않는다.
// 규칙 근거: Blender 공식 릴리스 노트의 Python API 항목(4.0, 4.1, 5.0, 5.1)과 확장 만들기 문서
export type Entry = { path: string; text?: string }
export type Level = 'bad' | 'wa'
export type Issue = { r: string; lv: Level; at: string[]; n: number }
export type Op = { label: string; desc: string }
export type Scan = { file: string; size: number; at: number; kind: 'ext' | 'old' | 'none'; key: string; name: string; version: string; min: string; max: string; license: string; maker: string; tag: string; count: number; ops: Op[]; issues: Issue[]; skip: string[] }

type Rule = { t: string; why: string; since?: string; re?: RegExp; lv?: Level }
const mods = 'animsys_refactor|bl_console_utils|bl_i18n_utils|bl_previews_utils|bl_rna_utils|bl_text_utils|bl_ui_utils|bpy_restrict_state|console_python|console_shell|graphviz_export|keyingsets_utils|rna_info|rna_manual_reference|rna_xml'
export const RULES: Record<string, Rule> = {
  // 코드: Blender 새 버전에서 없어지거나 바뀐 것
  bgl: { since: '5.0', re: /^[ \t]*(?:import|from)[ \t]+bgl\b/gm, t: '없어진 bgl 모듈을 써요', why: '화면에 그리는 코드를 gpu 모듈로 바꿔야 해요.' },
  fcurves: { since: '5.0', re: /\baction\.(?:fcurves|groups|id_root)\b/g, t: '없어진 action.fcurves 방식을 써요', why: '애니메이션 값을 채널 묶음(channelbag)에서 읽도록 바꿔야 해요.' },
  nodetree: { since: '5.0', re: /\bscene\.node_tree\b/g, t: '없어진 scene.node_tree를 써요', why: 'scene.compositing_node_group으로 바꿔야 해요.' },
  eevee: { since: '5.0', re: /['"]BLENDER_EEVEE_NEXT['"]/g, t: 'EEVEE의 예전 이름을 써요', why: 'BLENDER_EEVEE_NEXT가 BLENDER_EEVEE로 바뀌었어요.' },
  sculpt: { since: '5.0', re: /\.sculpt_tool\b/g, t: '이름이 바뀐 sculpt_tool을 써요', why: 'sculpt_brush_type으로 바꿔야 해요.' },
  bindcode: { since: '5.0', re: /\.bindcode\b/g, t: '없어진 Image.bindcode를 써요', why: 'gpu.texture.from_image()로 바꿔야 해요.' },
  gpencil: { since: '5.0', lv: 'wa', re: /\bbpy\.types\.GPencil(?:Stroke|StrokePoint|Frames?|Layers?)\b/g, t: '이름이 바뀐 주석 기능을 써요', why: 'GPencil로 시작하던 이름이 Annotation으로 바뀌었어요.' },
  privmod: { since: '5.0', lv: 'wa', re: new RegExp(`^[ \\t]*(?:import|from)[ \\t]+(?:${mods})\\b`, 'gm'), t: 'Blender 내부 모듈을 써요', why: '이제 공개되지 않는 모듈이라 새 버전에서 불러오지 못할 수 있어요.' },
  smooth: { since: '4.1', re: /\b(?:use_auto_smooth|auto_smooth_angle|calc_normals_split|create_normals_split|free_normals_split)\b/g, t: '없어진 자동 부드럽게(auto smooth) 기능을 써요', why: 'corner_normals나 새 수정자 방식으로 바꿔야 해요.' },
  shader: { since: '4.0', re: /from_builtin\(\s*['"][23]D_/g, t: '예전 셰이더 이름을 써요', why: "이름 앞의 '2D_'나 '3D_'를 빼야 해요." },
  override: { since: '4.0', re: /\bbpy\.ops\.\w+\.\w+\(\s*(?:\w*override\w*|ctx|context(?:\.copy\(\))?)\s*[,)]/g, t: '없어진 방식으로 명령을 실행해요', why: 'context.temp_override()로 바꿔야 해요.' },
  nodeio: { since: '4.0', re: /\bnode_(?:tree|group)\.(?:inputs|outputs)\.new\(/g, t: '예전 노드 그룹 입출력 방식을 써요', why: 'interface.new_socket()으로 바꿔야 해요.' },
  sequence: { since: '5.0', lv: 'wa', re: /\bsequence_editor\.sequences(?:_all)?\b/g, t: '예전 영상 편집 이름을 써요', why: 'sequences가 strips로 바뀌었어요. 새 버전에서 되는지 확인하세요.' },
  // 묶음 파일
  noinfo: { t: '애드온 정보를 찾지 못했어요', why: 'blender_manifest.toml이나 bl_info가 없어서 Blender가 애드온으로 알아보지 못해요.' },
  nested: { t: 'ZIP 안에 또 ZIP이 있어요', why: '안에 있는 애드온 ZIP을 꺼내서 다시 올려 주세요.' },
  binary: { since: '5.1', t: '예전 Python용 모듈이 들어 있어요', why: 'Blender 5.1부터 Python 3.13을 써요. cp313용 모듈도 넣어야 해요.' },
  tagline: { t: '짧은 소개가 규칙에 맞지 않아요', why: 'manifest의 tagline은 64자까지이고 문장 부호로 끝낼 수 없어요.' },
  oldkind: { lv: 'wa', t: '예전 방식 애드온이에요', why: '설치는 되지만, Blender 4.2부터 쓰는 확장 방식으로 바꾸려면 blender_manifest.toml이 필요해요.' },
  license: { lv: 'wa', t: '라이선스를 찾지 못했어요', why: 'Superhive는 애드온에 GPL이나 MIT를 요구해요. 정보 파일이나 LICENSE 파일에 적어 주세요.' },
  network: { lv: 'wa', t: '인터넷을 쓰는데 이유가 적혀 있지 않아요', why: 'manifest의 [permissions]에 network와 이유를 적어 주세요.' },
  unregister: { lv: 'wa', t: 'register()만 있고 unregister()가 없어요', why: '애드온을 껐다 켤 때 오류가 나기 쉬워요.' },
  junk: { lv: 'wa', t: '필요 없는 파일이 들어 있어요', why: '판매용 ZIP에서는 빼는 것이 좋아요.' },
}
export const isBad = (s: Scan) => s.issues.filter(i => i.lv === 'bad' && !s.skip.includes(i.r))

const ver = (s: string) => s.split('.').map(x => parseInt(x, 10) || 0)
const less = (a: string, b: string) => { const x = ver(a), y = ver(b); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) < (y[i] ?? 0); return false }
/** 1.2, 1.2.0-beta 같은 버전을 1.2.0 꼴로 */
export const tidy = (s: string) => { const m = /^\s*v?(\d{1,4})(?:\.(\d{1,4}))?(?:\.(\d{1,4}))?/.exec(s); return m ? [m[1], m[2] ?? 0, m[3] ?? 0].map(Number).join('.') : '' }

// 주석과 설명용 긴 문자열을 지운다. 줄 번호가 밀리지 않게 줄바꿈은 남긴다.
const blank = (t: string) => t.replace(/("""[\s\S]*?"""|'''[\s\S]*?''')|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|#[^\n]*/g, (m, long, short) => (short ? m : long ? m.replace(/[^\n]/g, ' ') : ''))
const unq = (s: string) => s.replace(/\\(["'\\])/g, '$1').replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim()

function toml(t: string) {
  const top: Record<string, string> = {}, tables: Record<string, string[]> = {}
  const flat = t.replace(/("(?:\\.|[^"\\\n])*"|'[^'\n]*')|#[^\n]*/g, (m, s) => (s ? m : '')).replace(/\[[^\]=]*\](?=\s*(?:\n|$))/g, m => (/^\[\[?[\w. -]+\]?\]?$/.test(m) ? m : m.replace(/\n/g, ' ')))
  let tb = ''
  for (const line of flat.split('\n')) {
    const h = /^\s*\[\[?\s*([\w.-]+)\s*\]/.exec(line); if (h && !line.includes('=')) { tb = h[1]; tables[tb] ??= []; continue }
    const m = /^\s*([\w-]+)\s*=\s*(.*?)\s*$/.exec(line); if (!m) continue
    if (tb) { tables[tb].push(m[1]); continue }
    top[m[1]] = [...m[2].matchAll(/"((?:\\.|[^"\\])*)"|'([^']*)'/g)].map(x => unq(x[1] ?? x[2])).join(', ')
  }
  return { top, tables }
}
function blInfo(t: string) {
  const i = t.search(/^bl_info\s*=\s*\{/m); if (i < 0) return null
  const s = t.slice(t.indexOf('{', i)), str = (k: string) => { const m = new RegExp(`["']${k}["']\\s*:\\s*\\(?\\s*((?:(?:"(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*')\\s*)+)`).exec(s); return m ? unq([...m[1].matchAll(/"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'/g)].map(x => x[1] ?? x[2]).join('')) : '' }
  const tup = (k: string) => { const m = new RegExp(`["']${k}["']\\s*:\\s*[([]([\\d\\s,]+)`).exec(s); return m ? m[1].split(',').map(x => x.trim()).filter(Boolean).join('.') : '' }
  return { name: str('name'), version: tup('version'), min: tup('blender'), maker: str('author'), tag: str('description') }
}
// 버튼으로 나오는 기능(Operator)의 이름과 설명
function operators(t: string): Op[] {
  const out: Op[] = [], lines = t.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const m = /^class\s+(\w+)\s*\(([^)]*)\)\s*:/.exec(lines[i]); if (!m || !(/Operator\b/.test(m[2]) || /_OT_/.test(m[1]))) continue
    let j = i + 1; while (j < lines.length && (!lines[j].trim() || /^[ \t#)]/.test(lines[j]))) j++
    const body = lines.slice(i + 1, j).join('\n'), val = (k: string) => { const x = new RegExp(`^[ \\t]+${k}\\s*(?::\\s*\\w+\\s*)?=\\s*\\(?\\s*(?:"((?:\\\\.|[^"\\\\\\n])*)"|'((?:\\\\.|[^'\\\\\\n])*)')`, 'm').exec(body); return x ? unq(x[1] ?? x[2]) : '' }
    const doc = /^\s*(?:"""|''')\s*([^\n]*?)\s*(?:"""|'''|\n|$)/.exec(body)?.[1] ?? /^\s*"([^"\n]+)"\s*$/m.exec(body.split('\n')[0] ?? '')?.[1] ?? ''
    const label = val('bl_label'); if (label) out.push({ label: label.slice(0, 80), desc: (val('bl_description') || unq(doc)).slice(0, 200) })
    i = j - 1
  }
  return out
}

// 그 줄이 버전에 따라 갈라지는 곳 안에 있는지 본다. 'in' 이미 나눠 처리함, 'near' 바로 앞에 버전 확인이 있음
const BRANCH = /(?<![a-z])version|newer|older|hasattr|getattr|is_bl|bl_ver|blender_\d/i
function handled(lines: string[], at: number): 'in' | 'near' | '' {
  const ind = (t: string) => t.length - t.trimStart().length
  if (/^\s*(if|elif)\b/.test(lines[at]) && BRANCH.test(lines[at])) return 'in'
  let cur = ind(lines[at]), near = false, chain = /^\s*(else|elif|except)\b/.test(lines[at])
  for (let j = at - 1; j >= 0 && (cur > 0 || chain); j--) {
    const t = lines[j]; if (!t.trim()) continue
    const d = ind(t); if (d > cur) continue
    const head = /^\s*(if|elif|else|except|try|finally)\b/.exec(t)?.[1]
    if (d < cur) { cur = d; if (head === 'try') return 'in'; chain = head === 'else' || head === 'elif' || head === 'except'; if ((head === 'if' || head === 'elif') && BRANCH.test(t)) return 'in'; continue }
    if (chain) { if (head === 'try') return 'in'; if (head === 'if' || head === 'elif') { if (BRANCH.test(t)) return 'in'; if (head === 'if') chain = false } }
    else if (head === 'if' && BRANCH.test(t)) near = true
  }
  return near ? 'near' : ''
}

const base = (p: string) => p.slice(p.lastIndexOf('/') + 1), dir = (p: string) => p.slice(0, p.lastIndexOf('/') + 1)
const shallow = (a: Entry, b: Entry) => a.path.split('/').length - b.path.split('/').length || a.path.length - b.path.length
const JUNK = /(^|\/)(__pycache__|__MACOSX|\.git|\.idea|\.vscode)\/|(^|\/)(\.DS_Store|Thumbs\.db)$|\.pyc$|\.blend1$/

export function scan(all: Entry[], file: string, size: number, at: number): Scan {
  const mf = all.filter(e => base(e.path) === 'blender_manifest.toml' && e.text !== undefined).sort(shallow)[0]
  const infoFile = mf ? undefined : all.filter(e => e.text !== undefined && e.path.endsWith('.py') && /^bl_info\s*=/m.test(e.text)).sort(shallow)[0]
  // 저장소를 통째로 받은 ZIP이면 애드온 폴더 안만 본다.
  const root = dir((mf ?? infoFile)?.path ?? ''), list = all.filter(e => e.path.startsWith(root)), rel = (p: string) => p.slice(root.length)
  const s: Scan = { file: file.slice(0, 120), size, at, kind: 'none', key: '', name: '', version: '', min: '', max: '', license: '', maker: '', tag: '', count: list.length, ops: [], issues: [], skip: [] }
  const add = (r: string, where: string, lv: Level = RULES[r].lv ?? 'bad') => {
    const old = s.issues.find(i => i.r === r); if (!old) return void s.issues.push({ r, lv, at: where ? [where.slice(-160)] : [], n: 1 })
    old.n++; if (lv === 'bad' && old.lv !== 'bad') { old.lv = 'bad'; old.at.unshift(where.slice(-160)) } else old.at.push(where.slice(-160)); old.at = old.at.slice(0, 5)
  }
  let net = false
  if (mf) {
    const { top, tables } = toml(mf.text!)
    Object.assign(s, { kind: 'ext', key: top.id ?? '', name: top.name ?? '', version: top.version ?? '', min: top.blender_version_min ?? '', max: top.blender_version_max ?? '', license: (top.license ?? '').replace(/SPDX:/g, ''), maker: top.maintainer ?? '', tag: top.tagline ?? '' })
    net = !!tables.permissions?.includes('network')
    if (s.tag.length > 64 || /[.!?,;:]$/.test(s.tag)) add('tagline', rel(mf.path))
  } else if (infoFile) { Object.assign(s, { kind: 'old' }, blInfo(infoFile.text!) ?? {}); add('oldkind', '') }
  else add(all.some(e => /\.zip$/i.test(e.path)) ? 'nested' : 'noinfo', '')
  for (const k of ['key', 'name', 'version', 'min', 'max', 'license', 'maker', 'tag'] as const) s[k] = s[k].slice(0, k === 'version' || k === 'min' || k === 'max' ? 20 : 120)
  if (!s.license) {
    const l = list.find(e => /^(LICEN[CS]E|COPYING)/i.test(base(e.path)) && e.text)?.text ?? all.find(e => /^(LICEN[CS]E|COPYING)/i.test(base(e.path)) && e.text)?.text ?? '', spdx = list.map(e => /SPDX-License-Identifier:\s*([\w.+-]+)/.exec(e.text ?? '')?.[1]).find(Boolean)
    s.license = spdx ?? (/GNU GENERAL PUBLIC LICENSE\s+Version 3/i.test(l) ? 'GPL-3.0' : /GNU GENERAL PUBLIC LICENSE\s+Version 2/i.test(l) ? 'GPL-2.0' : /MIT License|Permission is hereby granted, free of charge/i.test(l) ? 'MIT' : '')
    if (!s.license && s.kind !== 'none') add('license', '')
  }
  const off = (r: Rule) => !!(r.since && s.max && !less(r.since, s.max)) // 그 버전을 지원하지 않는다고 적었으면 묻지 않는다
  let reg = '', unreg = false
  for (const e of list) if (e.text !== undefined && e.path.endsWith('.py')) {
    const code = blank(e.text), p = rel(e.path), lines = code.split('\n')
    const line = (i: number) => code.slice(0, i).split('\n').length
    for (const [k, r] of Object.entries(RULES)) if (r.re && !off(r)) for (const m of code.matchAll(r.re)) {
      const hit = m.index + (m[0].length - m[0].trimStart().length), no = line(hit), h = handled(lines, no - 1)
      if (h === 'in' || (k === 'eevee' && /['"]BLENDER_EEVEE['"]/.test(lines[no - 1]))) continue
      add(k, `${p} ${no}번째 줄`, h === 'near' || (k === 'eevee' && /['"]BLENDER_EEVEE['"]/.test(code)) ? 'wa' : r.lv ?? 'bad')
    }
    if (s.kind === 'ext' && !net) { const m = /^[ \t]*(?:import|from)[ \t]+(?:requests|urllib3?(?!\.parse)|http\.client|socket|aiohttp|httpx)\b/m.exec(code); if (m && !/^\s*from\s+urllib\s+import\s+parse\s*$/m.test(m[0] + code.slice(m.index + m[0].length).split('\n')[0])) add('network', `${p} ${line(m.index + m[0].length)}번째 줄`) }
    if (/^def register\(/m.test(code)) { if (!/^def unregister\(|^(?:\w+\s*,\s*)*unregister\b.*=/m.test(code)) reg ||= p; else unreg = true }
    if (s.ops.length < 40) s.ops.push(...operators(e.text))
  }
  if (reg && !unreg) add('unregister', reg)
  s.ops = s.ops.filter((o, i) => s.ops.findIndex(x => x.label === o.label) === i).slice(0, 40)
  const bin = list.filter(e => /\.(whl|pyd|so)$/i.test(e.path) && /(?:cp|cpython-)3\d+/.test(base(e.path)) && !/abi3/.test(base(e.path)))
  if (bin.length && !off(RULES.binary) && !bin.some(e => /(?:cp|cpython-)313/.test(base(e.path)))) for (const e of bin) add('binary', rel(e.path))
  for (const e of list) if (JUNK.test(e.path)) add('junk', rel(e.path))
  s.issues.sort((a, b) => Number(a.lv === 'wa') - Number(b.lv === 'wa'))
  return s
}

// 저장된 값 거르기
export function cleanScan(raw: unknown): Scan | undefined {
  if (!raw || typeof raw !== 'object') return
  const o = raw as Record<string, unknown>, t = (v: unknown, n = 120) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0), arr = (v: unknown) => (Array.isArray(v) ? v : [])
  if (o.kind !== 'ext' && o.kind !== 'old' && o.kind !== 'none') return
  return { file: t(o.file), size: num(o.size), at: num(o.at), kind: o.kind, key: t(o.key), name: t(o.name), version: t(o.version, 20), min: t(o.min, 20), max: t(o.max, 20), license: t(o.license), maker: t(o.maker), tag: t(o.tag), count: num(o.count),
    ops: arr(o.ops).slice(0, 40).filter(x => x && t(x.label)).map(x => ({ label: t(x.label, 80), desc: t(x.desc, 200) })),
    issues: arr(o.issues).filter(x => x && typeof x.r === 'string' && Object.hasOwn(RULES, x.r)).slice(0, 30).map(x => ({ r: x.r, lv: x.lv === 'wa' ? 'wa' as const : 'bad' as const, at: arr(x.at).slice(0, 5).map(y => t(y, 160)), n: num(x.n) })),
    skip: arr(o.skip).filter(x => typeof x === 'string' && Object.hasOwn(RULES, x)).slice(0, 30) }
}
