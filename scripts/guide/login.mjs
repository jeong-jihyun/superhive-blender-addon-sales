// 로그인 안내 사진. 실제 구글 로그인은 자동으로 할 수 없어 서버 응답만 흉내 내어 로그인 전후 화면을 찍는다
import { b, go, p, sheet, shot } from './lib.mjs';
let user = null, rev = 0, data = null;
await p.route('**/api/me', (r) => r.fulfill({ json: { loginReady: true, user } }));
await p.route('**/api/workspace', (r) => { if (r.request().method() === 'PUT') { data = r.request().postDataJSON().data; return r.fulfill({ json: { revision: ++rev } }); } return r.fulfill({ json: { data: data ?? { addons: [], sales: [], versions: ['4.5 LTS', '5.2 LTS', '5.3'], versionsAt: 0 }, revision: rev } }); });
await go('/settings'); await shot('맨 위 ‘구글로 로그인’ ①을 누르고 구글 계정을 고르세요', [[1, p.getByRole('link', { name: '구글로 로그인' })]]);
user = { name: '내 이름', email: 'me@example.com' };
await go('/settings'); await p.getByRole('button', { name: '로그아웃' }).waitFor(); await shot('내 이름과 오른쪽 위 ‘저장됨’이 보여요', [['보기', p.locator('section.card').first().locator('div').first()], ['보기', p.locator('a.save')]]);
await go('/addons'); await shot('‘새 애드온’ ②를 누르세요', [[2, p.getByRole('button', { name: '새 애드온' })]]);
await p.getByRole('button', { name: '새 애드온' }).click(); await p.fill('#f-name', '동기화 시험'); const save = p.locator('dialog').getByRole('button', { name: '저장' });
await shot('이름 ③에 ‘동기화 시험’을 넣고 ‘저장’ ④를 누르세요', [[3, p.locator('#f-name')], [4, save]]);
await save.click(); await p.locator('dialog').waitFor({ state: 'detached' }); await p.waitForTimeout(3000);
await go('/addons'); await shot('다른 기기에서 같은 계정으로 로그인하면 여기에도 보여요', [['보기', p.locator('.pick a', { hasText: '동기화 시험' })]]);
await sheet('테스트7_PC와 휴대폰 이어 보기', '테스트 7. PC와 휴대폰 이어 보기'); await b.close();
