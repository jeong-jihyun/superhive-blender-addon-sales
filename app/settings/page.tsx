import type { Metadata } from 'next'
import { Suspense } from 'react'
import Settings from '@/components/Settings'
export const metadata: Metadata = { title: '설정' }
export default function Page() { return <Suspense><Settings /></Suspense> }
