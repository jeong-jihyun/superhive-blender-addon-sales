import Link from 'next/link'
export default function Soon({ title, step, items }: { title: string; step: string; items: string[] }) {
  return <div className="stack"><h1>{title}</h1><section className="card"><span className="chip wa">{step}에서 열려요</span><div>{items.map(x => <p className="li" key={x}>{x}</p>)}</div><Link className="btn s" href="/addons">애드온 먼저 등록하기</Link></section></div>
}
