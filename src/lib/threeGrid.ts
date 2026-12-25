import type { AppState, TalentScore } from '../types';

/**
 * 每日三格：今天做三件被安排好 + 一件自己选的事。
 *
 * 设计原则（来自产品口径）：
 *  - 强项格排第一：孩子打开的第一眼决定她今天来不来，第一格必须是「我能赢」。
 *  - 弱项格少而短：5 题，不许跳过；低于 75% 才算弱项，否则降级成「巩固」。
 *  - 自由格必须留出口：孩子要有一次不被安排的选择，否则三格立刻变牢笼。
 *  - 天赋雷达只影响**顺序**，不影响难度；真正的诊断来自答题记录。
 *
 * 纯函数，不写状态，方便单测。
 */

export type GridSubject = 'chinese' | 'reading' | 'english' | 'math';

export const GRID_SUBJECTS: GridSubject[] = ['chinese', 'reading', 'english', 'math'];

export const SUBJECT_LABEL: Record<GridSubject, string> = {
  chinese: '识字',
  reading: '阅读',
  english: '英语',
  math: '数学',
};

/** 三格点下去要去的页面（和 App.tsx 的 page 名称一致） */
export const SUBJECT_PAGE: Record<GridSubject, string> = {
  chinese: 'literacy',
  reading: 'reading',
  english: 'english',
  math: 'math',
};

/** 天赋雷达维度 → 学科权重。阅读借语文的「语言 + 记忆」，数学借「数学 + 逻辑」。 */
const TALENT_DIM: Record<GridSubject, (keyof TalentScore)[]> = {
  chinese: ['language', 'memory'],
  reading: ['language', 'memory'],
  english: ['english', 'memory'],
  math: ['math', 'logic'],
};

/**
 * 每天三格的题量（v3 起：10 + 6 + 6 = 22 题）。
 * 为什么是 22 题：一周 7 天都要做，按 2 星/题算 22 × 2 = 44 星/天，
 * 44 × 7 = 308，正好被周学习上限 300 卡住 —— 想拿满 300 就必须每天做满三格。
 * 原来 8 + 5 + 5 = 18 题只有 126 星/周，怎么坚持都够不到 300。
 */
export const STRONG_COUNT = 10;
export const WEAK_COUNT = 6;
export const FREE_COUNT = 6;

/** 少于这么多题，认为「没数据」，不参与排名 */
const MIN_SAMPLE = 5;
/** 低于这个正确率才算弱项 */
const WEAK_ACC_LINE = 0.75;
/** 统计窗口 */
const WINDOW_DAYS = 7;
/** 最近几天做过 → 新鲜度 0 */
const FRESH_DAYS = 3;

export interface SubjectStat {
  subject: GridSubject;
  /** 近 7 天答对 + 答错 */
  n: number;
  correct: number;
  /** 正确率 0–1；样本不足时为 null */
  acc: number | null;
  /** 最近一次做这科的日期 */
  lastDate: string | null;
}

export interface GridSlot {
  subject: GridSubject;
  count: number;
  /** 今天这科已经做了多少题 */
  done: number;
  /** 是否达标 */
  finished: boolean;
  /** 展示用正确率（0–100 整数），没有样本为 null */
  accPct: number | null;
}

export interface WeakSlot extends GridSlot {
  /** low-acc=正确率低；review=已经都不错，改成巩固/重讲 */
  reason: 'low-acc' | 'review';
}

export interface TodayGrid {
  strong: GridSlot;
  weak: WeakSlot;
  /** 自由格的候选（按天赋从高到低） */
  freeCandidates: GridSubject[];
  /** 孩子今天挑的那一格 */
  freeChosen: GridSubject | null;
  /** 挑完之后这一格的完成情况 */
  free: GridSlot | null;
  /** 三格全部达标 */
  allDone: boolean;
}

