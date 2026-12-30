// 눌러 볼 수 있는 예시 애드온 10개. 이 앱을 위해 지어낸 것이고 실제로 파는 애드온이 아니다.
// 진짜 ZIP을 만들어 올린 파일과 같은 검사기로 읽는다. 코드를 바꾸면 tests/scan.test.ts의 기대값도 바꾼다.
import { strToU8, zipSync } from 'fflate'
import { applyScan, newAddon, type Addon, type CheckKey, type Workspace } from './core.ts'
import { scan } from './scan.ts'
import { readZip } from './zip.ts'

type Sample = { id: string; name: string; version: string; task: string; see: string; files: Record<string, string> }
type Fill = { intro: string; limits: string; en?: [intro: string, limits: string]; shots?: string[]; src?: string; rows?: [name: string, source: string, license: string, ok: boolean][]; tests?: Record<string, [result: 'pass' | 'fail', os: string, date: string, memo: string]>; checks?: CheckKey[] }
const mf = (id: string, name: string, version: string, tag: string, more = '', license = 'license = [\n  "SPDX:GPL-3.0-or-later",\n]\n') => `schema_version = "1.0.0"\nid = "${id}_sample"\nversion = "${version}"\nname = "${name}"\ntagline = "${tag}"\nmaintainer = "Sample Maker"\ntype = "add-on"\nblender_version_min = "4.5.0"\n${license}${more}`
const op = (cls: string, label: string, desc: string, body = 'return {"FINISHED"}') => `class ${cls}(bpy.types.Operator):\n    bl_idname = "${cls.toLowerCase().replace('_ot_', '.')}"\n    bl_label = "${label}"\n    bl_description = "${desc}"\n\n    def execute(self, context):\n${body.split('\n').map(l => '        ' + l).join('\n')}\n\n`
const reg = (...cls: string[]) => `classes = (${cls.join(', ')},)\n\ndef register():\n    for c in classes:\n        bpy.utils.register_class(c)\n\ndef unregister():\n    for c in reversed(classes):\n        bpy.utils.unregister_class(c)\n`
const FIN = 'return {"FINISHED"}'

