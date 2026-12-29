// 브라우저에서 ZIP을 읽는다. 코드와 정보 파일만 풀고, 나머지는 이름만 본다. 파일은 기기 밖으로 나가지 않는다.
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import type { Entry } from './scan.ts'
export const MAX_ZIP = 200 * 1024 * 1024
const want = (p: string) => /\.py$|(^|\/)blender_manifest\.toml$|(^|\/)(LICEN[CS]E|COPYING)[^/]*$/i.test(p)
export function readZip(bytes: Uint8Array): Entry[] {
  const all: Entry[] = []; let total = 0
  const got = unzipSync(bytes, { filter: f => {
    if (f.name.endsWith('/')) return false
    if (all.length >= 20000) throw new Error('many')
    all.push({ path: f.name.replace(/\\/g, '/') })
    const ok = want(f.name) && f.originalSize < 3e6 && (total += f.originalSize) < 6e7
    return ok
  } })
  const text = new Map(Object.entries(got).map(([k, v]) => [k.replace(/\\/g, '/'), strFromU8(v)]))
  return all.map(e => (text.has(e.path) ? { ...e, text: text.get(e.path) } : e))
}
export async function readFile(f: File): Promise<Entry[]> {
  if (f.size > MAX_ZIP) throw new Error('big')
  if (/\.py$/i.test(f.name)) return [{ path: f.name, text: await f.text() }]
  return readZip(new Uint8Array(await f.arrayBuffer()))
}
// 애드온이 없는 사람도 눌러 볼 수 있는 예시. 진짜 ZIP을 만들어 같은 검사기로 읽는다.
export const SAMPLE = 'quick_renamer-1.2.0.zip'
export const sampleZip = () => zipSync(Object.fromEntries(Object.entries({
  'quick_renamer/blender_manifest.toml': 'schema_version = "1.0.0"\nid = "quick_renamer_sample"\nversion = "1.2.0"\nname = "Quick Renamer (예시)"\ntagline = "Rename many objects at once with simple rules"\nmaintainer = "Sample Maker"\ntype = "add-on"\nblender_version_min = "4.5.0"\nlicense = [\n  "SPDX:GPL-3.0-or-later",\n]\n',
  'quick_renamer/__init__.py': 'from . import ops, preview\n\ndef register():\n    ops.register()\n\ndef unregister():\n    ops.unregister()\n',
  'quick_renamer/ops.py': 'import bpy\nimport urllib.request\n\nclass OBJECT_OT_quick_rename(bpy.types.Operator):\n    bl_idname = "object.quick_rename"\n    bl_label = "Batch Rename"\n    bl_description = "Rename all selected objects with a prefix and a number"\n\nclass OBJECT_OT_quick_restore(bpy.types.Operator):\n    """Bring back the names used before the last rename"""\n    bl_idname = "object.quick_restore"\n    bl_label = "Restore Names"\n\ndef register():\n    bpy.utils.register_class(OBJECT_OT_quick_rename)\n\ndef unregister():\n    bpy.utils.unregister_class(OBJECT_OT_quick_rename)\n',
  'quick_renamer/preview.py': 'import bpy\nimport bgl\nimport blf\n',
  'quick_renamer/__pycache__/ops.cpython-311.pyc': 'x',
}).map(([k, v]) => [k, strToU8(v)])))
