import { test } from 'node:test'
import assert from 'node:assert/strict'
import { strToU8, zipSync } from 'fflate'
import { applyScan, blockers, checkFile, clean, draft, empty, newAddon, sameAddon } from '../lib/core.ts'
import { cleanScan, isBad, RULES, scan, tidy } from '../lib/scan.ts'
import { addSamples, isSample, SAMPLES, sampleZip } from '../lib/samples.ts'
import { readZip } from '../lib/zip.ts'

const M = 'schema_version = "1.0.0"\nid = "t" # 이름\nversion = "1.0.0"\nname = "Tool # 1"\ntagline = "Do it"\nmaintainer = \'Me\'\nblender_version_min = "4.2.0"\nlicense = [\n  "SPDX:GPL-3.0-or-later", # 주석\n]\n'
const S = (code: string, manifest = M, more: Record<string, string> = {}) => scan([{ path: 't/blender_manifest.toml', text: manifest }, { path: 't/__init__.py', text: code }, ...Object.entries(more).map(([path, text]) => ({ path, text }))], 't.zip', 10, 1)
const ids = (code: string, manifest?: string) => S(code, manifest).issues.map(i => i.r)

test('manifest에서 정보를 뽑는다', () => {
  const s = S('import bpy\n'); assert.deepEqual([s.kind, s.key, s.name, s.version, s.min, s.license, s.maker, s.tag, s.issues.length], ['ext', 't', 'Tool # 1', '1.0.0', '4.2.0', 'GPL-3.0-or-later', 'Me', 'Do it', 0])
})
test('bl_info에서 정보를 뽑고, 저장소 ZIP이면 애드온 폴더만 본다', () => {
  const s = scan([{ path: 'r/README.md' }, { path: 'r/tools/x.py', text: 'import bgl\n' }, { path: 'r/LICENSE', text: 'MIT License' }, { path: 'r/addon/__init__.py', text: 'bl_info = {\n "name": "Old Tool",\n \'author\': "Me",\n "version": (1, 2),\n "blender": (3, 6, 0),\n "description": "One "\n   "two",\n}\n' }], 'r.zip', 1, 1)
  assert.deepEqual([s.kind, s.name, s.version, s.min, s.maker, s.tag, s.license, s.count, s.issues.map(i => i.r)], ['old', 'Old Tool', '1.2', '3.6.0', 'Me', 'One two', 'MIT', 1, ['oldkind']]); assert.equal(tidy('1.2'), '1.2.0'); assert.equal(tidy('2.0.1-beta'), '2.0.1'); assert.equal(tidy('x'), '')
})
test('없어진 기능을 찾는다', () => {
  const cases: [string, string][] = [['bgl', 'import bgl\n'], ['bgl', 'def f():\n    from bgl import glEnable\n'], ['fcurves', 'for c in action.fcurves:\n    pass\n'], ['fcurves', 'x = obj.animation_data.action.fcurves\n'], ['nodetree', 't = context.scene.node_tree\n'], ['eevee', 's.render.engine = "BLENDER_EEVEE_NEXT"\n'], ['sculpt', 'if b.sculpt_tool == "DRAW": pass\n'], ['bindcode', 'i.bindcode\n'], ['smooth', 'm.use_auto_smooth = True\n'], ['shader', "gpu.shader.from_builtin('3D_UNIFORM_COLOR')\n"], ['override', 'bpy.ops.object.delete(override)\n'], ['override', "bpy.ops.object.delete(context.copy(), use_global=False)\n"], ['nodeio', 'node_group.inputs.new("a","b")\n'], ['gpencil', 'x = bpy.types.GPencilStroke\n'], ['privmod', 'import rna_xml\n'], ['sequence', 's.sequence_editor.sequences\n']]
  for (const [k, c] of cases) { const i = S(c).issues; assert.deepEqual(i.map(x => x.r), [k], c); assert.equal(i[0].lv, RULES[k].lv ?? 'bad', c) }
  assert.deepEqual(S('\n\nimport bgl\n').issues[0].at, ['__init__.py 3번째 줄'])
})
test('주석, 설명 글, 버전에 따라 나눈 코드는 문제로 보지 않는다', () => {
  for (const c of ['# import bgl\n', '"""\nimport bgl\n"""\n', 'try:\n    import bgl\nexcept ImportError:\n    bgl = None\n', 'if bpy.app.version < (5, 0, 0):\n    import bgl\nelse:\n    import gpu\n', 'def f():\n    if is_newer_than(5):\n        g()\n    else:\n        x = action.fcurves\n', 'def f():\n    if is_newer_than(4): g()\n    else: bpy.ops.object.delete(override)\n', "e in {'BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'}\n", 'bpy.ops.object.delete()\n', 'with context.temp_override(**override):\n    bpy.ops.object.delete()\n']) assert.deepEqual(ids(c), [], c)
  assert.equal(S('def f():\n    if app.version >= (5, 0, 0):\n        return 1\n    return action.fcurves\n').issues[0].lv, 'wa')
  assert.equal(S('def f():\n    if conversion:\n        return action.fcurves\n').issues[0].lv, 'bad')
  assert.deepEqual(ids('import bgl\n', M + 'blender_version_max = "5.0.0"\n'), [], '지원하지 않는 버전은 묻지 않는다')
})
test('묶음 파일 문제를 찾는다', () => {
  const f = (p: string[]) => scan([{ path: 'blender_manifest.toml', text: M }, ...p.map(path => ({ path }))], 't.zip', 1, 1).issues.map(i => i.r)
  assert.deepEqual(f(['wheels/a-cp311-cp311-win_amd64.whl']), ['binary']); assert.deepEqual(f(['a-cp311-cp311-x.whl', 'a-cp313-cp313-x.whl']), []); assert.deepEqual(f(['a-cp311-abi3-x.whl', 'b-py3-none-any.whl']), [])
  assert.deepEqual(f(['__pycache__/a.pyc', '.DS_Store']), ['junk'])
  assert.deepEqual(scan([{ path: 'a/tool.zip' }], 'x', 1, 1).issues.map(i => i.r), ['nested']); assert.equal(scan([], 'x', 1, 1).kind, 'none')
  assert.deepEqual(ids('import requests\n'), ['network']); assert.deepEqual(ids('from urllib.parse import quote\n'), []); assert.deepEqual(ids('import requests\n', M + '[permissions]\nnetwork = "Get data"\n'), [])
  assert.deepEqual(ids('def register():\n    pass\n'), ['unregister']); assert.deepEqual(ids('register, unregister = bpy.utils.register_classes_factory(c)\n'), []); assert.deepEqual(ids('', M.replace('Do it', 'Do it.')), ['tagline']); assert.deepEqual(ids('', M.replace(/license = \[[\s\S]*\]\n/, '')), ['license'])
})
test('예시 ZIP: 읽고, 저장하고, 출시 보류와 소개 글에 이어진다', () => {
  const b = sampleZip(), s = scan(readZip(b), 'q.zip', b.length, 5)
  assert.deepEqual(s.issues.map(i => [i.r, i.lv]), [['bgl', 'bad'], ['network', 'wa'], ['junk', 'wa']]); assert.deepEqual(s.ops, [{ label: 'Batch Rename', desc: 'Rename all selected objects with a prefix and a number' }, { label: 'Restore Names', desc: 'Bring back the names used before the last rename' }])
  let n = 0; const a0 = { ...newAddon('a', { name: '이름', task: '일', limits: '', version: '1.0.0' }, 1), checks: ['guide' as const] }, a = { ...a0, ...applyScan(a0, s, () => 'f' + ++n) }
  assert.deepEqual([a.name, a.version, a.task, a.checks, a.files[0].license, a.files[0].ok], ['Quick Renamer', '1.2.0', '일', [], 'GPL-3.0-or-later', false]); assert.ok(blockers(a, ['5.3']).some(x => x.tab === 'scan')); assert.ok(draft(a, ['5.3'], 'en').includes('Features\n- Batch Rename: Rename all'))
  const w = { ...empty(), addons: [a] }; assert.deepEqual(clean(JSON.parse(JSON.stringify(w))), w); assert.ok(sameAddon(a, s))
  const skipped = { ...a, scan: { ...s, skip: ['bgl', 'junk'] } }; assert.equal(isBad(skipped.scan).length, 0); assert.ok(!blockers(skipped, ['5.3']).some(x => x.tab === 'scan'))
  const fixed = { ...s, issues: s.issues.filter(i => i.r !== 'bgl') }, again = { ...skipped, ...applyScan(skipped, fixed, () => 'z') }; assert.deepEqual(again.scan!.skip, ['junk']); assert.equal(again.files.length, 1)
})
test('이상한 값과 깨진 파일', () => {
  assert.equal(cleanScan({ kind: 'x' }), undefined); assert.deepEqual(cleanScan({ kind: 'ext', issues: [{ r: '__proto__' }, { r: 'bgl', at: [1, 'a'] }], ops: [{}, null], skip: ['toString'] })!.issues, [{ r: 'bgl', lv: 'bad', at: ['', 'a'], n: 0 }])
  assert.throws(() => readZip(strToU8('zip이 아님'))); const z = readZip(zipSync({ 'a\\b.py': strToU8('x=1'), 'big.bin': new Uint8Array(10) })); assert.deepEqual(z, [{ path: 'a/b.py', text: 'x=1' }, { path: 'big.bin' }])
  const t = Date.now(); S(('"' + 'a'.repeat(50) + '\n').repeat(20000) + 'class A_OT_x(Operator):\n' + '   \n'.repeat(20000)); assert.ok(Date.now() - t < 3000, '느린 정규식이 없어야 한다')
})

