import { b, btn, go, p, sheet, shot } from './lib.mjs';
const dlg = p.locator('dialog'), save = dlg.getByRole('button', { name: '저장' }), tab = (n) => p.getByRole('tab', { name: n });
const closed = async () => { await dlg.waitFor({ state: 'detached' }); await p.waitForFunction(() => !document.querySelector('.toast').textContent); };
const card = p.locator('.pick a', { hasText: '테스트 도구' }), row = p.locator('.tr', { hasText: '테스트 도구' });

await go('/addons'); await shot('오른쪽 위 ‘새 애드온’ ①을 누르세요', [[1, btn('새 애드온')]]);
await btn('새 애드온').click(); await p.fill('#f-name', '테스트 도구');
await shot('이름 ②에 ‘테스트 도구’만 넣고 ‘저장’ ③을 누르세요', [[2, p.locator('#f-name')], [3, save]]);
await save.click(); await closed(); await shot('‘출처’ 칸의 ‘파일 추가’ ④를 누르세요', [[4, btn('파일 추가')]]);
await btn('파일 추가').click(); await p.fill('#l-name', 'main.py'); await btn('직접 만들었어요').click(); await p.selectOption('#l-lic', 'GPL-3.0-or-later'); await p.check('#l-ok');
await shot('⑤ main.py 입력, ⑥ 누르기, ⑦ GPL-3.0 고르기, ⑧ 체크, ⑨ 저장', [[5, p.locator('#l-name')], [6, btn('직접 만들었어요')], [7, p.locator('#l-lic')], [8, dlg.locator('.ck')], [9, save]]);
await save.click(); await closed(); await shot('main.py 옆에 ‘확인’이 보여요', [['보기', p.locator('button.li', { hasText: 'main.py' })]]);
await sheet('테스트1_출처 적기', '테스트 1. 출처 적기');

await go('/review'); await shot('‘테스트 도구’의 4.5 LTS 칸 ①을 누르세요', [[1, row.locator('.cell').first()]]);
await row.locator('.cell').first().click(); await shot('‘통과’가 골라진 채로 ‘저장’ ②를 누르세요', [[2, save]]);
await save.click(); await closed(); await shot('칸이 ‘통과’로 바뀌어요. 이번에는 5.3 칸 ③을 누르세요', [['보기', row.locator('.cell').first()], [3, row.locator('.cell').nth(2)]]);
await row.locator('.cell').nth(2).click(); await dlg.getByText('실패', { exact: true }).click(); await p.fill('#t-memo', '버튼이 보이지 않음');
await shot('‘실패’ ④를 고르고 확인한 내용 ⑤에 이유를 적은 뒤 ⑥ 저장', [[4, dlg.locator('.pickr').nth(1)], [5, p.locator('#t-memo')], [6, save]]);
await save.click(); await closed(); await shot('5.3 칸이 빨간 ‘실패’로 바뀌어요', [['보기', row.locator('.cell').nth(2)]]);
await sheet('테스트2_버전 시험', '테스트 2. 버전 시험');

await go('/addons'); await shot('‘테스트 도구’ ①을 누르세요', [[1, card]]);
await card.click(); await tab('소개 글').waitFor(); await shot('가운데 ‘소개 글’ ②를 누르세요', [[2, tab('소개 글')]]);
await tab('소개 글').click(); await p.fill('#p-intro', '오브젝트 이름을 정한 규칙대로 한꺼번에 바꿔요'); await p.fill('#p-limits', '외부 파일 이름은 바꾸지 않아요');
await shot('하는 일 ③과 알려진 제한 ④를 적으세요', [[3, p.locator('#p-intro')], [4, p.locator('#p-limits')]]);
await shot('아래로 내리면 초안에 통과한 4.5 LTS만 보여요. ‘복사하기’ ⑤를 누르세요', [[5, btn('복사하기')], ['보기', p.locator('#draft')]]);
await sheet('테스트3_소개 글', '테스트 3. 소개 글');

const rel = p.locator('a.li', { hasText: '테스트 도구' });
await go('/review'); await shot('아래 ‘출시 점검’의 ‘테스트 도구’ ①을 누르세요', [[1, rel]]);
await rel.click(); await p.locator('#ck-guide').waitFor(); for (const k of ['guide', 'log', 'pkg', 'mark']) await p.check(`#ck-${k}`);
const last = btn('줄여 주는 반복 작업을 적어 주세요');
await shot('네 가지 ②를 모두 체크하고, 노란 칸에 남은 ③을 누르세요', [[2, p.locator('section.card label.ck').first()], [3, last]]);
await last.click(); await p.fill('#f-task', '이름을 하나씩 바꾸는 일'); await shot('반복 작업 ④를 적고 ‘저장’ ⑤를 누르세요', [[4, p.locator('#f-task')], [5, save]]);
await save.click(); await closed(); await shot('‘출시 준비 완료’로 바뀌어요', [['보기', p.locator('.det .chip').first()]]);
await btn('고치기').click(); await p.fill('#f-version', '0.2.0'); await shot('‘고치기’에서 애드온 버전 ⑥을 0.2.0으로 바꾸면 다시 시험하라는 안내가 나와요', [[6, p.locator('#f-version')], ['보기', dlg.locator('.note')]]);
await dlg.getByRole('button', { name: '취소' }).click(); await sheet('테스트4_출시 점검', '테스트 4. 출시 점검');

await go('/sales'); await shot('‘예시로 보기’ ①을 누르세요', [[1, btn('예시로 보기')]]);
await btn('예시로 보기').click(); await shot('파일의 열을 자동으로 찾아요', [['보기', p.locator('#m-earn')]]);
await shot('아래로 내리면 판매 4건, $72.00, $46.27이 보여요. 환불 1건은 빠져요', [['보기', p.locator('.sum')]]);
await shot('맨 아래 ‘예시 닫기’ ②를 누르세요. 저장되지 않아요', [[2, btn('예시 닫기')]]);
await btn('예시 닫기').click(); await sheet('테스트5_판매 정리', '테스트 5. 판매 정리');

await go('/settings'); await shot('맨 아래로 내려 ‘파일로 내려받기’ ①을 누르세요', [[1, btn('파일로 내려받기')]]);
const [d] = await Promise.all([p.waitForEvent('download'), btn('파일로 내려받기').click()]); const f = await d.path();
await go('/addons'); await card.click(); await btn('이 애드온 지우기').waitFor(); await shot('애드온에서 ‘테스트 도구’를 열고 맨 아래 ②를 누르세요', [[2, btn('이 애드온 지우기')]]);
await btn('이 애드온 지우기').click(); await shot('확인 창의 ‘지우기’ ③을 누르세요', [[3, btn('지우기', { exact: true })]]);
await btn('지우기', { exact: true }).click(); await closed(); await go('/settings'); await shot('설정 맨 아래 ‘파일에서 불러오기’ ④를 누르고 받은 파일을 고르세요', [[4, btn('파일에서 불러오기')]]);
await p.setInputFiles('#back', { name: 'b.json', mimeType: 'application/json', buffer: (await import('node:fs')).readFileSync(f) }); await p.waitForTimeout(500);
await go('/addons'); await shot('애드온에 ‘테스트 도구’가 돌아와 있어요', [['보기', card]]);
await sheet('테스트6_불러오기', '테스트 6. 내려받고 불러오기'); await b.close();
