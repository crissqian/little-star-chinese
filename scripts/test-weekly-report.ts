/**
 * 周报口径校验：周界、正确率、新掌握、连续天数、文案优先级。
 * 跑法：npx tsx --tsconfig tsconfig.app.json scripts/test-weekly-report.ts
 */
import { buildWeeklyReport, startOfWeek } from '../src/lib/weeklyReport';
import type { AppState } from '../src/types';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, extra = '') => {
  console.log(`${ok ? '✅' : '❌'} ${name}${extra ? `  ${extra}` : ''}`);
  if (ok) pass += 1; else fail += 1;
};

const rec = (date: string, correct: number, wrong: number) => ({ date, correct, wrong, starsEarned: 0, starsLost: 0 });
const fake = (o: Partial<AppState>) => ({ childName: '麦麦', ...o }) as unknown as AppState;

// 1. 周界：周日算上一周的末尾，周一才是起点
check('2026-12-13（周日）所在周的周一是 12-07', startOfWeek('2026-12-13') === '2026-12-07', startOfWeek('2026-12-13'));
check('周一自己就是周起点', startOfWeek('2026-12-07') === '2026-12-07');
check('跨月也正确：2026-01-01 周四 → 2025-12-29', startOfWeek('2026-01-01') === '2025-12-29', startOfWeek('2026-01-01'));

// 2. 正确率：只算子真实作答过的记录
const r = buildWeeklyReport(
  fake({ answerRecords: [rec('2026-12-08', 7, 3), rec('2026-12-09', 9, 1)] as never }),
  new Date(2026, 11, 13),
);
check('正确率 16/20 = 80%', r.accuracy === 80, `得到 ${r.accuracy}`);
check('本周答题 20 道', r.totalAnswered === 20, `得到 ${r.totalAnswered}`);
check('活跃 2 天', r.activeDays === 2, `得到 ${r.activeDays}`);
check('周文本格式', r.weekText === '12月7日 – 12月13日', r.weekText);

// 3. 新掌握：只看第一次达标日（maAt），重做旧题不算新的
const log = {
  a: { c: 3, w: 0, streak: 3, sdays: 3, last: '2026-12-12', maAt: '2026-12-10' }, // 本周内达标
  b: { c: 5, w: 0, streak: 5, sdays: 5, last: '2026-12-12', maAt: '2026-11-20' }, // 早就掌握，这周重做
  c: { c: 2, w: 0, streak: 2, sdays: 2, last: '2026-12-12' },                   // 旧数据没有 maAt
};
const r2 = buildWeeklyReport(fake({ itemLog: log as never, answerRecords: [rec('2026-12-12', 9, 1)] as never }), new Date(2026, 11, 13));
check('新掌握只数 maAt 在本周的题（1 道）', r2.newMastered === 1, `得到 ${r2.newMastered}`);
check('已掌握总数 3 道', r2.totalMastered === 3, `得到 ${r2.totalMastered}`);

// 4. 连续天数：今天没答就从昨天往前算；中间断了就停
const streak = buildWeeklyReport(
  fake({ answerRecords: [rec('2026-12-07', 5, 0), rec('2026-12-11', 5, 0), rec('2026-12-12', 5, 0)] as never }),
  new Date(2026, 11, 13), // 今天 12-13 没答 → 从 12-12 起算
);
check('断档后连续 2 天（12-12、12-11）', streak.streak === 2, `得到 ${streak.streak}`);

const streakToday = buildWeeklyReport(
  fake({ answerRecords: [rec('2026-12-11', 1, 0), rec('2026-12-12', 1, 0), rec('2026-12-13', 1, 0)] as never }),
  new Date(2026, 11, 13),
);
check('今天答了 → 连续 3 天', streakToday.streak === 3, `得到 ${streakToday.streak}`);

// 5. 文案优先级：连续 ≥5 天优先当主标题
const long = buildWeeklyReport(
  fake({ answerRecords: ['12-08', '12-09', '12-10', '12-11', '12-12', '12-13'].map((d) => rec(`2026-${d}`, 5, 0)) as never }),
  new Date(2026, 11, 13),
);
check('连续 6 天 → 主标题「已连续学习 6 天」', long.headline === '已连续学习 6 天', long.headline);

// 6. 空周
const empty = buildWeeklyReport(fake({ answerRecords: [] as never }), new Date(2026, 11, 13));
check('本周无记录时如实写「还没有学习记录」', empty.headline === '本周还没有学习记录', empty.headline);
check('四科没样本时显示 0 分而不是 100 分', empty.subjects.every((s) => s.acc === 0));

console.log(`\n通过 ${pass} 项，失败 ${fail} 项`);
if (fail > 0) process.exit(1);
