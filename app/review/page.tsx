import type { Metadata } from 'next'
import Review from '@/components/Review'
export const metadata: Metadata = { title: '검수' }
export default function Page() { return <Review /> }
