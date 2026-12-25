import type { AppState } from '@/types';

/**
 * 温和学习节奏与每周休息护盾（Duolingo ABC 低挫败启发 + 小星星反焦虑护眼理念）
 *
 * 设计原则：
 * - 每周目标 ≥ 3 天活跃（与团队北极星一致），而不是强迫 7 天全勤。
 * - 每周自动提供 2 枚「温和休息护盾」：过去某天出去玩/休息了，不打击信心、不飘红惩罚。
 * - 纯函数，不写状态，不改动经济模型与云同步字段，100% 向下兼容。
 */

export const WEEKLY_REST_SHIELDS = 2;
export const WEEKLY_ACTIVE_GOAL = 3;

export type DayRhythmStatus = 'active' | 'shield' | 'today' | 'upcoming' | 'missed';

export interface WeekDayCell {
  date: string;
  label: string; // 一 二 三 四 五 六 日
  status: DayRhythmStatus;
}

export interface WeeklyRhythmSummary {
  days: WeekDayCell[];
  activeDaysThisWeek: number;
  shieldsUsed: number;
  shieldsRemaining: number;
  weeklyGoalReached: boolean;
  /** 温和连续学习天数（允许每周最多 2 天休息日不断档） */
  gentleStreak: number;
}

const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

function shiftDate(dateStr: string, deltaDays: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

/** 计算 dateStr 所在周的周一（YYYY-MM-DD，周一为一周第一天） */
export function getMondayOfWeek(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const jsDay = d.getUTCDay(); // 0=Sun .. 6=Sat
  const offsetToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  return shiftDate(dateStr, offsetToMonday);
}

/** 收集所有有真实学习记录（correct + wrong > 0）的日期集合 */
export function collectActiveDateSet(state: AppState): Set<string> {
  const set = new Set<string>();
  for (const rec of state.answerRecords ?? []) {
    if ((rec.correct || 0) + (rec.wrong || 0) > 0) {
      set.add(rec.date);
    }
  }
  return set;
}

/**
 * 计算本周温和节奏与休息护盾状态。
 * @param state AppState
 * @param today YYYY-MM-DD（Asia/Shanghai）
 */
export function computeWeeklyRhythm(state: AppState, today: string): WeeklyRhythmSummary {
  const activeSet = collectActiveDateSet(state);
  const monday = getMondayOfWeek(today);
  const createdDate = state.createdAt ? state.createdAt.slice(0, 10) : today;

  let shieldsUsed = 0;
  let activeDaysThisWeek = 0;
  const days: WeekDayCell[] = [];

  for (let i = 0; i < 7; i++) {
    const date = shiftDate(monday, i);
    const label = WEEKDAY_LABELS[i];
    const isActive = activeSet.has(date);

    if (isActive) {
      activeDaysThisWeek += 1;
      days.push({ date, label, status: 'active' });
    } else if (date === today) {
      days.push({ date, label, status: 'today' });
    } else if (date > today) {
      days.push({ date, label, status: 'upcoming' });
    } else if (date < createdDate) {
      // 建号前的日子不消耗护盾，温和留白
      days.push({ date, label, status: 'upcoming' });
    } else if (shieldsUsed < WEEKLY_REST_SHIELDS) {
      shieldsUsed += 1;
      days.push({ date, label, status: 'shield' });
    } else {
      days.push({ date, label, status: 'missed' });
    }
  }

  // 计算温和连续学习天数（往回最多看 28 天，每 7 天窗口允许最多 2 天休息日不中断）
  let gentleStreak = 0;
  let restAllowance = WEEKLY_REST_SHIELDS;
  // 如果今天还没学，从昨天开始算已有节奏；如果今天学了，从今天开始算
  const startOffset = activeSet.has(today) ? 0 : -1;
  for (let i = 0; i < 28; i++) {
    const d = shiftDate(today, startOffset - i);
    if (d < createdDate) break;
    if (activeSet.has(d)) {
      gentleStreak += 1;
    } else if (restAllowance > 0) {
      restAllowance -= 1;
    } else {
      break;
    }
  }

  return {
    days,
    activeDaysThisWeek,
    shieldsUsed,
    shieldsRemaining: Math.max(0, WEEKLY_REST_SHIELDS - shieldsUsed),
    weeklyGoalReached: activeDaysThisWeek >= WEEKLY_ACTIVE_GOAL,
    gentleStreak,
  };
}