test('예시 10개: 저마다 다른 문제를 보여 주고, 두 번 넣어도 늘지 않으며, 지울 때 내 애드온은 남는다', () => {
  const mine = newAddon('mine', { name: '내 애드온', task: '', limits: '', version: '1.0.0' }, 1); let n = 0; const uid = () => 'u' + ++n
  const w = addSamples({ ...empty(), addons: [mine] }, SAMPLES.map(s => s.id), 1000, uid); assert.equal(w.addons.length, 11); assert.equal(addSamples(w, SAMPLES.map(s => s.id), 2000, uid).addons.length, 11)
  assert.deepEqual(w.addons.slice(0, 10).map(a => [a.name, a.scan!.issues.map(i => i.r + (i.lv === 'bad' ? '!' : '')).join(' ')]), [
    ['Quick Renamer', 'bgl! network junk'], ['Render Preset Pack', 'nodetree! eevee!'], ['Turntable Maker', 'fcurves!'], ['Smooth Shade Fixer', 'smooth! oldkind'], ['Asset Shelf Sync', 'binary! network'],
    ['Batch Exporter', 'override! shader!'], ['Node Group Kit', 'tagline! nodeio!'], ['Material Swapper', 'license unregister'], ['Viewport Ruler', ''], ['Palette Keeper', '']])
  for (const a of w.addons.slice(0, 10)) { assert.ok(isSample(a) && a.task && a.scan!.ops.length, a.name); assert.ok(a.scan!.version && a.scan!.min, a.name) }
  assert.deepEqual(w.addons.filter(a => !blockers(a, w.versions).length).map(a => a.name), ['Viewport Ruler', 'Palette Keeper'], '둘은 출시 준비가 끝난 모습'); assert.equal(isSample(mine), false)
  for (const a of w.addons.slice(0, 10)) { assert.ok(a.intro.length >= 20, a.name); const five = a.scan!.issues.some(i => i.lv === 'bad' && !['override', 'shader', 'nodeio', 'smooth', 'tagline'].includes(i.r)); if (five) for (const v of ['5.2 LTS', '5.3']) assert.notEqual(a.tests[v]?.result, 'pass', a.name + ': 고장 날 코드가 있는데 통과로 적으면 안 된다'); for (const f of a.files) if (f.ok) assert.equal(checkFile(f), null, a.name + ' ' + f.name) }
  assert.deepEqual(clean(JSON.parse(JSON.stringify(w))), w)
})
