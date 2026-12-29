import { b, btn, go, p, sheet, shot } from './lib.mjs';
import { path } from './sample.mjs';
const card = (t) => p.locator('section.card', { hasText: t }), iss = (t) => p.locator('.iss', { hasText: t }), tab = (n) => p.getByRole('tab', { name: n });
await go('/addons'); await shot('‘예시 애드온 10개 보기’ ①을 누르세요', [[1, btn('예시 애드온 10개 보기')]]); await btn('예시 애드온 10개 보기').click();
const all = btn('10개 모두 넣기'); await shot('‘10개 모두 넣기’ ②를 누르세요', [[2, all]]); await all.click(); await p.waitForTimeout(3200); const q1 = p.locator('.pick a', { hasText: 'Quick Renamer' }); await shot('목록에 10개가 생겨요. ‘Quick Renamer’ ③을 누르세요', [[3, q1]]);
await q1.click(); await iss('bgl').waitFor(); await p.waitForTimeout(3200);
await shot('‘고칠 것 1개’와 고쳐야 할 줄이 보여요', [['보기', iss('bgl')]]);


await sheet('테스트1_예시 10개 넣기', '테스트 1. 예시 10개 넣기');
const up = p.locator('.det .drop'); await shot('맨 아래 ‘고친 ZIP 다시 올리기’ ①을 눌러 받은 파일을 고르세요', [[1, up]]);
await p.setInputFiles('.det .drop input', path); await p.getByText('알려진 문제를 찾지 못했어요').waitFor(); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(3200);
await shot('버전이 1.2.1로 바뀌고 ‘모두 확인’이 보여요', [['보기', card('고치거나 확인할 곳')]]);
await shot('위쪽 ‘소개 글’ ②를 누르세요', [[2, tab('소개 글')]]); await tab('소개 글').click(); await btn('영문 틀').click();
await shot('아래의 ‘영문 틀’ ③을 누르면 Features에 찾은 기능이 들어가 있어요', [[3, btn('영문 틀')], ['보기', p.locator('#draft')]]);
await sheet('테스트2_고친 파일 다시 올리기', '테스트 2. 고친 파일 다시 올리기'); await b.close();
