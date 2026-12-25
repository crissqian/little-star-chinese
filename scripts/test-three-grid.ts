/**
 * 每日三格 · 单元测试（纯函数，不连云端、不碰 UI）
 * 跑法：npx esbuild scripts/test-three-grid.ts --bundle --format=esm --outfile=/tmp/tg.mjs && node /tmp/tg.mjs
 */
import { buildTodayGrid, collectStats, dayNumber } from '../src/lib/threeGrid';

const TODAY = '2026-12-09';

function shift(dateStr: string, n: number) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

type Sub = 'chinese' | 'reading' | 'english' | 'math';

function state(opts: {
  talent?: Partial<Record<keyof any, number>>;
  records?: { date: string; bySubject: Partial<Record<Sub, { correct: number; wrong: number }>> }[];
  todayGrid?: { date: string; free?: Sub };
  createdAt?: string;
}) {
  return {
    talent: {
      language: 8, math: 6, english: 4, memory: 7, logic: 5, creativity: 6, music: 3, sports: 4,
      ...(opts.talent ?? {}),
    },
    answerRecords: (opts.records ?? []).map((r) => ({
      date: r.date, correct: 0, wrong: 0, starsEarned: 0, starsLost: 0, bySubject: r.bySubject,
    })),
    todayGrid: opts.todayGrid,
    createdAt: opts.createdAt ?? '2026-12-01T02:00:00Z',
  } as unknown as Parameters<typeof buildTodayGrid>[0];
}

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}`, extra ?? '');
  }
}

// ---- 用例 1：新孩子，一条记录都没有 ----
{
  const g = buildTodayGrid(state({}), TODAY);
  check('1.1 强项格按天赋取语文（language+memory 最高）', g.strong.subject === 'chinese', g.strong.subject);
  check('1.2 弱项格有理由且不是强项那科', g.weak.subject !== 'chinese' && g.weak.reason === 'review', g.weak);
  check('1.3 自由格候选 2 个', g.freeCandidates.length === 2, g.freeCandidates);
  check('1.4 未通关', g.allDone === false);
  check('1.5 没有样本时 accPct 为 null', g.strong.accPct === null);
}

// ---- 用例 2：数学做错 5 题 → 明天进弱项格 ----
{
  const g = buildTodayGrid(
    state({
      records: [{ date: shift(TODAY, -1), bySubject: { math: { correct: 3, wrong: 5 }, chinese: { correct: 9, wrong: 1 } } }],
    }),
    TODAY,
  );
  check('2.1 数学进弱项格', g.weak.subject === 'math', g.weak.subject);
  check('2.2 弱项理由是正确率低', g.weak.reason === 'low-acc', g.weak.reason);
  check('2.3 展示 38%', g.weak.accPct === 38, g.weak.accPct);
  check('2.4 强项格不是数学', g.strong.subject !== 'math', g.strong.subject);
}

// ---- 用例 3：全部都 ≥75% → 弱项降级为「巩固」 ----
{
  const g = buildTodayGrid(
    state({
      records: [{ date: shift(TODAY, -2), bySubject: { math: { correct: 8, wrong: 0 }, english: { correct: 7, wrong: 1 }, chinese: { correct: 9, wrong: 0 } } }],
    }),
    TODAY,
  );
  check('3.1 弱项降级为巩固', g.weak.reason === 'review', g.weak);
  check('3.2 弱项仍是正确率最低那科（英语 88%）', g.weak.subject === 'english' && g.weak.accPct === 88, g.weak);
}

// ---- 用例 4：今天做够了 → 完成 ----
{
  const g = buildTodayGrid(
    state({ records: [{ date: TODAY, bySubject: { chinese: { correct: 10, wrong: 0 }, math: { correct: 6, wrong: 1 } } }] }),
    TODAY,
  );
  check('4.1 强项格达标（今天做了 10 题）', g.strong.finished === true, g.strong);
  check('4.2 弱项格达标（数学 6 题）', g.weak.finished === true, g.weak);
  check('4.3 自由格还没挑，不算通关', g.allDone === false && g.free === null);
}

// ---- 用例 5：自由格挑了且做够 → 通关 ----
{
  const g = buildTodayGrid(
    state({
      records: [{ date: TODAY, bySubject: { chinese: { correct: 10, wrong: 0 }, math: { correct: 6, wrong: 1 }, english: { correct: 6, wrong: 0 } } }],
      todayGrid: { date: TODAY, free: 'english' },
    }),
    TODAY,
  );
  check('5.1 自由格选英语生效', g.freeChosen === 'english', g.freeChosen);
  check('5.2 三格全达标 → 通关', g.allDone === true);
}

// ---- 用例 6：昨天的自由格不延续到今天 ----
{
  const g = buildTodayGrid(state({ todayGrid: { date: shift(TODAY, -1), free: 'math' } }), TODAY);
  check('6.1 昨天的选择不算今天', g.freeChosen === null, g.freeChosen);
}

// ---- 用例 7：统计窗口只算近 7 天 ----
{
  const st = collectStats(
    state({
      records: [
        { date: shift(TODAY, -30), bySubject: { math: { correct: 0, wrong: 10 } } },
        { date: shift(TODAY, -1), bySubject: { math: { correct: 4, wrong: 1 } } },
      ],
    }),
    TODAY,
  );
  check('7.1 30 天前的旧账不拉低正确率', st.math.acc === 0.8, st.math.acc);
  check('7.2 样本数只算窗口内（5 题）', st.math.n === 5, st.math.n);
  check('7.3 没数据的科目 acc 为 null', st.reading.acc === null);
}

// ---- 用例 8：第 N 天 ----
{
  check('8.1 12-01 创建、12-09 是第 9 天', dayNumber(state({ createdAt: '2026-12-01T02:00:00Z' }), TODAY) === 9);
}

console.log(`\n结果：${pass} 通过，${fail} 失败`);
if (fail > 0) process.exit(1);
