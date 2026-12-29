'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { applyScan, newAddon, sameAddon, type Addon } from '@/lib/core'
import { isBad, RULES, scan, type Entry, type Scan } from '@/lib/scan'
import { usePatch, useStore } from './store'

const KIND = { ext: '확장(extension)', old: '예전 방식(bl_info)', none: '알 수 없음' }
/** 애드온 파일 올리기. id가 있으면 그 애드온을 새 파일로 바꾸고, 없으면 같은 애드온을 찾거나 새로 만든다. */
export function Drop({ id, sample }: { id?: string; sample?: boolean }) {
  const { ws, edit, say } = useStore(), patch = usePatch(), router = useRouter()
  const [over, setOver] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const save = (all: Entry[], name: string, size: number) => {
    const s = scan(all, name, size, Date.now()), uid = () => crypto.randomUUID()
    if (s.kind === 'none') return setErr(s.issues.some(i => i.r === 'nested') ? `${RULES.nested.t}. ${RULES.nested.why}` : 'Blender 애드온을 찾지 못했어요. blender_manifest.toml이나 bl_info가 있는 ZIP을 올려 주세요')
    const old = ws.addons.find(a => (id ? a.id === id : sameAddon(a, s)))
    if (id && old?.scan?.key && s.key && old.scan.key !== s.key) return setErr(`다른 애드온(${s.name}) 파일이에요. 애드온 목록에서 올려 주세요`)
    if (old) { patch(old.id, a => applyScan(a, s, uid)); say('새 파일로 다시 검사했어요') }
    else {
      const t = Date.now(), a = newAddon(uid(), { name: name.replace(/\.(zip|py)$/i, '').slice(0, 60), task: '', limits: '', version: '0.1.0' }, t)
      edit(w => ({ ...w, addons: [{ ...a, ...applyScan(a, s, uid) }, ...w.addons] })); say('애드온을 등록하고 검사했어요')
      return router.push(`/addons/${a.id}?tab=scan`)
    }
    if (!id) router.push(`/addons/${old.id}?tab=scan`)
  }
  const take = async (f?: File | null) => {
    if (!f) return
    setErr(''); setBusy(true)
    try {
      const z = await import('@/lib/zip')
      if (!/\.(zip|py)$/i.test(f.name)) setErr('애드온 ZIP이나 .py 파일을 골라 주세요')
      else save(await z.readFile(f), f.name, f.size)
    } catch (e) { setErr(e instanceof Error && e.message === 'big' ? '200MB보다 작은 파일을 올려 주세요' : '파일을 읽지 못했어요. 암호가 없는 ZIP인지 확인해 주세요') }
    setBusy(false)
  }
  const demo = async () => { setErr(''); const z = await import('@/lib/zip'), b = z.sampleZip(); save(z.readZip(b), z.SAMPLE, b.length) }
  return <>
    <label className={`drop ${over ? 'on' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]) }}>
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V5M7 10l5-5 5 5M4 16v4h16v-4" /></svg>
      <b>{busy ? '검사하고 있어요' : id ? '고친 ZIP 다시 올리기' : '애드온 ZIP 올리기'}</b><span className="mu">파일은 이 기기 안에서만 읽어요</span>
      <input type="file" accept=".zip,.py,application/zip,application/x-zip-compressed,text/x-python" disabled={busy} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void take(f) }} />
    </label>
    {err && <p className="note bad" role="alert">{err}</p>}
    {sample && <button className="btn s" onClick={() => void demo()}>예시 애드온으로 해 보기</button>}
  </>
}

export function ScanView({ a, s }: { a: Addon; s: Scan }) {
  const patch = usePatch(), bad = isBad(s).length, left = s.issues.filter(i => !s.skip.includes(i.r)).length
  const rows: [string, string][] = [['버전', s.version], ['종류', KIND[s.kind]], ['지원 버전', s.min ? `Blender ${s.min} 이상${s.max ? `, ${s.max} 미만` : ''}` : ''], ['라이선스', s.license], ['만든 사람', s.maker], ['짧은 소개', s.tag], ['파일', `${s.file}, ${s.count}개, ${s.size < 1e6 ? `${Math.max(1, Math.round(s.size / 1e3))}KB` : `${(s.size / 1e6).toFixed(1)}MB`}`]]
  const toggle = (r: string) => patch(a.id, x => (x.scan ? { scan: { ...x.scan, skip: x.scan.skip.includes(r) ? x.scan.skip.filter(k => k !== r) : [...x.scan.skip, r] } } : {}))
  return <>
    <section className="card"><div className="row"><h2>고치거나 확인할 곳</h2><span className={`chip ${bad ? 'bad' : left ? 'wa' : 'ok'}`}>{bad ? `고칠 것 ${bad}개` : left ? `확인할 것 ${left}개` : '모두 확인'}</span></div>
      {s.issues.length ? <div>{s.issues.map(i => { const r = RULES[i.r], off = s.skip.includes(i.r); return <div className={`iss ${off ? 'off' : ''}`} key={i.r}><span className={`chip ${off ? '' : i.lv}`}>{off ? '괜찮다고 표시함' : i.lv === 'bad' ? '고쳐야 해요' : '확인하세요'}</span><b>{r.t}</b>
        {!off && <><span>{r.since && `Blender ${r.since}부터 바뀌었어요. `}{r.why}{i.lv === 'wa' && r.re && r.lv !== 'wa' && ' 버전에 따라 나눠 쓰는 코드라면 괜찮아요.'}</span>{i.at.map((x, k) => <code key={k}>{x}</code>)}{i.n > i.at.length && i.at.length > 0 && <span className="mu">이 밖에 {i.n - i.at.length}곳이 더 있어요</span>}</>}
        <button className="lnk" style={{ minHeight: 44, justifySelf: 'start' }} aria-label={`${r.t}: ${off ? '다시 보기' : '확인했고 괜찮아요'}`} onClick={() => toggle(i.r)}>{off ? '다시 보기' : '확인했고 괜찮아요'}</button></div> })}</div> : <p>알려진 문제를 찾지 못했어요.</p>}
      <p className="note">Blender에서 없어진 기능과 묶음 파일의 흔한 실수를 찾아요. 문제가 없다고 나와도 Blender에서 직접 시험해 주세요.</p></section>
    <section className="card"><h2>자동으로 찾은 정보</h2><dl className="kv">{rows.map(([k, v]) => <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v || '찾지 못했어요'}</dd></div>)}</dl></section>
    <section className="card"><h2>코드에서 찾은 기능 {s.ops.length}개{s.ops.length === 40 && ' 이상'}</h2>{s.ops.length ? <div>{s.ops.slice(0, 8).map(o => <div className="iss" key={o.label}><b>{o.label}</b>{o.desc && <span className="mu">{o.desc}</span>}</div>)}</div> : <p className="mu">버튼으로 실행하는 기능(Operator)을 찾지 못했어요.</p>}{s.ops.length > 8 && <details><summary className="lnk" style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>나머지 {s.ops.length - 8}개 보기</summary>{s.ops.slice(8).map(o => <div className="iss" key={o.label}><b>{o.label}</b>{o.desc && <span className="mu">{o.desc}</span>}</div>)}</details>}{s.ops.length > 0 && <p className="mu">소개 글 초안에 자동으로 들어가요.</p>}</section>
    <Drop id={a.id} />
  </>
}
