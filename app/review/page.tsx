import type { Metadata } from 'next'
import Soon from '@/components/Soon'
export const metadata: Metadata = { title: '검수' }
export default function Page() { return <Soon title="검수" step="2단계" items={['파일마다 출처와 라이선스 적기', 'Blender 버전별 시험 결과 적기', '빠진 항목이 있으면 출시 보류로 알려 주기']} /> }
