// 고친 예시 ZIP 만들기: node scripts/guide/sample.mjs <저장 폴더>. '고친 파일 다시 올리기'를 시험할 때 쓴다
import { writeFileSync } from 'node:fs';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { sampleZip } from '../../lib/samples.ts';
const f = unzipSync(sampleZip()), d = 'quick_renamer/', set = (k, v) => { f[d + k] = strToU8(v) }, m = new TextDecoder().decode(f[d + 'blender_manifest.toml']);
set('blender_manifest.toml', m.replace('1.2.0', '1.2.1') + '\n[permissions]\nnetwork = "Check for new name rules"\n'); set('preview.py', 'import bpy\nimport gpu\nimport blf\n'); delete f[d + '__pycache__/ops.cpython-311.pyc'];
export const path = `${process.argv[2] ?? 'guide'}/quick_renamer-1.2.1.zip`; writeFileSync(path, zipSync(f)); console.log(path);
