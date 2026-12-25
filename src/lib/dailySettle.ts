import type { AppState, Pet } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { INTEREST_PERIOD_DAYS, INTEREST_RATE_PER_PERIOD } from '@/lib/economy';
import { grantSideIncome } from '@/lib/sideIncome';

const DAY_MS = 24 * 60 * 60 * 1000;
/** 最长补算天数：孩子长时间不打开也不会一次算爆 */
const MAX_CATCHUP_DAYS = 30;

export { INTEREST_PERIOD_DAYS };

/** 取 ISO 字符串的日期部分（fixedDepositDate 是完整 ISO，可能是 "2026-12-03T05:22:56.210Z"） */
function dayPart(v: string): string {
  return v.slice(0, 10);
}

function daysBetween(fromDay: string, toDay: string): number {
  const a = new Date(`${dayPart(fromDay)}T00:00:00`).getTime();
  const b = new Date(`${dayPart(toDay)}T00:00:00`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / DAY_MS);
}

/**
 * 按天结算：宠物随天数变饿/变渴/变脏/变不开心，定期存款满 30 天结一次 5%。
 * 返回 true 表示状态有改动，需要写回云端。
 * 幂等：同一天重复调用不会重复扣减。
 */
export function settleDaily(s: AppState): boolean {
  const today = todayStr();
  let changed = false;

  // ---------- 宠物每日消耗 ----------
  if (!s.lastPetTick) {
    // 首次启用：只记下今天作为起点，当天不扣，免得孩子一升级就看到宠物挨饿
    s.lastPetTick = today;
    changed = true;
  }

  let days = daysBetween(s.lastPetTick, today);
  if (days > MAX_CATCHUP_DAYS) days = MAX_CATCHUP_DAYS;

  if (days > 0) {
    for (const p of s.pets) {
      const dressed = !!p.accessories?.clothes;
      for (let i = 0; i < days; i += 1) {
        // 每天掉的状态：按「大约 3 天必须喂一次」的节奏设计
        // 每天 +18，快捷喂食一次 −10、猫粮 −30；两天不喂就进扣健康的区间
        p.hunger = Math.min(100, p.hunger + 18);
        p.thirst = Math.min(100, p.thirst + 15);
        p.cleanliness = Math.max(0, p.cleanliness - 12);
        // 没给宠物穿衣服，快乐掉得更快（提醒「该添衣服了」）
        p.happiness = Math.max(0, p.happiness - (dressed ? 4 : 10));
        if (p.hunger >= 90) p.health = Math.max(0, p.health - 6);
        if (p.thirst >= 90) p.health = Math.max(0, p.health - 6);
        if (p.cleanliness < 25) p.health = Math.max(0, p.health - 4);
      }

      if (p.health < 30 && !p.isSick) {
        p.isSick = true;
        p.sicknessReason =
          p.hunger >= 90 ? '饿坏了' : p.thirst >= 90 ? '渴坏了' : p.cleanliness < 25 ? '太脏了' : '身体虚弱';
      } else if (p.isSick && p.health >= 60) {
        p.isSick = false;
        p.sicknessReason = undefined;
      }
    }
    s.lastPetTick = today;
    changed = true;
  }

  // ---------- 定期存款结息 ----------
  //
  // 利息以前是「直接加进定期本金」，等于凭空生星星、不受任何上限约束。
  // 现在改成：利息进「副业」额度池（每周 100 星的一部分），
  // 而且本金只在结息时才增长 —— 提前支取不会把利息一起拿走。
  if (s.bank.fixed > 0) {
    const base = s.bank.lastInterestDate ?? s.bank.fixedDepositDate;
    if (base) {
      const d = daysBetween(base, today);
      if (d >= INTEREST_PERIOD_DAYS) {
        const cycles = Math.min(Math.floor(d / INTEREST_PERIOD_DAYS), 12);
        let paidCycles = 0;
        for (let i = 0; i < cycles; i += 1) {
          const interest = Math.floor(s.bank.fixed * INTEREST_RATE_PER_PERIOD);
          if (interest <= 0) break;
          const got = grantSideIncome(s, 'interest', interest, `第 ${i + 1} 期利息`, today);
          if (got <= 0) break; // 本周副业额度用完：不推进计息日，等下周期额度释放再结
          if (got < interest) {
            // 只到账一部分：这一期算结过，剩余额度不再追讨，避免重复计息
            paidCycles += 1;
            break;
          }
          paidCycles += 1;
        }
        if (paidCycles > 0) {
          // 计息日只往前推进「真正结过的期数」，不能一有锁就跳到今天，
          // 否则没到账的那几期利息会凭空蒸发（2026-12-12 修正）
          const baseMs = new Date(`${base.slice(0, 10)}T00:00:00Z`).getTime();
          s.bank.lastInterestDate = new Date(
            baseMs + paidCycles * INTEREST_PERIOD_DAYS * 86400000,
          ).toISOString();
          changed = true;
        }
      }
    }
  }

  return changed;
}

/** 距离下次结息还有几天 */
export function nextInterestInDays(s: AppState): number {
  if (s.bank.fixed <= 0) return INTEREST_PERIOD_DAYS;
  const base = s.bank.lastInterestDate ?? s.bank.fixedDepositDate;
  if (!base) return INTEREST_PERIOD_DAYS;
  return Math.max(0, INTEREST_PERIOD_DAYS - daysBetween(base, todayStr()));
}

/** 本次结息预计能拿到的星星（按当前定期本金算，未扣除本周副业额度） */
export function nextInterestAmount(s: AppState): number {
  if (s.bank.fixed <= 0) return 0;
  return Math.floor(s.bank.fixed * INTEREST_RATE_PER_PERIOD);
}

/** 宠物身上「今天该做什么」的提醒 */
export function petHints(p: Pet): string[] {
  const hints: string[] = [];
  if (p.hunger >= 60) hints.push('该喂饭了');
  if (p.thirst >= 60) hints.push('该喝水了');
  if (p.cleanliness < 50) hints.push('该洗澡了');
  if (!p.accessories?.clothes) hints.push('天冷了，该添衣服');
  if (p.happiness < 40) hints.push('有点不开心，陪它玩一会儿');
  return hints;
}
