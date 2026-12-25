import {
  planAnswer,
  WEEKLY_LEARNING_STAR_CAP,
  DAILY_LEARNING_STAR_CAP,
  DAILY_SUBJECT_STAR_CAPS,
  STAR_VALUE_MAIN,
  STAR_VALUE_QUICK,
  QUICK_DAILY_PAID,
  WEEKLY_PET_COST,
  PET_DAILY_COST_PER_PET,
  FEED_STAR_COST,
  VET_STAR_COST,
  WEEKLY_SIDE_STAR_CAP,
  WEEKLY_PARENT_STAR_CAP,
  WEEKLY_TOTAL_STAR_CAP,
  WEEKLY_CONJECTURE_STAR_CAP,
  CONJECTURE_STAR_REWARD,
  CONJECTURE_PER_WEEK,
  WEEKLY_THINKING_STAR_CAP,
} from '../src/lib/economy';

type S = 'chinese' | 'reading' | 'english' | 'math';

/** 用纯函数模拟一天：返回当天拿到的星、各科明细 */
function simulateDay(plan: { subject: S; count: number; quick?: boolean }[], weekStars = 0) {
  const subjStars: Record<string, number> = {};
  const slow: Record<string, number> = {};
  let quickPaid = 0;
  let day = 0;
  const log: Record<string, number> = {};
  for (const item of plan) {
    for (let i = 0; i < item.count; i += 1) {
      const got = Math.min(
        item.quick ? STAR_VALUE_QUICK : STAR_VALUE_MAIN,
        planAnswer({
          subject: item.subject,
          quick: item.quick,
          slowCorrectBefore: slow[item.subject] ?? 0,
          quickPaidToday: quickPaid,
          subjectStarsToday: subjStars[item.subject] ?? 0,
          dayStarsToday: day,
          weekStars: weekStars + day,
        }),
      );
      if (item.quick) {
        if (got > 0) quickPaid += 1;
      } else {
        slow[item.subject] = (slow[item.subject] ?? 0) + 1;
      }
      subjStars[item.subject] = (subjStars[item.subject] ?? 0) + got;
      day += got;
      log[item.subject] = (log[item.subject] ?? 0) + got;
    }
  }
  return { day, bySubject: log };
}

let pass = 0;
let fail = 0;
const check = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) pass += 1; else fail += 1;
  console.log(`${ok ? '✅' : '❌'} ${name}  得到 ${JSON.stringify(got)}  期望 ${JSON.stringify(want)}`);
};

// 1. 每日三格 22 题（强项 10 + 弱项 6 + 自由 6，分三科）
const day1 = simulateDay([
  { subject: 'chinese', count: 10 },
  { subject: 'math', count: 6 },
  { subject: 'english', count: 6 },
]);
check('三格 22 题一天 = 44 星', day1.day, 44);
check('分科明细 20/12/12', day1.bySubject, { chinese: 20, math: 12, english: 12 });

// 2. 一天狂做单科 20 题：第 13 题起 1 星，第 27 题起 0 星
const day2 = simulateDay([{ subject: 'math', count: 20 }]);
check('单科 20 题给 32 星（12 题×2 + 8 题×1，未撞科额 40）', day2.bySubject.math, 32);

// 3. 四科各做 12 题（想一天刷满）→ 日额 70 封顶
const day3 = simulateDay([
  { subject: 'chinese', count: 12 },
  { subject: 'reading', count: 12 },
  { subject: 'english', count: 12 },
  { subject: 'math', count: 12 },
]);
check('一天四科狂刷被日额卡在 70', day3.day, DAILY_LEARNING_STAR_CAP);

// 4. 口算热身：每天前 8 题给星，第 9 题起 0
const day4 = simulateDay([{ subject: 'math', count: 10, quick: true }]);
check('口算 10 题只给 8 星', day4.bySubject.math, QUICK_DAILY_PAID * STAR_VALUE_QUICK);

// 5. 口算不占主科目降价名额：先 10 题口算，再做 8 道应用题 → 应用题仍是 2 星/题
const day5 = simulateDay([
  { subject: 'math', count: 10, quick: true },
  { subject: 'math', count: 8 },
]);
check('口算 8 + 应用题 8×2 = 24（数学科额 40 够用）', day5.bySubject.math, 24);

// 6. 一周 7 天各 44 星 = 308，仍在周上限 420 内
let week = 0;
for (let d = 0; d < 7; d += 1) {
  week += simulateDay([
    { subject: 'chinese', count: 10 },
    { subject: 'math', count: 6 },
    { subject: 'english', count: 6 },
  ], week).day;
}
check('一周每天做满三格 = 308（未被周额截断）', week, 308);

// 7. 一周每天拉满 70 → 会撞周上限 420
let week2 = 0;
for (let d = 0; d < 7; d += 1) {
  week2 += simulateDay([
    { subject: 'chinese', count: 12 },
    { subject: 'reading', count: 12 },
    { subject: 'english', count: 12 },
    { subject: 'math', count: 12 },
  ], week2).day;
}
check('每天拉满也只能拿 420（周封顶）', week2, WEEKLY_LEARNING_STAR_CAP);

// 8. 收入总账：五个池加起来 = 665（644 之上加「每日猜想」21 星）
check('一周硬顶 665 = 学习 420 + 副业 100 + 家长 100 + 想一想 24 + 每日猜想 21',
  WEEKLY_LEARNING_STAR_CAP + WEEKLY_SIDE_STAR_CAP + WEEKLY_PARENT_STAR_CAP
    + WEEKLY_THINKING_STAR_CAP + WEEKLY_CONJECTURE_STAR_CAP,
  WEEKLY_TOTAL_STAR_CAP);
check('每日猜想池 = 3 ⭐ × 每天 1 次（7 天）', WEEKLY_CONJECTURE_STAR_CAP, CONJECTURE_STAR_REWARD * CONJECTURE_PER_WEEK);

// 9. 宠物开销：两只猫一周
check('每只猫每天 12 星', PET_DAILY_COST_PER_PET, 12);
check('两只猫一周固定 182 星', WEEKLY_PET_COST, 182);

// 10. 花费账本：一周收入 500 − 宠物 182 = 净存 318（没算商城/看病）
check('周净存 500-182', 500 - WEEKLY_PET_COST, 318);

// 11. 看病一次约等于 8 次喂食
check('看病 25 星', VET_STAR_COST, 25);
check('喂食 3 星', FEED_STAR_COST, 3);

// 12. 分科日额 40
check('每科日额 40', DAILY_SUBJECT_STAR_CAPS.chinese, 40);

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
if (fail > 0) process.exit(1);
