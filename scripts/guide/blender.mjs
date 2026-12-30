// Blender 자동 시험 안내 사진. 로그인과 시험 서버의 응답은 흉내 낸다(결과 글은 lib/blender.ts가 만든 것과 같은 형식)
import { b, btn, go, p, sheet, shot } from './lib.mjs';
import { outcomes } from '../../lib/blender.ts';
const bgl = { step: 'enable', err: "ModuleNotFoundError: No module named 'bgl'", at: 'quick_renamer/preview.py:2' };
const result = outcomes([['4.5', { step: 'done', ops: 1, panels: 0 }], ['5.2', bgl], ['5.3', bgl]].map(([v, r]) => `@@${v} 0 ${JSON.stringify(r)}`).join('\n'));
let status = 'run', rev = 0, data = null, user = { name: '내 이름', email: 'me@example.com' }, sent = null;
await p.route('**/api/me', (r) => r.fulfill({ json: { loginReady: true, user } }));
await p.route('**/api/workspace', (r) => { if (r.request().method() === 'PUT') { data = r.request().postDataJSON().data; return r.fulfill({ json: { revision: ++rev } }); } return r.fulfill({ json: { data: data ?? { addons: [] }, revision: rev } }); });
await p.route('**/api/blender?*', (r) => { if (r.request().method() === 'POST') { sent = [r.request().url(), r.request().postDataBuffer()?.length]; return r.fulfill({ json: { id: '1' } }); } return r.fulfill({ json: { status, result: status === 'done' ? result : null } }); });
const tab = (n) => p.getByRole('tab', { name: n }), start = btn('자동 시험 시작');
await go('/addons'); await btn('예시 애드온 10개 보기').click(); await btn(/Quick Renamer/).click(); await p.getByText('자동으로 찾은 정보').waitFor(); await p.waitForTimeout(3200);
await shot('위쪽 ‘버전 시험’ ①을 누르세요', [[1, tab('버전 시험')]]); await tab('버전 시험').click();
await shot('‘자동 시험 시작’ ②를 누르세요', [[2, start]]); await start.click(); await p.getByText('보통 1분 안에').waitFor();
await shot('1분쯤 기다리세요. 맨 처음 한 번은 3분쯤 걸려요', [['보기', p.locator('.det .note[role=status]')]]);
await p.reload(); await p.getByText('보통 1분 안에').waitFor(); // 새로고침해도 이어진다
status = 'done'; const card = p.locator('section.card', { hasText: 'Blender에서 자동으로' }); await card.locator('.li').first().waitFor(); await p.waitForTimeout(3200);
await shot('버전마다 통과와 실패, 고칠 줄이 보여요', [['보기', card.locator('div').first()]]);
console.log(sent); await sheet('테스트5_Blender 자동 시험', '테스트 5. Blender 자동 시험');
if (process.env.CHECK) for (const w of [320, 720, 1280]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(400); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); console.log(w, '넘침', o); await p.screenshot({ path: `/tmp/a_${w}.png`, fullPage: true }); }
if (process.env.CHECK) { user = null; await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => localStorage.clear()); await go('/addons'); await btn('예시 애드온 10개 보기').click(); await btn(/Palette Keeper/).click(); await p.getByText('자동으로 찾은 정보').waitFor(); await tab('버전 시험').click(); await p.waitForTimeout(3000); await p.screenshot({ path: '/tmp/a_out.png', fullPage: true }); }
await b.close();
