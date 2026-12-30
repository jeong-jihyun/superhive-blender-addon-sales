'use client'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { blockers, CHECKS, draft, introEn, isLink, supported, testState, type Addon, type FileRow, type Tab } from '@/lib/core'
import { isSample } from '@/lib/samples'
import AutoTest from './AutoTest'
import FileForm from './FileForm'
import Pack from './Pack'
import { Drop, ScanView } from './Scan'
import Shots from './Shots'
import { Bar, Cells, StatusChip, TEST_LABEL } from './Status'
import TestForm from './TestForm'
import { usePatch, useStore } from './store'

const TABS: [Tab, string][] = [['scan', '파일 검사'], ['license', '출처'], ['test', '버전 시험'], ['shots', '그림'], ['page', '소개 글'], ['final', '출시 점검']]
export default function AddonDetail({ a, onEdit, onDelete }: { a: Addon; onEdit: () => void; onDelete: () => void }) {
  const { ws, say } = useStore(), patch = usePatch(), q = useSearchParams().get('tab')
  const tab = TABS.find(t => t[0] === q)?.[0] ?? (a.scan ? 'scan' : 'license')
  const go = (t: Tab) => window.history.replaceState(null, '', `/addons/${a.id}?tab=${t}`)
  const [file, setFile] = useState<FileRow | 'new' | null>(null), [test, setTest] = useState<string | null>(null), [lang, setLang] = useState<'ko' | 'en'>('ko')
  const left = blockers(a, ws.versions), text = draft(a, ws.versions, lang), en = lang === 'en', intro = en ? introEn(a) : a.intro, limits = en ? a.limitsEn ?? '' : a.limits, n = intro.trim().length
  return <>
    <div className="card"><div className="row"><h1 className="el">{a.name}</h1><button className="btn s m" onClick={onEdit}>고치기</button></div><p className="mu">v{a.version} · {a.task || '반복 작업을 아직 적지 않았어요'}</p><Bar a={a} versions={ws.versions} /><span className="row" style={{ justifyContent: 'flex-start', gap: 8 }}><StatusChip a={a} versions={ws.versions} />{isSample(a) && <span className="chip">예시</span>}</span></div>
    <div className="seg" role="tablist" aria-label="애드온 내용">{TABS.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => go(k)}>{t}</button>)}</div>
    {tab === 'scan' && (a.scan ? <ScanView a={a} s={a.scan} /> : <Drop id={a.id} />)}
    {tab === 'license' && <section className="card"><div className="row"><h2>출처와 라이선스</h2><button className="btn m" onClick={() => setFile('new')}>파일 추가</button></div>
      {a.files.length ? <div>{a.files.map(f => <button className="li" key={f.id} onClick={() => setFile(f)}><span className="grow"><b className="el">{f.name}</b><span className="mu el">{f.source || '출처를 아직 몰라요'}{f.license && ` · ${f.license}`}</span></span><span className={`chip ${f.ok ? '' : 'inf'}`}>{f.ok ? '확인' : '미확인'}</span></button>)}</div> : <p className="mu">코드, 아이콘, 예제 파일의 출처를 하나씩 적어 주세요.</p>}
      <p className="note">라이선스가 법에 맞는지 자동으로 판정하지 않아요. Superhive는 Blender 기능을 쓰는 코드에 GPL과 함께 쓸 수 있는 라이선스를 요구해요.</p></section>}
    {tab === 'test' && <AutoTest a={a} onScan={() => go('scan')} />}
    {tab === 'test' && <section className="card"><h2>시험 결과</h2><p className="mu">칸을 누르면 직접 적거나 고칠 수 있어요. 기능이 제대로 되는지는 내 Blender에서 눌러 보고 적어 주세요.</p><Cells a={a} versions={ws.versions} onPick={setTest} />
      {ws.versions.some(v => a.tests[v]) && <div>{ws.versions.filter(v => a.tests[v]).map(v => { const t = a.tests[v]; return <div className="li" key={v}><span className="grow"><b>{v} {TEST_LABEL[testState(a, v)]}</b><span className="mu" style={{ display: 'block' }}>{t.date}, {t.os}{t.memo && `, ${t.memo}`}</span></span>{isLink(t.link) && <a className="btn s m" href={t.link} target="_blank" rel="noopener noreferrer">증거</a>}</div> })}</div>}
      <p className="note">통과한 버전만 소개 글에 들어가요. 지금은 {supported(a, ws.versions).join(', ') || '아직 없어요'}{supported(a, ws.versions).length > 0 && '예요'}.</p></section>}
    {tab === 'shots' && <Shots a={a} />}
    {tab === 'page' && <section className="card"><h2>소개 글 초안</h2>
      <div className="seg" aria-label="초안 언어">{([['ko', '한국어'], ['en', '영어']] as const).map(([k, t]) => <button key={k} aria-pressed={lang === k} onClick={() => setLang(k)}>{t}</button>)}</div>
      {en && <p className="note">Superhive 상품 글은 영어로 올려야 해요. 자동으로 번역하지 않으니 두 칸을 영어로 적어 주세요.</p>}
      <label htmlFor="p-intro">하는 일<textarea id="p-intro" maxLength={500} placeholder={en ? 'Rename many objects at once with simple rules' : '예: 오브젝트 이름을 정한 규칙대로 한꺼번에 바꿔요'} value={intro} onChange={e => { const x = e.target.value; patch(a.id, () => (en ? { introEn: x } : { intro: x })) }} /><span className={n > 0 && n < 20 ? 'err' : 'mu'}>{n}자, 20자에서 500자</span></label>
      <label htmlFor="p-limits">알려진 제한<textarea id="p-limits" maxLength={500} placeholder={en ? 'Does not rename linked files' : '예: 연결된 외부 파일의 이름은 바꾸지 않아요'} value={limits} onChange={e => { const x = e.target.value; patch(a.id, () => (en ? { limitsEn: x } : { limits: x })) }} /></label>
      <pre id="draft">{text}</pre>
      <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(text); say('복사했어요') } catch { say('복사하지 못했어요. 글자를 직접 선택해 주세요') } }}>복사하기</button></section>}
    {tab === 'final' && <section className="card"><h2>출시 점검</h2><div>{CHECKS.map(([k, t]) => <label className="ck" key={k}><input id={`ck-${k}`} type="checkbox" checked={a.checks.includes(k)} onChange={e => { const on = e.target.checked; patch(a.id, x => ({ checks: on ? [...x.checks.filter(c => c !== k), k] : x.checks.filter(c => c !== k) })) }} />{t}</label>)}</div>
      {left.length ? <div className="note wa"><b>아직 출시하면 안 돼요. {left.length}건이 남았어요</b><ul>{left.map((x, i) => <li key={i}>{x.tab === 'final' ? x.text : <button className="lnk" onClick={() => (x.tab === 'info' ? onEdit() : go(x.tab as Tab))}>{x.text}</button>}</li>)}</ul></div>
        : <><p className="note">준비가 끝났어요. 판매 자료를 받아 Superhive에 직접 올려 주세요.</p><button className="btn" onClick={() => go('page')}>소개 글 보기</button></>}</section>}
    {tab === 'final' && <Pack a={a} />}
    <button className="btn s d" onClick={onDelete}>이 애드온 지우기</button>
    {file && <FileForm addon={a} file={file === 'new' ? undefined : file} onClose={() => setFile(null)} />}
    {test && <TestForm addon={a} blender={test} onClose={() => setTest(null)} />}
  </>
}
