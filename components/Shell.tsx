'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { useStore, type Status } from './store'

const TABS: [string, string, ReactNode][] = [
  ['/', '오늘', <path key="p" d="M4 11l8-7 8 7v9H4z" />],
  ['/addons', '애드온', <path key="p" d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />],
  ['/review', '검수', <g key="p"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8 12l3 3 5-6" /></g>],
  ['/sales', '판매', <path key="p" d="M5 20v-7M12 20V5M19 20v-10" />],
  ['/settings', '설정', <g key="p"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></g>],
]
export const STATUS: Record<Status, string> = { device: '이 기기에 저장', saving: '저장 중', saved: '저장됨', offline: '연결되면 저장할게요', expired: '다시 로그인해 주세요' }

export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), { status, toast, ready } = useStore()
  return <>
    <header className="top"><Link href="/" className="brand"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span>손끝도구</Link>{ready && <Link href="/settings" className="save">{STATUS[status]}</Link>}</header>
    <nav className="nav" aria-label="주 메뉴">{TABS.map(([href, name, icon]) => <Link key={href} href={href} aria-current={(href === '/' ? path === '/' : path.startsWith(href)) ? 'page' : undefined}><svg className="i" viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>{name}</Link>)}</nav>
    <main>{ready ? children : <p className="mu">기록을 불러오는 중이에요</p>}</main>
    <div className="toast" role="status">{toast}</div>
  </>
}
