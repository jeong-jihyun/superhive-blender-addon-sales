// 주요 화면 한 장 모음. 쓰기: node scripts/guide/overview.mjs <저장 폴더> [주소]
import { b, base, c, p } from './lib.mjs';
const out = process.argv[2] ?? 'guide';
const t = (result, version, memo = '설치하고 주요 버튼을 눌러 봄') => ({ result, os: 'Windows 11', date: '2026-12-28', memo, link: '', version });
const gpl = 'GPL-3.0-or-later', all = ['guide', 'log', 'pkg', 'mark'];
const add = (id, name, version, o) => ({ id, name, version, task: '', limits: '', intro: '', files: [], tests: {}, checks: [], createdAt: 3, updatedAt: 3, ...o });
export const sample = { removed: {}, versions: ['4.5 LTS', '5.2 LTS', '5.3'], versionsAt: 1, addons: [
  add('uv', 'UV 겹침 찾기', '0.4.0', { task: '겹친 UV를 눈으로 찾는 일', intro: '겹친 UV 영역을 찾아 색으로 표시해 주는 도구예요', limits: '면이 매우 많은 모델은 느릴 수 있어요', files: [{ id: 'f1', name: 'main.py', source: '직접 작성', license: gpl, ok: true }, { id: 'f2', name: 'icon_uv.svg', source: '', license: '', ok: false }], tests: { '4.5 LTS': t('pass', '0.4.0'), 5.3: t('fail', '0.4.0', '옆 패널이 보이지 않음') }, checks: ['guide', 'log'] }),
  add('name', '모델 이름 정리', '1.4.0', { task: '오브젝트 이름을 하나씩 바꾸는 일', intro: '오브젝트 이름을 정한 규칙대로 한꺼번에 바꿔요', limits: '연결된 외부 파일의 이름은 바꾸지 않아요', files: [{ id: 'f3', name: 'rename.py', source: '직접 작성', license: gpl, ok: true }], tests: { '4.5 LTS': t('pass', '1.4.0'), '5.2 LTS': t('pass', '1.4.0'), 5.3: t('pass', '1.4.0') }, checks: all, createdAt: 2 }),
  add('render', '렌더 설정 묶음', '0.1.0', { task: '렌더 설정을 매번 다시 넣는 일', createdAt: 1 }),
], sales: process.env.SALES ? JSON.parse(process.env.SALES) : undefined };
await p.goto(base + '/icon.svg'); await p.evaluate((s) => localStorage.setItem('as:guest', JSON.stringify(s)), sample);
const list = [['오늘', '/'], ['애드온 목록', '/addons'], ['출처와 라이선스', '/addons/uv?tab=license'], ['버전 시험', '/addons/uv?tab=test'], ['소개 글 초안', '/addons/name?tab=page'], ['출시 점검', '/addons/uv?tab=final'], ['검수', '/review'], ...(process.env.SALES ? [['판매', '/sales']] : []), ['설정', '/settings']];
const shots = [];
for (const [n, u] of list) { await p.goto(base + u); await p.locator('main h1:visible').first().waitFor(); await p.waitForTimeout(500); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) console.log('넘침', n, o); shots.push([n, (await p.screenshot()).toString('base64')]); }
const q = await c.newPage(), cols = Math.ceil(shots.length / 2); await q.setViewportSize({ width: cols * 330 + 60, height: 800 });
await q.setContent(`<style>body{margin:0;padding:36px 30px;background:#1B3A4B;color:#fff;font:600 22px/1.4 "Noto Sans KR","Noto Sans CJK KR",sans-serif}h1{font-size:34px;margin:0 0 24px}main{display:grid;grid-template-columns:repeat(${cols},300px);gap:28px 30px}img{width:100%;border-radius:18px;display:block;margin-top:10px}</style><h1>손끝도구 주요 화면</h1><main>${shots.map(([n, i]) => `<div>${n}<img src="data:image/png;base64,${i}"></div>`).join('')}</main>`);
await q.screenshot({ path: `${out}/손끝도구_주요_화면.png`, fullPage: true }); await b.close();
