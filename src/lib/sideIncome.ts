import type { AppState } from '@/types';
import { todayStr, weekLabel, genId } from '@/lib/defaultState';
import { WEEKLY_SIDE_STAR_CAP, WEEKLY_PARENT_STAR_CAP, type SideIncomeSource } from '@/lib/economy';

/* ==========================================================================
 * 副业收入记录（周记 / 花园 / 利息 / 家长奖励）
 *
 * 为什么用「流水 + 重算」而不是「计数器」：
 *   计数器最容易被删除操作绕过 —— 孩子删掉周记，计数器不回落，
 *   再写一次又 +5，一天能刷几十次。改成流水之后：
 *     可用额度 = 本周流水合计，删掉记录就等于没赚过，
 *     但也没法靠「删了重写」拿到更多 —— 因为重写又会新增流水。
 *   「每天只能提交一次」用按日期统计流水实现，删记录也绕不过。
 *
 * 注意：流水只记录「赚」，不记录「花」。花的钱走 redeemHistory 等。
 * ========================================================================== */

function sameWeek(dateStr: string, week: string): boolean {
  const d = dateStr.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  return weekLabel(new Date(`${d}T12:00:00Z`)) === week;
}

/** 本周各类副业收入合计（不含家长奖励，家长走独立的 100 星池） */
export function weekSideIncome(state: AppState, week = weekLabel()): number {
  const log = state.sideIncomeLog ?? [];
  return log
    .filter((r) => r.source !== 'parent' && sameWeek(r.date, week))
    .reduce((sum, r) => sum + r.amount, 0);
}

/** 本周家长奖励池已用多少 */
export function weekParentIncome(state: AppState, week = weekLabel()): number {
  const log = state.sideIncomeLog ?? [];
  return log
    .filter((r) => r.source === 'parent' && sameWeek(r.date, week))
    .reduce((sum, r) => sum + r.amount, 0);
}

/** 本周某个渠道已赚多少 */
export function weekSideIncomeBySource(
  state: AppState,
  source: SideIncomeSource,
  week = weekLabel(),
): number {
  const log = state.sideIncomeLog ?? [];
  return log
    .filter((r) => r.source === source && sameWeek(r.date, week))
    .reduce((sum, r) => sum + r.amount, 0);
}

/** 本周副业还剩多少额度 */
export function sideQuotaLeft(state: AppState, week = weekLabel()): number {
  return Math.max(0, WEEKLY_SIDE_STAR_CAP - weekSideIncome(state, week));
}

/**
 * 申请一笔副业收入，返回**实际**到账的星星数。
 *
 * 必须在 updateState 的 updater **内部**调用，例如：
 *   let got = 0;
 *   updateState((s) => { got = grantSideIncome(s, 'journal', 5, '写周记'); });
 *   showToast(`+${got}⭐`);
 *
 * 返回值可能小于 want —— 因为本周额度已经用完。界面必须如实显示，
 * 不能一律写「+5⭐」，那是骗孩子。
 */
export function grantSideIncome(
  s: AppState,
  source: SideIncomeSource,
  want: number,
  note: string,
  date = todayStr(),
): number {
  if (!Array.isArray(s.sideIncomeLog)) s.sideIncomeLog = [];
  if (want <= 0) return 0;

  const week = weekLabel(new Date(`${date}T12:00:00Z`));
  // 家长奖励单独一个 100 星池；其余（周记/花园/利息）共用副业 100 星池
  const cap = source === 'parent' ? WEEKLY_PARENT_STAR_CAP : WEEKLY_SIDE_STAR_CAP;
  const used = source === 'parent' ? weekParentIncome(s, week) : weekSideIncome(s, week);
  const got = Math.max(0, Math.min(want, cap - used));
  if (got <= 0) return 0;

  s.stars += got;
  s.sideIncomeLog.push({
    id: genId('side'),
    date,
    week,
    source,
    amount: got,
    note,
  });

  // 只保留最近 60 天，避免云端 payload 越来越大
  const cutoff = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
  if (s.sideIncomeLog.length > 200) {
    s.sideIncomeLog = s.sideIncomeLog.filter((r) => r.date >= cutoff).slice(-200);
  }
  return got;
}