export const SAMPLES: Sample[] = [
  { id: 'quick_renamer', name: 'Quick Renamer', version: '1.2.0', task: '오브젝트 이름을 하나씩 바꾸는 일', see: '없어진 모듈과 필요 없는 파일을 찾아요', files: {
    'blender_manifest.toml': mf('quick_renamer', 'Quick Renamer', '1.2.0', 'Rename many objects at once with simple rules'),
    '__init__.py': 'from . import ops, preview\n\ndef register():\n    ops.register()\n\ndef unregister():\n    ops.unregister()\n',
    'ops.py': 'import bpy\nimport urllib.request\n\nclass OBJECT_OT_quick_rename(bpy.types.Operator):\n    bl_idname = "object.quick_rename"\n    bl_label = "Batch Rename"\n    bl_description = "Rename all selected objects with a prefix and a number"\n\nclass OBJECT_OT_quick_restore(bpy.types.Operator):\n    """Bring back the names used before the last rename"""\n    bl_idname = "object.quick_restore"\n    bl_label = "Restore Names"\n\ndef register():\n    bpy.utils.register_class(OBJECT_OT_quick_rename)\n\ndef unregister():\n    bpy.utils.unregister_class(OBJECT_OT_quick_rename)\n',
    'preview.py': 'import bpy\nimport bgl\nimport blf\n', '__pycache__/ops.cpython-311.pyc': 'x' } },
  { id: 'render_preset_pack', name: 'Render Preset Pack', version: '2.0.1', task: '렌더 설정을 장면마다 다시 맞추는 일', see: 'Blender 5.0에서 바뀐 렌더 이름을 찾아요', files: {
    'blender_manifest.toml': mf('render_preset_pack', 'Render Preset Pack', '2.0.1', 'Switch between saved render settings'),
    '__init__.py': 'import bpy\n\n' + op('RENDER_OT_preset_apply', 'Apply Preset', 'Apply a saved render preset to this scene', `context.scene.render.engine = "BLENDER_EEVEE_NEXT"\n${FIN}`) + op('RENDER_OT_preset_glow', 'Add Glow', 'Add a glow node to the compositor', `context.scene.use_nodes = True\ntree = context.scene.node_tree\ntree.nodes.new("CompositorNodeGlare")\n${FIN}`) + reg('RENDER_OT_preset_apply', 'RENDER_OT_preset_glow') } },
  { id: 'turntable_maker', name: 'Turntable Maker', version: '1.0.3', task: '제품이 한 바퀴 도는 영상을 매번 만드는 일', see: '없어진 애니메이션 방식을 찾아요', files: {
    'blender_manifest.toml': mf('turntable_maker', 'Turntable Maker', '1.0.3', 'Make a looping turntable in one click'),
    '__init__.py': 'import bpy\nfrom math import tau\n\n' + op('OBJECT_OT_turntable', 'Create Turntable', 'Spin the selected object once and loop it', `obj = context.object\nobj.keyframe_insert("rotation_euler", index=2, frame=1)\nobj.rotation_euler[2] += tau\nobj.keyframe_insert("rotation_euler", index=2, frame=121)\nfor curve in obj.animation_data.action.fcurves:\n    for key in curve.keyframe_points:\n        key.interpolation = "LINEAR"\n${FIN}`) + reg('OBJECT_OT_turntable') } },
  { id: 'smooth_shade_fixer', name: 'Smooth Shade Fixer', version: '0.9.0', task: '가져온 모델의 각진 면을 하나씩 고치는 일', see: '예전 방식 애드온과 없어진 기능을 찾아요', files: {
    'LICENSE': 'MIT License\n\nPermission is hereby granted, free of charge, to any person\n',
    '__init__.py': 'bl_info = {\n    "name": "Smooth Shade Fixer",\n    "author": "Sample Maker",\n    "version": (0, 9, 0),\n    "blender": (3, 6, 0),\n    "description": "Clean up shading on imported meshes",\n    "category": "Mesh",\n}\nimport bpy\n\n' + op('MESH_OT_fix_shading', 'Fix Shading', 'Smooth the mesh but keep sharp corners', `mesh = context.object.data\nmesh.use_auto_smooth = True\nmesh.auto_smooth_angle = 0.52\n${FIN}`) + reg('MESH_OT_fix_shading') } },
  { id: 'asset_shelf_sync', name: 'Asset Shelf Sync', version: '1.4.2', task: '여러 컴퓨터의 소재 폴더를 손으로 맞추는 일', see: '예전 Python용 모듈과 인터넷 사용을 찾아요', files: {
    'blender_manifest.toml': mf('asset_shelf_sync', 'Asset Shelf Sync', '1.4.2', 'Keep asset folders the same on every computer', 'wheels = [\n  "./wheels/fasthash-2.1.0-cp311-cp311-win_amd64.whl",\n]\n'),
    'wheels/fasthash-2.1.0-cp311-cp311-win_amd64.whl': 'x',
    '__init__.py': 'import bpy\nimport requests\n\n' + op('ASSET_OT_shelf_pull', 'Get New Assets', 'Download assets added on other computers') + op('ASSET_OT_shelf_push', 'Send My Assets', 'Upload assets added on this computer') + reg('ASSET_OT_shelf_pull', 'ASSET_OT_shelf_push') } },
  { id: 'batch_exporter', name: 'Batch Exporter', version: '3.1.0', task: '모델을 하나씩 골라 내보내는 일', see: '없어진 명령 실행 방식과 셰이더 이름을 찾아요', files: {
    'blender_manifest.toml': mf('batch_exporter', 'Batch Exporter', '3.1.0', 'Export every collection to its own file'),
    '__init__.py': 'import bpy\nfrom . import draw\n\n' + op('EXPORT_OT_collections', 'Export Collections', 'Save each collection as a separate file', `override = context.copy()\nfor col in bpy.data.collections:\n    override["selected_objects"] = list(col.objects)\n    bpy.ops.export_scene.gltf(override, filepath=col.name)\n${FIN}`) + reg('EXPORT_OT_collections'),
    'draw.py': 'import gpu\n\ndef outline():\n    return gpu.shader.from_builtin("3D_UNIFORM_COLOR")\n' } },
  { id: 'node_group_kit', name: 'Node Group Kit', version: '1.1.0', task: '자주 쓰는 노드 묶음을 새로 만드는 일', see: '노드 방식 변경과 소개 글 규칙을 확인해요', files: {
    'blender_manifest.toml': mf('node_group_kit', 'Node Group Kit', '1.1.0', 'Ready-made node groups for everyday materials.'),
    '__init__.py': 'import bpy\n\n' + op('NODE_OT_kit_add', 'Add Node Group', 'Add a ready-made group to this material', `node_group = bpy.data.node_groups.new("Edge Wear", "ShaderNodeTree")\nnode_group.inputs.new("NodeSocketFloat", "Amount")\nnode_group.outputs.new("NodeSocketColor", "Color")\n${FIN}`) + reg('NODE_OT_kit_add') } },
  { id: 'material_swapper', name: 'Material Swapper', version: '0.5.0', task: '같은 재질을 여러 물체에서 바꾸는 일', see: '빠진 라이선스와 끄기 코드를 알려 줘요', files: {
    'blender_manifest.toml': mf('material_swapper', 'Material Swapper', '0.5.0', 'Replace one material with another everywhere', '', ''),
    '__init__.py': 'import bpy\n\n' + op('MATERIAL_OT_swap', 'Swap Material', 'Replace a material on every object in the file', `for obj in bpy.data.objects:\n    for slot in obj.material_slots:\n        if slot.material == context.scene.swap_from:\n            slot.material = context.scene.swap_to\n${FIN}`) + 'def register():\n    bpy.utils.register_class(MATERIAL_OT_swap)\n' } },
  { id: 'viewport_ruler', name: 'Viewport Ruler', version: '2.3.0', task: '모델 크기를 자로 재어 옮겨 적는 일', see: '검사는 통과했지만 5.3 시험에서 실패했어요', files: {
    'blender_manifest.toml': mf('viewport_ruler', 'Viewport Ruler', '2.3.0', 'Show real sizes next to your model'),
    '__init__.py': 'import bpy\n\nif bpy.app.version < (5, 0, 0):\n    import bgl\nelse:\n    import gpu\n\n' + op('VIEW3D_OT_ruler_toggle', 'Show Ruler', 'Show or hide sizes in the viewport') + op('VIEW3D_OT_ruler_copy', 'Copy Size', 'Copy the size of the selected object as text') + reg('VIEW3D_OT_ruler_toggle', 'VIEW3D_OT_ruler_copy') } },
  { id: 'palette_keeper', name: 'Palette Keeper', version: '1.0.0', task: '작업마다 색 번호를 다시 찾는 일', see: '출시 준비가 모두 끝났어요', files: {
    'blender_manifest.toml': mf('palette_keeper', 'Palette Keeper', '1.0.0', 'Save color palettes and reuse them in any file'),
    '__init__.py': 'import bpy\n\n' + op('PALETTE_OT_save', 'Save Palette', 'Save the colors used in this file') + op('PALETTE_OT_load', 'Load Palette', 'Bring a saved palette into this file') + op('PALETTE_OT_share', 'Copy Palette', 'Copy all color codes as text') + reg('PALETTE_OT_save', 'PALETTE_OT_load', 'PALETTE_OT_share') } },
]
export const sampleZip = (id = 'quick_renamer') => zipSync(Object.fromEntries(Object.entries(SAMPLES.find(s => s.id === id)!.files).map(([k, v]) => [`${id}/${k}`, strToU8(v)])))

