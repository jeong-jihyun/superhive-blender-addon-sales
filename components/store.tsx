'use client'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { dropAll } from '@/lib/files'
import { clean, empty, merge, type Addon, type Workspace } from '@/lib/core'

type User = { name: string; email: string }
export type Status = 'device' | 'saving' | 'saved' | 'offline' | 'expired'
type Ctx = { ws: Workspace; ready: boolean; user: User | null; loginReady: boolean; status: Status; toast: string; say: (t: string) => void; edit: (f: (w: Workspace) => Workspace) => void; logout: () => Promise<void>; erase: () => Promise<void> }
const C = createContext<Ctx | null>(null)
export const useStore = () => useContext(C)!

const GUEST = 'as:guest', MINE = 'as:user'
const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
const write = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }
const same = (a: Workspace, b: Workspace) => JSON.stringify(a) === JSON.stringify(b)

export function Provider({ children }: { children: ReactNode }) {
  const [ws, setWs] = useState<Workspace>(empty), [ready, setReady] = useState(false)
  const [user, setUser] = useState<User | null>(null), [loginReady, setLoginReady] = useState(false)
  const [status, setStatus] = useState<Status>('device'), [toast, setToast] = useState('')
  const now = useRef<Workspace>(ws), me = useRef<User | null>(null), rev = useRef(0), dirty = useRef(false), busy = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), tt = useRef<ReturnType<typeof setTimeout>>(undefined)

  const say = useCallback((t: string) => { setToast(t); clearTimeout(tt.current); tt.current = setTimeout(() => setToast(''), 2800) }, [])
  const put = useCallback((w: Workspace) => { now.current = w; setWs(w); return me.current ? write(MINE, { email: me.current.email, ws: w }) : write(GUEST, w) }, [])

  // 서버로 보내기. 다른 기기가 먼저 저장했으면(409) 합쳐서 다시 보낸다.
  const push = useCallback(async () => {
    if (busy.current || !me.current) return
    busy.current = true; setStatus('saving')
    try {
      for (let i = 0; dirty.current && i < 6; i++) {
        dirty.current = false
        const r = await fetch('/api/workspace', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: now.current, revision: rev.current }) })
        if (r.status === 409) { const s = await r.json(); rev.current = s.revision; dirty.current = true; put(merge(clean(s.data), now.current)) }
        else if (r.status === 401) { dirty.current = true; setStatus('expired'); return }
        else if (!r.ok) throw new Error(String(r.status))
        else rev.current = (await r.json()).revision
      }
      setStatus(dirty.current ? 'offline' : 'saved')
    } catch { dirty.current = true; setStatus('offline') } finally { busy.current = false }
  }, [put])

  const pull = useCallback(async () => {
    if (!me.current || busy.current) return
    try {
      const r = await fetch('/api/workspace')
      if (r.status === 401) return setStatus('expired')
      if (!r.ok) throw new Error()
      const s = await r.json(), server = clean(s.data)
      if (busy.current) return
      rev.current = s.revision
      const m = merge(server, now.current)
      if (!same(m, now.current)) put(m)
      if (!same(m, server)) { dirty.current = true; await push() } else { dirty.current = false; setStatus('saved') }
    } catch { setStatus('offline') }
  }, [push, put])

  useEffect(() => {
    let off = false
    ;(async () => {
      const mine = read(MINE), guest = clean(read(GUEST))
      let u: User | null = null, known = false
      try { const r = await fetch('/api/me'); if (r.ok) { const j = await r.json(); u = j.user; known = true; if (!off) setLoginReady(j.loginReady) } } catch { /* 연결 없음: 기기 기록으로 시작 */ }
      if (off) return
      if (!known && mine?.email) u = { name: '', email: mine.email }
      if (u) {
        me.current = u; setUser(u)
        const cached = mine?.email === u.email ? clean(mine.ws) : empty()
        // 로그인 전에 이 기기에 적은 기록을 계정으로 옮긴다.
        if (put(merge(cached, guest))) write(GUEST, null)
        setReady(true); await pull()
      } else { put(guest); setReady(true) }
    })()
    const wake = () => { if (document.visibilityState === 'visible') void (dirty.current ? push() : pull()) }
    const other = (e: StorageEvent) => { if (e.key === GUEST && !me.current) { const w = clean(read(GUEST)); now.current = w; setWs(w) } }
    addEventListener('online', wake); document.addEventListener('visibilitychange', wake); addEventListener('storage', other)
    return () => { off = true; removeEventListener('online', wake); document.removeEventListener('visibilitychange', wake); removeEventListener('storage', other) }
  }, [pull, push, put])

  const edit = useCallback((f: (w: Workspace) => Workspace) => {
    if (!put(f(now.current)) && !me.current) say('이 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요')
    if (me.current) { dirty.current = true; setStatus('saving'); clearTimeout(timer.current); timer.current = setTimeout(push, 600) }
  }, [push, put, say])

  const leave = () => { clearTimeout(timer.current); me.current = null; rev.current = 0; dirty.current = false; write(MINE, null); setUser(null); setStatus('device'); put(clean(read(GUEST))) }
  const logout = async () => {
    clearTimeout(timer.current)
    if (dirty.current) await push()
    if (dirty.current) return say('아직 저장하지 못한 기록이 있어요. 인터넷 연결을 확인해 주세요')
    const r = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null)
    if (!r?.ok) return say('로그아웃하지 못했어요. 잠시 뒤 다시 눌러 주세요')
    leave(); say('로그아웃했어요')
  }
  const erase = async () => {
    if (me.current) { const r = await fetch('/api/me', { method: 'DELETE' }).catch(() => null); if (!r?.ok) return say('지우지 못했어요. 잠시 뒤 다시 눌러 주세요') }
    write(GUEST, null); void dropAll(); leave(); say('기록을 모두 지웠어요')
  }
  return <C value={{ ws, ready, user, loginReady, status, toast, say, edit, logout, erase }}>{children}</C>
}

// 애드온 하나를 고친다. 고친 시각을 항상 앞으로만 보내야 기기끼리 합칠 때 최신 내용이 남는다.
export const usePatch = () => {
  const { edit } = useStore()
  return (id: string, f: (a: Addon) => Partial<Addon>) => edit(w => ({ ...w, addons: w.addons.map(a => (a.id === id ? { ...a, ...f(a), updatedAt: Math.max(Date.now(), a.updatedAt + 1) } : a)) }))
}