function shiftDate(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/** 近 N 天每个学科的对错统计 */
export function collectStats(state: AppState, today: string, days = WINDOW_DAYS): Record<GridSubject, SubjectStat> {
  const from = shiftDate(today, -(days - 1));
  const out = {} as Record<GridSubject, SubjectStat>;
  for (const s of GRID_SUBJECTS) {
    out[s] = { subject: s, n: 0, correct: 0, acc: null, lastDate: null };
  }

  for (const rec of state.answerRecords ?? []) {
    if (rec.date < from || rec.date > today) continue;
    const per = rec.bySubject;
    if (!per) continue;
    for (const s of GRID_SUBJECTS) {
      const cell = per[s];
      if (!cell) continue;
      const st = out[s];
      st.n += cell.correct + cell.wrong;
      st.correct += cell.correct;
      if (!st.lastDate || rec.date > st.lastDate) st.lastDate = rec.date;
    }
  }

  for (const s of GRID_SUBJECTS) {
    const st = out[s];
    st.acc = st.n >= MIN_SAMPLE ? st.correct / st.n : null;
  }
  return out;
}

/** 天赋雷达折算 0–1 */
function talentNorm(state: AppState, s: GridSubject): number {
  const t = state.talent;
  if (!t) return 0.5;
  const dims = TALENT_DIM[s];
  const sum = dims.reduce((acc, d) => acc + (Number(t[d]) || 0), 0);
  const avg = sum / dims.length; // 0–10
  return Math.max(0, Math.min(1, avg / 10));
}

/** 今天这科做了多少题 */
function doneToday(state: AppState, today: string, s: GridSubject): number {
  const rec = (state.answerRecords ?? []).find((r) => r.date === today);
  const cell = rec?.bySubject?.[s];
  return cell ? cell.correct + cell.wrong : 0;
}

function slotOf(state: AppState, today: string, stats: Record<GridSubject, SubjectStat>, s: GridSubject, count: number): GridSlot {
  const st = stats[s];
  const done = doneToday(state, today, s);
  return {
    subject: s,
    count,
    done,
    finished: done >= count,
    accPct: st.acc === null ? null : Math.round(st.acc * 100),
  };
}

/**
 * 算出今天的三格。
 * @param today YYYY-MM-DD（走 Asia/Shanghai，由调用方传 todayStr()）
 */
export function buildTodayGrid(state: AppState, today: string): TodayGrid {
  const stats = collectStats(state, today);
  const hasData = GRID_SUBJECTS.filter((s) => stats[s].acc !== null);

  // ---- ① 强项格：既要答得好，也要有新鲜度，还要是她的强项 ----
  const strongScore = (s: GridSubject) => {
    const st = stats[s];
    const accPart = st.acc === null ? 0.5 : st.acc;
    const fresh = !st.lastDate || st.lastDate < shiftDate(today, -(FRESH_DAYS - 1)) ? 1 : 0;
    return 0.55 * accPart + 0.25 * talentNorm(state, s) + 0.2 * fresh;
  };

  let strongSubject: GridSubject;
  if (hasData.length === 0) {
    // 新孩子：还没有任何答题数据，按天赋雷达最高那科先给个能赢的
    strongSubject = [...GRID_SUBJECTS].sort((a, b) => talentNorm(state, b) - talentNorm(state, a))[0];
  } else {
    strongSubject = [...GRID_SUBJECTS].sort((a, b) => strongScore(b) - strongScore(a))[0];
  }

  // ---- ② 弱项格：正确率最低的那科，且必须有样本 ----
  const weakPool = hasData.filter((s) => s !== strongSubject);
  let weakSubject: GridSubject;
  let weakReason: WeakSlot['reason'];

  if (weakPool.length === 0) {
    // 一科都没数据（或只有强项那科有），退到天赋雷达里较弱的一科来补
    const rest = GRID_SUBJECTS.filter((s) => s !== strongSubject);
    weakSubject = rest.sort((a, b) => talentNorm(state, a) - talentNorm(state, b))[0];
    weakReason = 'review';
  } else {
    weakSubject = weakPool.sort((a, b) => (stats[a].acc ?? 1) - (stats[b].acc ?? 1))[0];
    weakReason = (stats[weakSubject].acc ?? 0) < WEAK_ACC_LINE ? 'low-acc' : 'review';
  }

  // ---- ③ 自由格：剩下的科目，按天赋从高到低 ----
  const freeCandidates = GRID_SUBJECTS
    .filter((s) => s !== strongSubject && s !== weakSubject)
    .sort((a, b) => talentNorm(state, b) - talentNorm(state, a));

  const storedFree = state.todayGrid?.date === today ? state.todayGrid.free : undefined;
  const freeChosen = storedFree && freeCandidates.includes(storedFree) ? storedFree : null;

  const strong = slotOf(state, today, stats, strongSubject, STRONG_COUNT);
  const weak = { ...slotOf(state, today, stats, weakSubject, WEAK_COUNT), reason: weakReason } as WeakSlot;

  const freeDone = freeChosen ? slotOf(state, today, stats, freeChosen, FREE_COUNT) : null;

  return {
    strong,
    weak,
    freeCandidates,
    freeChosen,
    free: freeDone,
    allDone: strong.finished && weak.finished && !!freeDone?.finished,
  };
}

/** 已经在小星星待了多少天（含今天），用于「第 N 天」 */
export function dayNumber(state: AppState, today: string): number {
  if (!state.createdAt) return 1;
  const start = state.createdAt.slice(0, 10);
  const ms = new Date(`${today}T00:00:00Z`).getTime() - new Date(`${start}T00:00:00Z`).getTime();
  return Math.max(1, Math.floor(ms / 86400000) + 1);
}
