// 예시 10개를 폴더에 풀어 시험 스크립트와 함께 놓는다: node scripts/blender/try.mjs <폴더> → bash run.sh <폴더> <zip> 4.5 5.2 5.3
import { mkdirSync, writeFileSync } from 'node:fs'
import { RUN_PY, RUN_SH } from '../../lib/blenderScript.ts'
import { SAMPLES, sampleZip } from '../../lib/samples.ts'
const d = process.argv[2]; mkdirSync(d, { recursive: true })
for (const s of SAMPLES) writeFileSync(`${d}/${s.id}.zip`, sampleZip(s.id))
writeFileSync(`${d}/run.py`, RUN_PY); writeFileSync(`${d}/run.sh`, RUN_SH)
