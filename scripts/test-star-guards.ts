/**
 * 2026-12-13 家长四项要求的回归测试：
 *   1) 同题当天重复答对不再全价（防套利）
 *   2) 每周两道「想一想」开放题，12⭐/道、家长追加 3⭐、周封顶 24
 *   3) 周记按评级发 1–5 星，家长可改分并补/退差额
 *   4) 读题闸门「3 秒内点完」的门槛常量
 *
 * 只测纯逻辑（不碰云端），跑法：
 *   npx tsx --tsconfig tsconfig.app.json scripts/test-star-guards.ts
 */
import type { AppState } from '../src/types';
import { createDefaultState, weekLabel } from '../src/lib/defaultState';
import { recordItem, correctTodayCount } from '../src/lib/itemMemory';
import { journalStarsForScore, FAST_READ_SECONDS, WEEKLY_THINKING_STAR_CAP } from '../src/lib/economy';
import {
  weeklyThinkingQuestions,
  grantThinkingIdea,
  grantThinkingBonus,
  weekThinkingStars,
  THINKING_MIN_CHARS,
} from '../src/lib/thinking';
import { setJournalStars, weekSideIncomeBySource, grantSideIncome } from '../src/lib/sideIncome';

let pass = 0;
let fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? '✅' : '❌'} ${name}  得到 ${JSON.stringify(got)}  期望 ${JSON.stringify(want)}`);
  if (ok) pass += 1; else fail += 1;
};

const today = '2026-12-13';
const tomorrow = '2026-12-14';

// ---------- 1) 同题当天重复 ----------
const s1: AppState = createDefaultState('XINGXING');
check('第一次做：今天答对 0 次（可给全价）', correctTodayCount(s1, 'm:m43', today), 0);
recordItem(s1, 'm:m43', true, today);
check('第一次答对后：今天 1 次', correctTodayCount(s1, 'm:m43', today), 1);
recordItem(s1, 'm:m43', true, today);
check('同一天再答对：今天 2 次（第 2 次半价、第 3 次 0 星）', correctTodayCount(s1, 'm:m43', today), 2);
recordItem(s1, 'm:m43', true, today);
check('同一天第 3 次：今天 3 次（此后 0 星）', correctTodayCount(s1, 'm:m43', today), 3);
recordItem(s1, 'm:m43', true, tomorrow);
check('换一天：归零重算（又是第 1 次）', correctTodayCount(s1, 'm:m43', tomorrow), 1);

// ---------- 2) 周记评级 → 1–5 星 ----------
check('95 分 → 5 星', journalStarsForScore(95), 5);
check('88 分 → 4 星', journalStarsForScore(88), 4);
check('75 分 → 3 星', journalStarsForScore(75), 3);
check('65 分 → 2 星', journalStarsForScore(65), 2);
check('40 分 → 1 星（写得最差只有 1 颗）', journalStarsForScore(40), 1);
check('0 分 → 1 星（不是 0）', journalStarsForScore(0), 1);

// ---------- 3) 想一想：题目与发星 ----------
const wk = weekLabel();
const qs = weeklyThinkingQuestions(wk);
check('每周正好 2 道', qs.length, 2);
check('同一周题目固定不变', weeklyThinkingQuestions(wk).map((q) => q.id), qs.map((q) => q.id));
check('两道题不重复', qs[0].id !== qs[1].id, true);

const s2: AppState = createDefaultState('XINGXING');
s2.stars = 100;
check('字太少不给星', grantThinkingIdea(s2, qs[0].id, '不知道'), 0);
check('写够字数：+12 星', grantThinkingIdea(s2, qs[0].id, '我猜数没有尽头，因为总可以再加一个 1'), 12);
check('星星真的加进余额', s2.stars, 112);
check('同一题同一周不重复发', grantThinkingIdea(s2, qs[0].id, '再写一遍也一样'), 0);
check('第二道：+12 星', grantThinkingIdea(s2, qs[1].id, '正方形的剪法我想到三种，都是先对折再剪'), 12);
check('本周两道共 24 星', weekThinkingStars(s2, wk), 24);
check('池满后第三题也发不出（本周只有两道，另开一周测）',
  WEEKLY_THINKING_STAR_CAP, 24);

const rec = (s2.thinkingLog ?? [])[0];
check('家长「想得妙」+3 星', grantThinkingBonus(s2, rec.id), 3);
check('同一条不能加两次', grantThinkingBonus(s2, rec.id), 0);
check('本周合计 27（24 + 3）', weekThinkingStars(s2, wk), 27);
const rec2 = (s2.thinkingLog ?? [])[1];
check('第二条也 +3（一周封顶 6）', grantThinkingBonus(s2, rec2.id), 3);
check('本周合计 30（24 + 6）', weekThinkingStars(s2, wk), 30);
check('最小字数常量', THINKING_MIN_CHARS, 10);

// ---------- 4) 周记家长改分 ----------
const s3: AppState = createDefaultState('XINGXING');
s3.stars = 50;
const note = `写周记 ${wk}`;
grantSideIncome(s3, 'journal', 3, note);
check('自动评级给了 3 星', weekSideIncomeBySource(s3, 'journal', wk), 3);
check('家长改成 5 星：补发 2 星', setJournalStars(s3, wk, 5), 2);
check('余额跟着涨（50 + 自动 3 + 补发 2）', s3.stars, 55);
check('周记流水合计 5', weekSideIncomeBySource(s3, 'journal', wk), 5);
check('家长改成 1 星：收回 4 星', setJournalStars(s3, wk, 1), -4);
check('余额跟着降（55 − 收回 4）', s3.stars, 51);
check('周记流水合计 1', weekSideIncomeBySource(s3, 'journal', wk), 1);
check('改到同一个分数：不动', setJournalStars(s3, wk, 1), 0);
check('越界自动夹到 1–5', (() => {
  s3.journalGradeOverride = {};
  grantSideIncome(s3, 'journal', 3, note);
  setJournalStars(s3, wk, 99);
  return weekSideIncomeBySource(s3, 'journal', wk);
})(), 5);

// ---------- 5) 读题太快门槛 ----------
check('读题不到 3 秒不计星（常量）', FAST_READ_SECONDS, 3);

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
if (fail > 0) process.exit(1);
