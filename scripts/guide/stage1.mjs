import { b, btn, go, p, sheet, shot } from './lib.mjs';
const nav = (n) => p.locator('.nav').getByRole('link', { name: n, exact: true });
const name = p.locator('#f-name'), ver = p.locator('#f-version'), save = p.locator('dialog').getByRole('button', { name: '저장' });
const closed = () => p.locator('dialog').waitFor({ state: 'detached' });
const calm = () => p.waitForFunction(() => !document.querySelector('.toast').textContent);

await go('/addons');
await shot('오른쪽 위 ‘새 애드온’ ①을 누르세요', [[1, btn('새 애드온')]]);
await btn('새 애드온').click(); await name.fill('가'); await ver.fill('1.4');
await shot('이름 ②에 ‘가’, 애드온 버전 ③에 1.4를 넣고 ‘저장’ ④를 누르세요', [[2, name], [3, ver], [4, save]]);
await save.click(); await p.locator('#e-version').waitFor();
await shot('저장되지 않고 칸 아래에 빨간 안내가 나와요', [['보기', p.locator('#e-name')], ['보기', p.locator('#e-version')]]);
await name.fill('모델 이름 정리'); await ver.fill('1.4.0');
await shot('②를 ‘모델 이름 정리’, ③을 1.4.0으로 고치고 ④를 누르세요', [[2, name], [3, ver], [4, save]]);
await save.click(); await closed(); await p.waitForURL('**/addons/*'); await calm();
await shot('등록한 애드온 화면이 열려요', [['보기', p.locator('.det h1')]]);
await sheet('테스트1_애드온 등록', '테스트 1. 애드온 등록');

await go('/'); await shot('위쪽 남색 칸의 ‘이어서 하기’ ①을 누르세요', [[1, p.getByRole('link', { name: '이어서 하기' })]]);
await p.getByRole('link', { name: '이어서 하기' }).click(); await btn('고치기').waitFor();
await shot('이름 오른쪽 ‘고치기’ ②를 누르세요', [[2, btn('고치기')]]);
await btn('고치기').click(); await p.fill('#f-task', '오브젝트 이름을 하나씩 바꾸는 일'); await p.fill('#f-limits', '외부 파일 이름은 바꾸지 않음');
await shot('반복 작업 ③과 알려진 제한 ④를 적고 ‘저장’ ⑤를 누르세요', [[3, p.locator('#f-task')], [4, p.locator('#f-limits')], [5, save]]);
await save.click(); await closed(); await calm();
await shot('적은 내용이 보여요. 맨 아래 왼쪽 ‘오늘’ ⑥을 누르세요', [['보기', p.locator('.det dl')], [6, nav('오늘')]]);
await nav('오늘').click(); await p.locator('.hero').waitFor();
await shot('‘모델 이름 정리’의 남은 일이 사라져요', [['보기', p.locator('.two .card').first()]]);
await sheet('테스트2_남은 일 채우기', '테스트 2. 남은 일 채우기');

await go('/addons'); await shot('화면을 닫았다 다시 열어도 애드온이 남아 있어요', [['보기', p.locator('.pick a').first()]]);
await p.fill('#q', '오브젝트'); await shot('검색 칸 ①에 ‘오브젝트’를 넣으면 그 애드온이 나와요', [[1, p.locator('#q')], ['보기', p.locator('.pick a').first()]]);
await p.fill('#q', '카메라'); await shot('①을 ‘카메라’로 바꾸면 없다는 안내가 나와요', [[1, p.locator('#q')], ['보기', p.getByText('찾는 애드온이 없어요.')]]);
await sheet('테스트3_저장과 검색', '테스트 3. 저장과 검색');

const add = btn('추가', { exact: true });
await go('/settings'); await p.fill('#nv', '3.6');
await shot('‘시험할 Blender 버전’의 빈칸 ①에 3.6을 넣고 ‘추가’ ②를 누르세요', [[1, p.locator('#nv')], [2, add]]);
await add.click(); await shot('추가되지 않고 빨간 안내가 나와요', [['보기', p.locator('main .err')]]);
await p.fill('#nv', '5.4'); await shot('①을 5.4로 고치고 ②를 누르세요', [[1, p.locator('#nv')], [2, add]]);
await add.click(); const row = p.locator('.li', { hasText: '5.4' });
await shot('목록 맨 아래에 5.4가 생겨요. 오른쪽 ‘빼기’ ③을 누르세요', [['보기', row.locator('b')], [3, btn('5.4 빼기')]]);
await btn('5.4 빼기').click(); await row.waitFor({ state: 'detached' });
await shot('5.4가 목록에서 사라져요', [['보기', p.locator('.li b').last()]]);
await sheet('테스트4_Blender 버전', '테스트 4. 시험할 Blender 버전');

await go('/settings'); await btn('파일로 내려받기').scrollIntoViewIfNeeded();
await shot('맨 아래로 내려 ‘파일로 내려받기’ ①을 누르세요', [[1, btn('파일로 내려받기')]]);
const [d] = await Promise.all([p.waitForEvent('download'), btn('파일로 내려받기').click()]); console.log('받은 파일:', d.suggestedFilename());
await go('/addons'); await shot('애드온 목록에서 ‘모델 이름 정리’ ②를 누르세요', [[2, p.locator('.pick a').first()]]);
await p.locator('.pick a').first().click(); await btn('이 애드온 지우기').waitFor();
await shot('맨 아래 ‘이 애드온 지우기’ ③을 누르세요', [[3, btn('이 애드온 지우기')]]);
await btn('이 애드온 지우기').click(); const del = btn('지우기', { exact: true });
await shot('확인 창의 ‘지우기’ ④를 누르세요', [[4, del]]);
await del.click(); await p.waitForURL(/\/addons$/); await calm();
await shot('목록에서 그 애드온이 사라져요', [['보기', p.locator('.lst .card h2, .lst .pick').first()]]);
await sheet('테스트5_내려받기와 지우기', '테스트 5. 내려받기와 지우기');

await go('/settings'); await shot('접은 화면: 메뉴가 맨 아래에 있어요', [['보기', p.locator('.nav')]]);
await p.setViewportSize({ width: 884, height: 1104 }); await p.waitForTimeout(300);
await shot('펼친 화면: 메뉴가 왼쪽으로 옮겨져요', [['보기', p.locator('.nav a').first()]]);
await sheet('테스트6_접고 펼치기', '테스트 6. 접고 펼치기');
await b.close();
