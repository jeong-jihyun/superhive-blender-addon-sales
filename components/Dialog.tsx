'use client'
import { useEffect, useRef, type ReactNode } from 'react'
export default function Dialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = r.current; d?.showModal(); return () => d?.close() }, [])
  return <dialog ref={r} aria-label={label} onCancel={e => { e.preventDefault(); onClose() }}>{children}</dialog>
}