/**
 * 周记家长改分（2026-12-13）：把当周周记的星星调到 stars（1–5），差额补发或退回。
 * 家长在家长中心改分后用这个，保证星星真的跟着评价走，而不是「完成即 5 星」。
 * 返回值 = 实际变动（正数补发、负数退回、0 未变）。
 */
export function setJournalStars(s: AppState, week: string, stars: number): number {
  const target = Math.max(1, Math.min(5, Math.round(stars)));
  const rows = (s.sideIncomeLog ?? []).filter((r) => r.source === 'journal' && r.note.includes(week));
  const prev = rows.reduce((sum, r) => sum + r.amount, 0);
  if (!s.journalGradeOverride) s.journalGradeOverride = {};
  s.journalGradeOverride[week] = target;

  const delta = target - prev;
  if (delta === 0) return 0;

  if (delta > 0) {
    return grantSideIncome(s, 'journal', delta, `写周记 ${week} 家长改分`);
  }
  // 退星：不能把余额扣成负数；同时记一条负流水，本周副业额度会跟着回退
  const give = Math.max(delta, -s.stars);
  if (give === 0) return 0;
  s.stars += give;
  if (!Array.isArray(s.sideIncomeLog)) s.sideIncomeLog = [];
  s.sideIncomeLog.push({
    id: genId('side'),
    date: todayStr(),
    week,
    source: 'journal',
    amount: give,
    note: `写周记 ${week} 家长改分`,
  });
  return give;
}

/** 今天某个渠道已经赚过几次（用于「每天一次」的限制） */
export function countSourceToday(s: AppState, source: SideIncomeSource, date = todayStr()): number {
  const log = s.sideIncomeLog ?? [];
  return log.filter((r) => r.source === source && r.date === date).length;
}

/**
 * 今天是否提交过周记。
 *
 * 只看 sideIncomeLog 是不够的 —— 孩子写完之后把正文清空再存，
 * 字数检查会挡住；但如果他直接删掉周记，流水会被 revokeJournalIncome
 * 一起撤掉，等于「今天没提交过」，又能白拿一次。
 * 所以这里再兜一层：最近一次提交（journalSubmittedDate）只要落在今天，
 * 就算今天已经写过了。
 *
 * 注意这个字段只记日期、不发星，删掉周记也不清 ——
 * 它就是「今天已经写过」这个事实本身。
 */
export function hasSubmittedJournalToday(s: AppState, date = todayStr()): boolean {
  if (countSourceToday(s, 'journal', date) > 0) return true;
  return s.journalSubmittedDate === date;
}

/**
 * 回滚某条周记带来的收入。
 * 孩子删掉周记时调用 —— 星星要一起退回去，否则「写了拿星、删了再写」
 * 就变成无限循环了。
 */
export function revokeJournalIncome(s: AppState, week: string): number {
  const log = s.sideIncomeLog ?? [];
  const rows = log.filter((r) => r.source === 'journal' && r.note.includes(week));
  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  if (total <= 0) return 0;
  s.sideIncomeLog = log.filter((r) => !(r.source === 'journal' && r.note.includes(week)));
  s.stars = Math.max(0, s.stars - total);
  return total;
}

/** 本周副业明细，给「奖励」页展示 */
export function sideIncomeBreakdown(state: AppState, week = weekLabel()) {
  const sources: SideIncomeSource[] = ['journal', 'garden', 'interest', 'parent'];
  const labels: Record<SideIncomeSource, string> = {
    journal: '写周记',
    garden: '花园收成',
    interest: '存款利息',
    parent: '家长奖励',
  };
  return sources.map((source) => ({
    source,
    label: labels[source],
    earned: weekSideIncomeBySource(state, source, week),
  }));
}
