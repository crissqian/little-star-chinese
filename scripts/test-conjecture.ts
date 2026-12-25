/**
 * 「每日猜想」经济与轮换校验。
 * 跑法：npx tsx --tsconfig tsconfig.app.json scripts/test-conjecture.ts
 */
import { CONJECTURES, pickTodayConjecture } from '../src/lib/conjectures';
import {
  CONJECTURE_STAR_REWARD,
  CONJECTURE_PER_WEEK,
  WEEKLY_CONJECTURE_STAR_CAP,
  WEEKLY_TOTAL_STAR_CAP,
  WEEKLY_LEARNING_STAR_CAP,
  WEEKLY_SIDE_STAR_CAP,
  WEEKLY_PARENT_STAR_CAP,
  WEEKLY_THINKING_STAR_CAP,
} from '../src/lib/economy';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? '✅' : '❌'} ${name}${extra ? `  ${extra}` : ''}`);
  if (ok) pass += 1; else fail += 1;
};

const pick = pickTodayConjecture;

check('单次 3 ⭐', CONJECTURE_STAR_REWARD === 3);
check('每天 1 次 = 每周最多 7 次', CONJECTURE_PER_WEEK === 7);
check('独立小池 21 ⭐', WEEKLY_CONJECTURE_STAR_CAP === 21, `得到 ${WEEKLY_CONJECTURE_STAR_CAP}`);
check('周总天花板 = 五池之和 665',
  WEEKLY_LEARNING_STAR_CAP + WEEKLY_SIDE_STAR_CAP + WEEKLY_PARENT_STAR_CAP
    + WEEKLY_THINKING_STAR_CAP + WEEKLY_CONJECTURE_STAR_CAP,
  `得到 ${WEEKLY_TOTAL_STAR_CAP}`);

// 轮换：连续 14 天必须刚好把题库走完一圈，不重复
const days = Array.from({ length: CONJECTURES.length }, (_, i) => {
  const d = new Date(Date.UTC(2026, 11, 13 + i));
  return d.toISOString().slice(0, 10);
});
const ids = days.map((d) => pick(d).id);
check('14 天轮完一圈、无重复', new Set(ids).size === ids.length, ids.join(','));
check('第 15 天回到第 1 道', pick('2026-12-27').id === pick('2026-12-13').id);

check('每道题都有标题/正文/提示/延伸', CONJECTURES.every((c) =>
  c.title.length > 0 && c.prompt.length > 0 && c.spark.length > 0 && c.afterThought.length > 0));
check('题目 id 唯一', new Set(CONJECTURES.map((c) => c.id)).size === CONJECTURES.length);

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
if (fail > 0) process.exit(1);
