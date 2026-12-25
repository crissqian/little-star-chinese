import type { AppState } from '@/types';

/**
 * 周报数据计算 —— 纯函数，不依赖 DOM、不依赖 React。
 *
 * 口径说明（与 GrowthChart.tsx 保持一致，不另立标准）：
 *  · 「已掌握」= itemLog 中 streak >= 2 且 sdays >= 2（连对 2 次且横跨 2 个不同日子）
 *  · 「正确率」= 本周 correct 之和 ÷ (correct + wrong) 之和，四舍五入到整数
 *  · 「本周」= 周一 00:00 至周日 23:59（本地时区），按 YYYY-MM-DD 字符串比较
 *  · 「连续天数」= 从今天往前逐日回溯，遇到没有答题记录的一天即停止；
 *    今天尚未答题时从昨天起算（避免早上打开就显示「断了」）
 */

export type SubjectKey = 'chinese' | 'reading' | 'english' | 'math';

export const SUBJECT_META: { key: SubjectKey; label: string; color: string }[] = [
  { key: 'chinese', label: '识字', color: '#F59E0B' },
  { key: 'reading', label: '阅读', color: '#10B981' },
  { key: 'english', label: '英语', color: '#6366F1' },
  { key: 'math', label: '数学', color: '#EC4899' },
];

export interface SubjectWeekStat {
  key: SubjectKey;
  label: string;
  color: string;
  correct: number;
  total: number;
  acc: number;
}

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  weekText: string;
  activeDays: number;
  totalAnswered: number;
  accuracy: number;
  prevAccuracy: number | null;
  accuracyDelta: number | null;
  newMastered: number;
  totalMastered: number;
  streak: number;
  subjects: SubjectWeekStat[];
  headline: string;
  detail: string;
}

/* ---------- 日期工具 ---------- */

function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function addDays(s: string, n: number): string {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

/** 返回该日期所在周的周一（YYYY-MM-DD） */
export function startOfWeek(s: string): string {
  const d = parseYmd(s);
  const dow = d.getDay(); // 0=周日
  const back = dow === 0 ? 6 : dow - 1;
  d.setDate(d.getDate() - back);
  return ymd(d);
}

function mdText(s: string): string {
  const d = parseYmd(s);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

/* ---------- 主计算 ---------- */

export function buildWeeklyReport(state: AppState, now: Date = new Date()): WeeklyReport {
  const today = ymd(now);
  const weekStart = startOfWeek(today);
  const weekEnd = addDays(weekStart, 6);

  const inWeek = (d: string) => d >= weekStart && d <= weekEnd;

  const records = (state.answerRecords ?? []).filter((r) => r.correct + r.wrong > 0);
  const weekRecords = records.filter((r) => inWeek(r.date));

  const sum = (arr: typeof records) => {
    const c = arr.reduce((s, r) => s + r.correct, 0);
    const w = arr.reduce((s, r) => s + r.wrong, 0);
    return { c, w, t: c + w };
  };

  const wk = sum(weekRecords);
  const accuracy = wk.t > 0 ? Math.round((wk.c / wk.t) * 100) : 0;

  // 上周同期（同一周序号的前 7 天），用于算正确率变化
  const prevStart = addDays(weekStart, -7);
  const prevEnd = addDays(weekStart, -1);
  const prevRecords = records.filter((r) => r.date >= prevStart && r.date <= prevEnd);
  const pv = sum(prevRecords);
  const prevAccuracy = pv.t > 0 ? Math.round((pv.c / pv.t) * 100) : null;
  const accuracyDelta = prevAccuracy !== null && wk.t > 0 ? accuracy - prevAccuracy : null;

  // 连续天数
  const dateSet = new Set(records.map((r) => r.date));
  let cursor = dateSet.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (dateSet.has(cursor) && streak < 400) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  // 掌握度
  const itemLog = state.itemLog ?? {};
  const masteredEntries = Object.values(itemLog).filter(
    (m) => m.streak >= 2 && (m.sdays ?? 1) >= 2,
  );
  const totalMastered = masteredEntries.length;
  // 本周新掌握：看「第一次达标日」是否落在本周，而不是「最后一次作答日」。
  // 用 last 会把重做的旧题算成新掌握，数字会虚高。
  const newMastered = masteredEntries.filter((m) => !!m.maAt && inWeek(m.maAt)).length;

  // 四科本周表现
  const subjects: SubjectWeekStat[] = SUBJECT_META.map((meta) => {
    let correct = 0;
    let total = 0;
    for (const r of weekRecords) {
      const cell = r.bySubject?.[meta.key];
      if (cell) {
        correct += cell.correct;
        total += cell.correct + cell.wrong;
      }
    }
    return {
      ...meta,
      correct,
      total,
      acc: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
  });

  const { headline, detail } = buildCopy({
    activeDays: weekRecords.length,
    totalAnswered: wk.t,
    accuracy,
    accuracyDelta,
    newMastered,
    streak,
  });

  return {
    weekStart,
    weekEnd,
    weekText: `${mdText(weekStart)} – ${mdText(weekEnd)}`,
    activeDays: weekRecords.length,
    totalAnswered: wk.t,
    accuracy,
    prevAccuracy,
    accuracyDelta,
    newMastered,
    totalMastered,
    streak,
    subjects,
    headline,
    detail,
  };
}

/**
 * 文案生成：只陈述数据事实，不用「真棒 / 太厉害了」这类空评价。
 * 按优先级取最值得说的一件事当主标题，其余作为副标题。
 */
function buildCopy(p: {
  activeDays: number;
  totalAnswered: number;
  accuracy: number;
  accuracyDelta: number | null;
  newMastered: number;
  streak: number;
}): { headline: string; detail: string } {
  const parts: string[] = [];

  if (p.totalAnswered === 0) {
    return {
      headline: '本周还没有学习记录',
      detail: '打开小星星学习岛，从今天的三个格子开始。',
    };
  }

  if (p.streak >= 5) {
    parts.push(`已连续学习 ${p.streak} 天`);
  } else if (p.activeDays >= 4) {
    parts.push(`本周学习了 ${p.activeDays} 天`);
  }

  if (p.accuracyDelta !== null && Math.abs(p.accuracyDelta) >= 3) {
    parts.push(
      p.accuracyDelta > 0
        ? `正确率比上周高 ${p.accuracyDelta} 个百分点`
        : `正确率比上周低 ${Math.abs(p.accuracyDelta)} 个百分点`,
    );
  }

  if (p.newMastered > 0) {
    parts.push(`新掌握 ${p.newMastered} 道题`);
  }

  if (parts.length === 0) {
    parts.push(`本周答了 ${p.totalAnswered} 道题，正确率 ${p.accuracy}%`);
  }

  const headline = parts[0];
  const detail = parts.length > 1 ? parts.slice(1).join('，') + '。' : '';
  return { headline, detail };
}
