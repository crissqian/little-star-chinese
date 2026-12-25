/**
 * 每道题的「记忆」——解决「她总在重复做自己会做的题」。
 *
 * 为什么要单独一层：
 *   原来四个入口都是从题库里随机抽，程序根本不知道「这道题她做没做过」，
 *   于是 42 道应用题、26 篇阅读抽两三天必然重复，
 *   她自然一直在做已经会的那批，会的更会、不会的永远碰不到。
 *
 * 判定口径（和「做过 ≠ 学会」对齐）：
 *   新题      —— 一次没做过
 *   做错过    —— 上次做错了，要尽快再来一遍
 *   练习中    —— 对过 1 次，还没到「隔天还会」
 *   已掌握    —— 连对 ≥2 次，且最后一次不是今天（隔天又对上了才算数）
 *
 * 出题优先级：新 → 做错过 → 练习中 → 已掌握但过了 7 天（当复习）→ 已掌握且刚做过
 * 钱包那侧配套：已掌握的题重新出现时只给 1 星（复习价），刷熟题没收益。
 */
import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { getState } from '@/lib/syncEngine';

/** 连对几次算掌握 */
export const MASTER_STREAK = 2;
/** 必须隔一天再对，才算真的会了（当天连点两次不算） */
export const MASTER_GAP_DAYS = 1;
/** 已掌握的题，隔多少天以后可以当复习题再出现 */
export const REVIEW_GAP_DAYS = 7;
/** 记录上限，防止云端 payload 越滚越大 */
const MAX_ITEM_LOG = 3000;

export type Mastery = 'new' | 'wrong' | 'learning' | 'mastered';

function dayDiff(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.round((b - a) / 86400000);
}

/** 记一次作答。必须在 updateState 的 updater 内部调用。 */
export function recordItem(s: AppState, id: string, correct: boolean, today = todayStr()): void {
  if (!id) return;
  const log = s.itemLog ?? (s.itemLog = {});
  const cur = log[id] ?? { c: 0, w: 0, streak: 0, last: today, sdays: 0 };
  const isNewDay = cur.last !== today;
  // 换了一天，「今天答对过几次」归零 —— 防套利只按自然日算
  if (isNewDay) cur.ct = 0;
  if (correct) {
    cur.c += 1;
    cur.ct = (cur.ct ?? 0) + 1;
    cur.streak += 1;
    // 换了一天还答对，这一串连对才算「跨天」——同一天点两次不加
    cur.sdays = isNewDay ? (cur.sdays ?? 0) + 1 : Math.max(1, cur.sdays ?? 1);
  } else {
    cur.w += 1;
    cur.streak = 0;
    cur.sdays = 0;
  }
  cur.last = today;

  // 「本周新掌握」要能答出「哪天第一次达标」。
  // 只按 last 判断的话，她把三个月前掌握的题重做一遍，就会被算成本周新掌握 —— 家长报告就成了假账。
  const masteredNow = cur.streak >= 2 && (cur.sdays ?? 1) >= 2;
  if (masteredNow && !cur.maAt) cur.maAt = today;
  if (!correct) delete cur.maAt; // 连对断了，掌握失效；以后再达标算一次新的
  log[id] = cur;

  // 只留最近的记录：超量时按最后作答日期丢弃最老的
  const keys = Object.keys(log);
  if (keys.length > MAX_ITEM_LOG) {
    keys
      .sort((a, b) => (log[a].last < log[b].last ? -1 : 1))
      .slice(0, keys.length - MAX_ITEM_LOG)
      .forEach((k) => { delete log[k]; });
  }
}

export function masteryOf(state: AppState | null, id: string): Mastery {
  const entry = state?.itemLog?.[id];
  if (!entry) return 'new';
  if (entry.streak >= MASTER_STREAK && (entry.sdays ?? 1) >= MASTER_GAP_DAYS + 1) return 'mastered';
  if (entry.streak > 0) return 'learning';
  return 'wrong';
}

/**
 * 这道题「今天」已经答对过几次（0 = 今天还没答对过）。
 * 防套利用：第 1 次全价、第 2 次半价、第 3 次起 0 星。
 */
export function correctTodayCount(state: AppState | null, id: string, today = todayStr()): number {
  const entry = state?.itemLog?.[id];
  if (!entry || entry.last !== today) return 0;
  return entry.ct ?? 0;
}

/** 出题优先级，小的先出 */
export function priorityOf(state: AppState | null, id: string, today: string): number {
  const entry = state?.itemLog?.[id];
  if (!entry) return 0;
  const mastery = masteryOf(state, id);
  if (mastery === 'wrong') return 1;
  if (mastery === 'learning') return 2;
  if (mastery === 'mastered') {
    return dayDiff(entry.last, today) >= REVIEW_GAP_DAYS ? 3 : 4;
  }
  return 2;
}

function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 从题库里挑 `count` 道「最该做」的题。
 * 先打乱再按优先级稳定排序 —— 同一优先级内部是随机的，不会每次都是那几道。
 */
export function pickByPriority<T>(
  pool: T[],
  getId: (item: T) => string,
  count: number,
  today = todayStr(),
): T[] {
  return pickByPriorityIn(getState() ?? null, pool, getId, count, today);
}

/** 纯函数版本，便于单测（不依赖当前运行时状态） */
export function pickByPriorityIn<T>(
  state: AppState | null,
  pool: T[],
  getId: (item: T) => string,
  count: number,
  today = todayStr(),
): T[] {
  const shuffled = shuffle(pool);
  return shuffled
    .map((item) => ({ item, p: priorityOf(state ?? null, getId(item), today) }))
    .sort((a, b) => a.p - b.p)
    .slice(0, count)
    .map((x) => x.item);
}
