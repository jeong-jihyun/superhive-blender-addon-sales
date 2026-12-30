import type { Metadata } from 'next'
import Link from 'next/link'
export const metadata: Metadata = { title: '개인정보 안내' }
const ROWS = [
  ['로그인하지 않을 때', '모든 기록은 쓰고 있는 기기의 브라우저에만 저장돼요.'],
  ['로그인할 때 받는 정보', '구글 계정의 이름, 이메일, 계정을 구별하는 번호예요. 비밀번호는 받지 않아요.'],
  ['로그인하면 서버에 저장하는 기록', '애드온, 파일 출처, 시험 결과, 출시 점검, 판매 기록이에요. 기기끼리 같은 기록을 보여 주는 데만 써요.'],
  ['올린 애드온 파일', '쓰고 있는 기기 안에서만 읽고 서버로 보내지 않아요. 이름, 버전, 기능 이름, 찾은 문제 같은 검사 결과만 기록에 남아요. 판매 자료를 묶을 수 있게 파일은 이 기기에 보관해요.'],
  ['올린 판매 그림', '이 기기에만 보관하고 서버로 보내지 않아요. 순서와 그림 위 글만 기록에 남아요. 애드온을 지우거나 기록을 모두 지우면 그림도 지워지고, 로그아웃만 하면 기기에 남아요.'],
  ['저장하지 않는 것', '판매 파일에 있는 구매자 이름과 이메일, 결제 정보, 애드온 파일은 저장하지 않아요.'],
  ['보관하는 곳', '앱은 Vercel, 기록은 Neon의 미국 서버를 써요.'],
  ['지우기', '설정의 ‘계정과 기록 모두 지우기’를 누르면 계정 정보와 기록이 서버에서 지워져요.'],
]
export default function Page() { return <div className="stack"><Link href="/settings" className="back">설정으로</Link><h1>개인정보 안내</h1><section className="card"><dl>{ROWS.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl></section></div> }