// 실제로 등록하고 관리하던 기록처럼 채운다. 시험 결과는 검사에서 찾은 문제와 맞아야 한다.
const W = 'Windows 11', M = 'macOS 26', OWN = '직접 만든 코드', ALL: CheckKey[] = ['guide', 'log', 'pkg', 'mark']
const FILL: Record<string, Fill> = {
  quick_renamer: { en: ['Rename selected objects with a prefix and a number, then restore the old names in one click.', 'Does not rename linked files.'], shots: ['Before and after', 'Batch Rename panel', 'Restore Names'], intro: '선택한 오브젝트의 이름을 앞글자와 번호 규칙으로 한꺼번에 바꾸고, 바꾸기 전 이름으로 되돌려요.', limits: '연결된 외부 파일의 이름은 바꾸지 않아요', src: OWN, rows: [['도구 아이콘 6개', '직접 그림', 'CC0', true]], tests: { '4.5 LTS': ['pass', W, '2026-12-08', '오브젝트 300개로 확인'], '5.2 LTS': ['fail', W, '2026-12-09', '켤 때 bgl 모듈 오류가 나요'], '5.3': ['fail', W, '2026-12-09', '5.2와 같은 오류예요'] }, checks: ['guide', 'log'] },
  render_preset_pack: { en: ['Save the render settings you use most and apply them to any scene in one click.', 'Works with Cycles and EEVEE only.'], shots: ['Preset list', 'Preview and final'], intro: '자주 쓰는 렌더 설정을 저장해 두고 장면마다 한 번에 불러와요. 미리 보기와 최종 렌더를 따로 둘 수 있어요.', limits: 'Cycles와 EEVEE만 지원해요', src: OWN, rows: [['예제 장면 3개', '직접 만든 파일', 'CC0', true]], tests: { '4.5 LTS': ['pass', W, '2026-12-11', '프리셋 8개 적용 확인'], '5.2 LTS': ['fail', W, '2026-12-12', '프리셋을 적용하면 엔진 이름 오류가 나요'] }, checks: ['guide', 'pkg'] },
  turntable_maker: { en: ['Create a looping turntable for the selected model. Choose the length and direction.', 'Spins one object at a time.'], shots: ['One full turn'], intro: '선택한 모델이 한 바퀴 도는 반복 영상을 만들어요. 길이와 도는 방향을 고를 수 있어요.', limits: '한 번에 오브젝트 하나만 돌릴 수 있어요', src: OWN, tests: { '4.5 LTS': ['pass', M, '2026-12-05', '120프레임 반복 확인'], '5.2 LTS': ['fail', M, '2026-12-06', '키를 고르게 펴는 단계에서 멈춰요'] }, checks: ['guide'] },
  smooth_shade_fixer: { intro: '가져온 모델에서 각져 보이는 면은 부드럽게 하고 모서리는 날카롭게 남겨요.', limits: '', src: '2025년에 만든 이전 버전을 고쳐 쓰는 중', tests: { '4.5 LTS': ['fail', W, '2026-11-28', 'use_auto_smooth가 없다는 오류가 나요'] } },
  asset_shelf_sync: { en: ['Compare asset folders on several computers and copy only the new files.', 'Skips files larger than 2 GB.'], shots: ['Folder compare', 'Copy progress'], intro: '여러 컴퓨터의 소재 폴더를 비교해 새로 생긴 파일만 주고받아요.', limits: '2GB보다 큰 파일은 건너뛰어요', src: OWN, rows: [['fasthash 모듈', '사용 조건을 확인하는 중', '', false]], tests: { '4.5 LTS': ['pass', W, '2026-12-15', '파일 500개로 확인'] }, checks: ['pkg'] },
  batch_exporter: { en: ['Export every collection to its own glTF file, named after the collection.', 'Exports glTF only.'], shots: [], intro: '컬렉션마다 파일을 하나씩 만들어 glTF로 내보내요. 파일 이름은 컬렉션 이름을 따라가요.', limits: 'glTF 형식만 내보낼 수 있어요', src: OWN, checks: ['log'] },
  node_group_kit: { intro: '모서리 닳음, 먼지, 물기처럼 자주 쓰는 재질 효과를 노드 묶음으로 바로 넣어요.', limits: '', src: OWN, rows: [['노드 묶음 24개', '직접 만든 파일', 'GPL-3.0-or-later', true], ['바탕 무늬 6장', '받은 곳을 찾는 중', '', false]] },
  material_swapper: { en: ['Find every object that uses a material and replace it with another one.', 'Does not change materials linked from other files.'], shots: ['Pick two materials', 'All objects updated'], intro: '파일 안에서 같은 재질을 쓰는 모든 물체를 찾아 다른 재질로 한 번에 바꿔요.', limits: '다른 파일에서 연결한 재질은 바꾸지 않아요', tests: { '5.2 LTS': ['pass', M, '2026-12-18', '물체 1,200개로 확인'], '5.3': ['pass', M, '2026-12-18', ''] } },
  viewport_ruler: { en: ['See the width, depth and height of your model in the viewport and copy them as text.', 'Rotated objects are measured by their outer box.'], shots: ['Sizes next to the model', 'Copy as text', 'Metric and imperial', 'Works in any view', 'Small and large scenes'], intro: '선택한 모델의 가로, 세로, 높이를 화면에 바로 보여 주고 글자로 복사해요.', limits: '기울어진 물체는 바깥 상자 크기로 재요', src: OWN, rows: [['눈금 글꼴', 'Noto Sans (Google Fonts)', 'OFL-1.1', true]], tests: { '4.5 LTS': ['pass', W, '2026-12-20', ''], '5.2 LTS': ['pass', W, '2026-12-20', '4K 화면에서도 확인'], '5.3': ['fail', W, '2026-12-21', '눈금 글자가 겹쳐 보여요'] }, checks: ALL },
  palette_keeper: { en: ['Save the colors from your work as a palette and load it in any other file.', 'Each palette holds up to 64 colors.'], shots: ['Saved palettes', 'Load in any file', 'Copy color codes', '12 starter palettes', 'Light and dark scenes'], intro: '작업에 쓴 색을 묶음으로 저장하고 다른 파일에서 그대로 불러와요. 색 번호를 글자로 복사할 수 있어요.', limits: '한 묶음에 색을 64개까지 담을 수 있어요', src: OWN, rows: [['기본 색 묶음 12개', '직접 고른 색', 'CC0', true]], tests: { '4.5 LTS': ['pass', W, '2026-12-22', ''], '5.2 LTS': ['pass', W, '2026-12-22', ''], '5.3': ['pass', M, '2026-12-23', '색 묶음 12개를 모두 불러와 확인'] }, checks: ALL },
}

