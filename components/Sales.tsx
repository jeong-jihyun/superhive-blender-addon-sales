'use client'
import { useMemo, useRef, useState } from 'react'
import { merge } from '@/lib/core'
import { FIELDS, guess, MAX_SALES, parseCsv, read, total, usd, type Mapping, type Sum } from '@/lib/sales'
import Dialog from './Dialog'
import { useStore } from './store'

// 예시 수입은 Superhive 무료 요금제 공식으로 계산한 값 ($20 → $12.89, $12 → $7.60)
const SAMPLE = 'Date,Product,Customer,Amount,Your Earnings,Status\n2026-12-02,모델 이름 정리,A,20,12.89,Paid\n2026-12-05,모델 이름 정리,B,20,12.89,Paid\n2026-12-09,렌더 설정 묶음,C,12,7.60,Paid\n2026-12-11,모델 이름 정리,D,20,12.89,Refunded\n2026-12-15,모델 이름 정리,E,20,12.89,Unpaid'
type Open = { name: string; header: string[]; rows: string[][]; map: Mapping; sample: boolean }

function Totals({ s }: { s: Sum }) {
  return <><div className="sum"><div><span className="mu">판매</span><b>{s.n}건</b></div><div><span className="mu">판매 금액</span><b>{usd(s.a)}</b></div><div><span className="mu">내 수입</span><b>{usd(s.e)}</b></div></div>
    <table><thead><tr><th>애드온</th><th className="n">판매</th><th className="n">금액</th><th className="n">수입</th></tr></thead><tbody>{s.products.map(p => <tr key={p.p}><td>{p.p}</td><td className="n">{p.n}</td><td className="n">{usd(p.a)}</td><td className="n">{usd(p.e)}</td></tr>)}</tbody></table>
    <p className="mu">판매 금액과 수입의 차이는 {usd(s.a - s.e)}예요. 수수료 같은 금액이 빠진 값이고, 파일에 적힌 숫자 그대로 계산했어요.</p></>
}
export default function Sales() {
  const { ws, edit, say } = useStore(), [f, setF] = useState<Open | null>(null), [err, setErr] = useState(''), [month, setMonth] = useState(''), [ask, setAsk] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const months = [...new Set(ws.sales.map(x => x.d.slice(0, 7)).filter(Boolean))], shown = month && months.includes(month) ? ws.sales.filter(x => x.d.startsWith(month)) : ws.sales
  const r = useMemo(() => (f && f.map.product >= 0 && f.map.amount >= 0 && f.map.earn >= 0 ? read(f.rows, f.map, 1) : null), [f])
  const open = (name: string, text: string, sample = false) => {
    const [header, ...rows] = parseCsv(text)
    if (!header || header.length < 2 || !rows.length) return setErr('CSV 파일을 읽지 못했어요. Superhive의 Exports에서 받은 파일인지 확인해 주세요')
    setErr(''); setF({ name, header, rows, map: guess(header), sample })
  }
  const pick = async (file?: File) => {
    if (input.current) input.current.value = ''
    if (!file) return
    if (!/\.(csv|txt)$/i.test(file.name)) return setErr('CSV 파일을 올려 주세요')
    if (file.size > 5_000_000) return setErr('파일이 너무 커요. 기간을 나눠 받아 주세요')
    open(file.name, await file.text())
  }
  const save = () => {
    if (!f || !r) return
    const at = Math.max(Date.now(), ws.salesClearedAt + 1), have = new Map(ws.sales.map(x => [x.k, x]))
    // 한 번 환불된 판매는 예전 파일을 다시 넣어도 환불로 남긴다
    const rows = r.sales.map(x => ({ ...x, r: x.r || !!have.get(x.k)?.r, t: at }))
    const fresh = r.sales.filter(x => !have.has(x.k)).length, changed = rows.filter(x => { const o = have.get(x.k); return o && (o.r !== x.r || o.e !== x.e) }).length
    if (ws.sales.length + fresh > MAX_SALES) return setErr(`판매 기록은 ${MAX_SALES.toLocaleString()}건까지 저장할 수 있어요`)
    edit(w => merge(w, { ...w, sales: rows, imports: [{ at, name: f.name.slice(0, 120), n: r.sales.length }] }))
    setF(null); setMonth(''); say(`새 판매 ${fresh}건${changed ? `, 바뀐 ${changed}건` : ''}을 저장했어요`)
  }
  const file = <input ref={input} id="csv" type="file" accept=".csv,text/csv" onChange={e => void pick(e.target.files?.[0])} />
  if (f) return <div className="stack"><h1>파일 확인</h1><div className="two">
    <section className="card"><div><h2>열 맞추기</h2><p className="mu el">{f.name}</p></div><p className="mu">어느 열이 무엇인지 확인해 주세요. *는 꼭 필요해요.</p>
      {FIELDS.map(([k, n, need]) => <label className="map" key={k} htmlFor={`m-${k}`}><span>{n}{need && ' *'}</span><select id={`m-${k}`} value={f.map[k]} onChange={e => setF({ ...f, map: { ...f.map, [k]: Number(e.target.value) } })}><option value={-1}>없음</option>{f.header.map((h, i) => <option key={i} value={i}>{h || `${i + 1}번째 열`}</option>)}</select></label>)}
      <p className="note">구매자 이름은 같은 줄을 찾는 데만 쓰고 저장하지 않아요.</p></section>
    <section className="card"><h2>미리 보기</h2>
      {!r ? <p className="note bad">상품, 판매 금액, 내 수입 열을 골라 주세요.</p> : <><Totals s={total(r.sales)} />
        {r.foreign && <p className="note bad">달러가 아닌 금액이 있어요. 달러로 적힌 파일만 넣을 수 있어요.</p>}
        {r.bad > 0 && <p className="note bad">금액이나 상품을 읽지 못한 {r.bad}줄은 빠졌어요.</p>}
        {r.dup > 0 && <p className="note wa">주문 번호가 겹치는 {r.dup}줄을 뺐어요.</p>}
        {r.same > 0 && <p className="note wa">내용이 똑같은 줄이 {r.same}개 있어요. 서로 다른 판매일 수 있어 그대로 셌어요.</p>}
        {total(r.sales).refunds > 0 && <p className="note wa">환불 {total(r.sales).refunds}건을 합계에서 뺐어요.</p>}
        {r.undated > 0 && <p className="note wa">날짜를 읽지 못한 {r.undated}줄은 전체 기간에만 들어가요.</p>}</>}
      {err && <p className="note bad" role="alert">{err}</p>}
      {f.sample ? <p className="note">예시라서 저장되지 않아요.</p> : <button className="btn" disabled={!r || r.foreign || !r.sales.length} onClick={save}>저장</button>}
      <button className="btn s" onClick={() => { setF(null); setErr('') }}>{f.sample ? '예시 닫기' : '취소'}</button></section></div></div>
  return <div className="stack"><h1>판매</h1>
    {!ws.sales.length ? <section className="card"><h2>아직 판매 내역이 없어요</h2><p className="mu">Superhive 판매자 화면의 Exports에서 CSV 파일을 받아 넣으면 애드온별로 정리해요.</p><label htmlFor="csv">CSV 파일{file}</label>{err && <p className="note bad" role="alert">{err}</p>}<button className="btn s" onClick={() => open('예시 파일', SAMPLE, true)}>예시로 보기</button></section>
      : <div className="two"><section className="card"><label htmlFor="month">기간<select id="month" value={months.includes(month) ? month : ''} onChange={e => setMonth(e.target.value)}><option value="">전체</option>{months.map(m => <option key={m} value={m}>{m.slice(0, 4)}년 {Number(m.slice(5))}월</option>)}</select></label><Totals s={total(shown)} />{total(shown).refunds > 0 && <p className="note wa">환불 {total(shown).refunds}건을 합계에서 뺐어요.</p>}</section>
        <section className="card"><h2>파일 더 넣기</h2><p className="mu">기간이 겹치는 파일을 넣어도 같은 판매는 한 번만 세요.</p><label htmlFor="csv">CSV 파일{file}</label>{err && <p className="note bad" role="alert">{err}</p>}
          <div>{ws.imports.slice(0, 5).map(x => <div className="li" key={x.at}><span className="grow"><b className="el">{x.name}</b><span className="mu">{new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short' }).format(x.at)}에 넣음, {x.n}줄</span></span></div>)}</div><button className="btn s d" onClick={() => setAsk(true)}>판매 기록 모두 지우기</button></section></div>}
    {ask && <Dialog label="판매 기록 지우기" onClose={() => setAsk(false)}><div><h2>판매 기록을 지울까요?</h2><p>판매 {ws.sales.length}건이 지워져요. 애드온 기록은 남아요.</p><div className="row"><button className="btn s" onClick={() => setAsk(false)}>취소</button><button className="btn" onClick={() => { edit(w => merge(w, { ...w, sales: [], imports: [], salesClearedAt: Math.max(Date.now(), ...w.sales.map(x => x.t)) })); setAsk(false); say('판매 기록을 지웠어요') }}>지우기</button></div></div></Dialog>}
  </div>
}
