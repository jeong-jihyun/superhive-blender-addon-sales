// 이 기기에만 두는 파일(판매 그림, 애드온 ZIP). 서버로 보내지 않는다. 키는 shot:<그림 id>, zip:<애드온 id>
import type { Addon } from './core.ts'
let db: Promise<IDBDatabase> | undefined
const open = () => (db ??= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('addonsmith', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error)
}).catch(e => { db = undefined; throw e }))
async function run<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const d = await open()
  return new Promise((ok, no) => { const t = d.transaction('files', mode), r = f(t.objectStore('files')); t.oncomplete = () => ok(r ? r.result : undefined); t.onerror = t.onabort = () => no(t.error) })
}
export const putFile = (k: string, f: Blob) => run('readwrite', s => s.put(f, k))
export const getFile = (k: string) => run<Blob | undefined>('readonly', s => s.get(k)).catch(() => undefined)
export const delFile = (k: string) => run('readwrite', s => s.delete(k)).catch(() => undefined)
export const dropFiles = (list: Addon[]) => run('readwrite', s => { for (const a of list) { s.delete(`zip:${a.id}`); for (const x of a.shots ?? []) s.delete(`shot:${x.id}`) } }).catch(() => undefined)
export const dropAll = () => run('readwrite', s => s.clear()).catch(() => undefined)
