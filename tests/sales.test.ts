import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clean, empty, merge, restore, newAddon } from '../lib/core.ts'
import { day, guess, money, parseCsv, read, total } from '../lib/sales.ts'
const run = (csv: string, at = 10) => { const [h, ...r] = parseCsv(csv); return read(r, guess(h), at) }

test('CSV: 따옴표, 쉼표, 줄바꿈, 구분자', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\r\n"x, ""y""","줄\n바꿈"\r\n\r\n'), [['a', 'b'], ['x, "y"', '줄\n바꿈']])
  assert.deepEqual(parseCsv('a;b;c\n1;2,5;3'), [['a', 'b', 'c'], ['1', '2,5', '3']])
})
test('금액과 날짜 읽기', () => {
  assert.deepEqual(['$1,234.50', '(12.00)', '-3', '12,50', '', 'free', '19.99'].map(money), [123450, -1200, -300, 1250, null, null, 1999])
  assert.deepEqual(['2026-12-02T10:00:00Z', '12/31/2026', 'Dec 5, 2026', 'December 5th, 2026', '13/40/2026', '?'].map(day), ['2026-12-02', '2026-12-31', '2026-12-05', '2026-12-05', '', ''])
})
test('Superhive 판매 화면에 있는 이름으로 열을 찾는다', () => {
  assert.deepEqual(guess(['Date', 'Product', 'Customer', 'Amount', 'Dev Fund', 'Referral', 'Collaborator', 'Your Earnings']), { date: 0, product: 1, amount: 3, earn: 7, status: -1, order: -1, buyer: 2 })
})
test('주문 번호가 있으면 겹친 줄을 빼고 환불도 뺀다', () => {
  const r = run('Order,Date,Product,Amount,Earnings,Status\n1,2026-12-01,A,20,12.89,Paid\n1,2026-12-01,A,20,12.89,Paid\n2,2026-12-02,A,20,12.89,Refunded\n3,2026-12-03,B,12,7.60,Paid\n4,2026-12-03,B,x,1,Paid')
  assert.deepEqual([r.dup, r.bad, r.sales.length], [1, 1, 3]); const t = total(r.sales)
  assert.deepEqual([t.n, t.a, t.e, t.refunds], [2, 3200, 2049, 1])
})
test('주문 번호가 없으면 똑같은 줄도 남기고 알려 준다', () => {
  const r = run('Date,Product,Customer,Amount,Your Earnings\n2026-12-01,A,Guest,20,12.89\n2026-12-01,A,Guest,20,12.89')
  assert.deepEqual([r.same, r.sales.length], [1, 2]); assert.ok(!JSON.stringify(r.sales).includes('Guest'))
})
test('따로 적힌 환불 줄은 판매를 되돌린다', () => {
  const t = total(run('Order,Product,Amount,Earnings\n1,A,20,12.89\n2,A,20,12.89\n2,A,-20,12.89').sales)
  assert.deepEqual([t.n, t.a, t.e, t.refunds], [1, 2000, 1289, 1])
})
test('같은 파일을 두 번 넣어도 늘지 않고, 나중 파일의 환불이 반영된다', () => {
  const w = (csv: string, at: number) => ({ ...empty(), sales: run(csv, at).sales })
  const h = 'Date,Product,Customer,Amount,Your Earnings,Status\n', a = w(h + '2026-12-01,A,Kim,20,12.89,Paid', 1), b = w(h + '2026-12-01,A,Kim,20,12.89,Refunded', 2)
  const m = merge(a, b); assert.equal(m.sales.length, 1); assert.equal(m.sales[0].r, true); assert.deepEqual(merge(b, a), m)
  assert.equal(merge(m, { ...empty(), salesClearedAt: 5 }).sales.length, 0)
  assert.deepEqual(clean(JSON.parse(JSON.stringify(m))), m)
})
test('외화는 알려 준다', () => assert.equal(run('Product,Amount,Earnings\nA,€20,12').foreign, true))
test('파일에서 되살리기: 지운 것은 돌아오고 더 최근 기록은 지키며 판매도 돌아온다', () => {
  const A = (id: string, name: string, at: number) => newAddon(id, { name, task: '', limits: '', version: '1.0.0' }, at)
  const now = { ...empty(), addons: [A('b', '새 이름', 9)], removed: { a: 5 }, salesClearedAt: 20 }
  const m = restore(now, { ...empty(), addons: [A('a', '지운 것', 1), A('b', '옛 이름', 2)], sales: run('Product,Amount,Earnings\nA,20,12').sales }, 50)
  assert.deepEqual(m.addons.map(x => x.name).sort(), ['새 이름', '지운 것']); assert.equal(m.sales.length, 1)
})
