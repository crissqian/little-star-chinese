import { recordItem, masteryOf, priorityOf, pickByPriorityIn } from '../src/lib/itemMemory';
import type { AppState } from '../src/types';

let fails = 0;
function check(name: string, ok: boolean, extra = '') {
  if (!ok) fails += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`);
}

const state = { itemLog: {} } as unknown as AppState;
const TODAY = '2026-12-09';

// 1) 没做过 = 新题，优先级最高
check('新题 mastery=new / p=0', masteryOf(state, 'm01', TODAY) === 'new' && priorityOf(state, 'm01', TODAY) === 0);

// 2) 做错 → 立刻排到「再做一遍」
recordItem(state, 'm01', false, '2026-12-09');
check('做错 p=1', priorityOf(state, 'm01', TODAY) === 1 && masteryOf(state, 'm01', TODAY) === 'wrong');

// 3) 当天答对一次，还不算掌握（当天连点两次不算会）
recordItem(state, 'm01', true, '2026-12-09');
recordItem(state, 'm01', true, '2026-12-09');
check('当天连对 2 次不算掌握', masteryOf(state, 'm01', TODAY) === 'learning');

// 4) 隔一天再对 → 掌握
recordItem(state, 'm01', true, '2026-12-10');
check('隔天对上 → mastered', masteryOf(state, 'm01', '2026-12-10') === 'mastered');

// 5) 刚掌握的题优先级最低（4）；过了 7 天变复习题（3）
check('刚掌握 p=4', priorityOf(state, 'm01', '2026-12-11') === 4);
check('7 天后 p=3', priorityOf(state, 'm01', '2026-12-17') === 3);

// 6) 答错会把连对清零
recordItem(state, 'm01', false, '2026-12-18');
check('答错清零 streak', masteryOf(state, 'm01', '2026-12-18') === 'wrong');

// 7) 选题顺序：新题 > 做错 > 练习中 > 已掌握
const pool = ['a', 'b', 'c', 'd'];
const st = { itemLog: {
  b: { c: 0, w: 1, streak: 0, last: TODAY },      // 做错
  c: { c: 1, w: 0, streak: 1, last: TODAY },      // 练习中
  d: { c: 3, w: 0, streak: 3, last: '2026-12-01' }, // 已掌握且过了 7 天
} } as unknown as AppState;
const picked = pickByPriorityIn(st, pool, (x) => x, 1, TODAY);
check('只挑 1 道时挑新题 a', picked[0] === 'a', picked.join(','));
const picked2 = pickByPriorityIn(st, ['b', 'c', 'd'], (x) => x, 3, TODAY);
check('去掉新题后顺序 b,c,d', picked2.join(',') === 'b,c,d', picked2.join(','));

console.log(fails === 0 ? '\n全部通过' : `\n失败 ${fails} 项`);
process.exit(fails === 0 ? 0 : 1);
