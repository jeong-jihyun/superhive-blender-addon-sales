import type { Metadata } from 'next'
import Soon from '@/components/Soon'
export const metadata: Metadata = { title: '판매' }
export default function Page() { return <Soon title="판매" step="4단계" items={['Superhive에서 받은 CSV 파일 넣기', '겹치는 줄과 환불을 빼고 합계 내기', '애드온별 판매와 수입 보기']} /> }