/** 예시로 넣은 애드온인지. 이름을 고쳐도 알아보게 파일에서 읽은 만든 사람을 본다. */
export const isSample = (a: Addon) => a.scan?.maker === 'Sample Maker'
export const sampleOf = (w: Workspace, id: string) => { const n = SAMPLES.find(s => s.id === id)?.name; return w.addons.find(a => isSample(a) && (a.scan!.key === `${id}_sample` || a.scan!.name === n)) }

function make(s: Sample, at: number, uid: () => string): Addon {
  const b = sampleZip(s.id), f = FILL[s.id], a0 = newAddon(uid(), { name: s.name, task: s.task, limits: f.limits, version: '0.1.0' }, at)
  const a: Addon = { ...a0, intro: f.intro, ...applyScan({ ...a0, intro: f.intro }, scan(readZip(b), `${s.id}-${s.version}.zip`, b.length, at), uid) }
  const files = [...a.files.map(x => ({ ...x, source: f.src ?? '', ok: !!f.src && !!x.license })), ...(f.rows ?? []).map(([name, source, license, ok]) => ({ id: uid(), name, source, license, ok }))]
  const shots = (f.shots ?? []).map(() => ({ id: uid(), cap: '', fit: 'cover' as const, w: 1920 }))
  return { ...a, ...(f.en && { introEn: f.en[0], limitsEn: f.en[1] }), ...(shots.length && { shots }), files, checks: f.checks ?? [], tests: Object.fromEntries(Object.entries(f.tests ?? {}).map(([v, [result, os, date, memo]]) => [v, { result, os, date, memo, link: '', version: a.version }])) }
}
/** 예시 그림의 제목들. 그림은 lib/sampleArt.ts가 그린다. */
export const shotTitles = (a: Addon) => FILL[SAMPLES.find(s => a.scan?.key === `${s.id}_sample` || a.scan?.name === s.name)?.id ?? '']?.shots ?? []
/** 아직 없는 예시만 목록 위에 순서대로 넣는다. */
export const addSamples = (w: Workspace, ids: string[], at: number, uid: () => string): Workspace => ({ ...w, addons: [...SAMPLES.filter(s => ids.includes(s.id) && !sampleOf(w, s.id)).map((s, i) => make(s, at - i, uid)), ...w.addons] })
