// 판매 CSV 정리. 금액은 센트 단위 정수로만 계산한다. 구매자 이름은 줄을 구별하는 데만 쓰고 저장하지 않는다.
export type Sale = { k: string; d: string; p: string; a: number; e: number; r: boolean; t: number }
export type Import = { at: number; name: string; n: number }
export const MAX_SALES = 5000

export function parseCsv(text: string): string[][] {
  const s = text.replace(/^\uFEFF/, ''), head = s.slice(0, s.search(/\r?\n|$/))
  const sep = [',', ';', '\t'].map(c => [c, head.split(c).length] as const).sort((x, y) => y[1] - x[1])[0][0]
  const rows: string[][] = []; let row: string[] = [], cell = '', q = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++ } else q = false } else cell += c }
    else if (c === '"' && !cell) q = true
    else if (c === sep) { row.push(cell); cell = '' }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = '' }
    else cell += c
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row) }
  return rows.filter(r => r.some(x => x.trim()))
}

export const FIELDS = [
  ['date', '날짜', false, ['date', '날짜', '일자', 'created']],
  ['product', '상품', true, ['product', '상품', 'item', 'title']],
  ['amount', '판매 금액', true, ['amount', '금액', 'price', 'total', 'gross']],
  ['earn', '내 수입', true, ['earning', '수입', 'payout', 'net']],
  ['status', '상태', false, ['status', '상태', 'state']],
  ['order', '주문 번호', false, ['order', '주문', 'transaction', 'sale id']],
  ['buyer', '구매자', false, ['customer', 'buyer', '구매자', 'email']],
] as const
export type Field = (typeof FIELDS)[number][0]
export type Mapping = Record<Field, number>
export function guess(header: string[]): Mapping {
  const h = header.map(x => x.trim().toLowerCase()), used = new Set<number>(), m = {} as Mapping
  for (const f of ['date', 'order', 'buyer', 'status', 'earn', 'amount', 'product'] as Field[]) {
    const words = FIELDS.find(x => x[0] === f)![3] as readonly string[]
    let i = h.findIndex((x, n) => !used.has(n) && words.includes(x))
    if (i < 0) i = h.findIndex((x, n) => !used.has(n) && words.some(w => x.includes(w)))
    m[f] = i; if (i >= 0) used.add(i)
  }
  return m
}

export function money(s: string): number | null {
  const t = s.trim(), neg = /^\(.*\)$/.test(t) || /-/.test(t); let n = t.replace(/[^\d.,]/g, '')
  if (!/\d/.test(n)) return null
  n = /^\d+,\d{2}$/.test(n) ? n.replace(',', '.') : n.replace(/,/g, '')
  const v = Number(n); return Number.isFinite(v) && v < 1e8 ? Math.round(v * 100) * (neg ? -1 : 1) : null
}
const pad = (y: string, m: string, d: string) => (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31 ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}` : '')
const MON = 'janfebmaraprmayjunjulaugsepoctnovdec'
export function day(s: string): string {
  let m = /(\d{4})[-./](\d{1,2})[-./](\d{1,2})/.exec(s); if (m) return pad(m[1], m[2], m[3])
  m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s); if (m) return pad(m[3], m[1], m[2]) // 미국식 월/일/연
  m = /([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i.exec(s)
  if (m) { const i = MON.indexOf(m[1].toLowerCase()); return i >= 0 && i % 3 === 0 ? pad(m[3], String(i / 3 + 1), m[2]) : '' }
  return ''
}
const hash = (s: string) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36) }

export type Read = { sales: Sale[]; dup: number; same: number; bad: number; undated: number; foreign: boolean }
export function read(rows: string[][], m: Mapping, at: number): Read {
  const out = new Map<string, Sale>(), seen = new Map<string, number>(), r: Read = { sales: [], dup: 0, same: 0, bad: 0, undated: 0, foreign: false }
  for (const x of rows) {
    const g = (f: Field) => (m[f] >= 0 ? (x[m[f]] ?? '').trim() : ''), raw = g('amount') + g('earn')
    if (/[€£₩¥]|\b(EUR|GBP|KRW|JPY)\b/i.test(raw)) r.foreign = true
    const p = g('product').slice(0, 120), a = money(g('amount')); let e = money(g('earn'))
    if (!p || a === null || e === null) { r.bad++; continue }
    if (a < 0) e = -Math.abs(e)
    const refund = a < 0 || /refund|환불|revoked|chargeback/i.test(g('status')), d = day(g('date'))
    let key: string
    if (g('order')) {
      key = hash(`o|${g('order')}|${p}|${a < 0}`)
      const old = out.get(key); if (old) { r.dup++; if (refund) old.r = true; continue }
    } else {
      // 주문 번호가 없으면 똑같은 줄도 서로 다른 판매일 수 있어 빼지 않고 알려만 준다.
      const base = `r|${g('date')}|${p}|${g('buyer')}|${a}`, n = seen.get(base) ?? 0
      seen.set(base, n + 1); if (n) r.same++; key = hash(`${base}|${n}`)
    }
    if (!d) r.undated++
    out.set(key, { k: key, d, p, a, e, r: refund, t: at })
  }
  r.sales = [...out.values()]; return r
}

export type Sum = { n: number; a: number; e: number; refunds: number; products: { p: string; n: number; a: number; e: number }[] }
export function total(sales: Sale[]): Sum {
  const m = new Map<string, Sum['products'][number]>(), s: Sum = { n: 0, a: 0, e: 0, refunds: 0, products: [] }
  for (const x of sales) {
    const o = m.get(x.p) ?? { p: x.p, n: 0, a: 0, e: 0 }; m.set(x.p, o)
    if (x.r) s.refunds++
    if (x.r && x.a >= 0) continue // 원래 판매 줄에 환불 표시: 합계에서 뺀다
    const n = x.a < 0 ? -1 : 1 // 따로 적힌 환불 줄: 판매에서 되돌린다
    o.n += n; o.a += x.a; o.e += x.e; s.n += n; s.a += x.a; s.e += x.e
  }
  s.products = [...m.values()].sort((x, y) => y.e - x.e || x.p.localeCompare(y.p)); return s
}
export const usd = (c: number) => `${c < 0 ? '-' : ''}$${(Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const order = (s: Sale[]) => s.sort((x, y) => (x.d < y.d ? 1 : x.d > y.d ? -1 : x.k < y.k ? -1 : 1))
