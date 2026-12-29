import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './globals.css'
import { Provider } from '@/components/store'
import Shell from '@/components/Shell'

export const metadata: Metadata = { title: { default: '손끝도구', template: '%s | 손끝도구' }, description: 'Blender 애드온 제작자를 위한 무료 출시 준비 도구' }
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#FFFFFF' }
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body><Provider><Shell>{children}</Shell></Provider></body></html>
}
