import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';

/**
 * 从孩子账户里扣星（消费），返回是否扣成功。
 *
 * 必须在 updateState 的 updater 内部调用：
 *   updateState((s) => { if (!chargeStars(s, 2)) return; ... });
 *
 * 扣不动就直接返回 false，让调用方提示「星星不够」——
 * 不能扣成负数，也不能默默吞掉这次操作。
 */
export function chargeStars(s: AppState, cost: number): boolean {
  if (cost <= 0) return true;
  if (s.stars < cost) return false;
  s.stars -= cost;
  const today = todayStr();
  let rec = s.answerRecords.find((r) => r.date === today);
  if (!rec) {
    rec = { date: today, correct: 0, wrong: 0, starsEarned: 0, starsLost: 0 };
    s.answerRecords.push(rec);
  }
  rec.starsLost += cost;
  return true;
}
