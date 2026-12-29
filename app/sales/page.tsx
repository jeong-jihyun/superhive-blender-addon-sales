import type { Metadata } from 'next'
import Sales from '@/components/Sales'
export const metadata: Metadata = { title: '판매' }
export default function Page() { return <Sales /> }
