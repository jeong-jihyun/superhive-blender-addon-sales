// 서버 전용. 시험마다 새 격리 환경(Vercel Sandbox)을 켜고, 인터넷을 막은 채 애드온을 돌린 뒤 버린다.
import { Sandbox } from '@vercel/sandbox'
import { BLENDERS, outcomes, type Outcome } from './blender.ts'
import { RUN_PY, RUN_SH, SETUP_SH } from './blenderScript.ts'
import { getSetting, setSetting, type Query } from './store.ts'

const KEY = `blender:${Object.values(BLENDERS).join()}`
/** Blender 세 버전을 설치한 환경을 한 번 만들어 두고 계속 쓴다. */
async function prepare(q: Query): Promise<string> {
  const box = await Sandbox.create({ persistent: false, timeout: 280_000, resources: { vcpus: 2 } })
  try {
    const c = await box.runCommand({ cmd: 'bash', args: ['-c', SETUP_SH, 'setup', ...Object.values(BLENDERS)], sudo: true, timeoutMs: 200_000 })
    if (c.exitCode !== 0) throw new Error(`setup ${c.exitCode}: ${(await c.stderr()).slice(-500)}`)
    const { snapshotId } = await box.snapshot({ expiration: 0 })
    await setSetting(q, KEY, snapshotId)
    return snapshotId
  } catch (e) { await box.stop().catch(() => undefined); throw e }
}
const boot = (snapshotId: string) => Sandbox.create({ source: { type: 'snapshot', snapshotId }, persistent: false, networkPolicy: 'deny-all', timeout: 200_000, resources: { vcpus: 2 } })

export async function runBlender(q: Query, file: Uint8Array, name: string, versions: string[], onSetup: () => Promise<unknown>): Promise<Outcome[]> {
  const id = await getSetting(q, KEY)
  let box = id ? await boot(id).catch(e => { console.error('blender boot', e); if ((e as { response?: { status?: number } }).response?.status === 402) throw e; return null }) : null
  if (!box) { await onSetup(); box = await boot(await prepare(q)) }
  try {
    const dir = '/tmp/run'
    await box.runCommand('mkdir', ['-p', dir])
    await box.writeFiles([{ path: `${dir}/run.py`, content: RUN_PY }, { path: `${dir}/run.sh`, content: RUN_SH }, { path: `${dir}/${name}`, content: file }])
    const c = await box.runCommand({ cmd: 'bash', args: [`${dir}/run.sh`, dir, name, ...versions], timeoutMs: 190_000 })
    const list = outcomes(await c.stdout())
    if (!list.length) throw new Error(`no result: ${(await c.stderr()).slice(-500)}`)
    return list
  } finally { await box.stop().catch(() => undefined) }
}
