import type { Metadata } from 'next'
import { Suspense } from 'react'
import Addons from '@/components/Addons'
export const metadata: Metadata = { title: '애드온' }
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense><Addons id={(await params).id} /></Suspense> }
