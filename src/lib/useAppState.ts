import { useEffect, useState, useCallback, useRef } from 'react';
import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { weekLabel } from '@/lib/defaultState';
import { subscribeState, initState, getStoredFamilyCode, setConflictHandler, updateState, peekLocalCache, pullFromCloud } from '@/lib/syncEngine';
import { settleDaily } from '@/lib/dailySettle';
import { recordItem, correctTodayCount, masteryOf } from '@/lib/itemMemory';

import { isValidFamilyCode } from '@/lib/supabaseClient';
import {
  DAILY_SUBJECT_STAR_CAPS as SUBJECT_CAPS,
  DAILY_LEARNING_STAR_CAP,
  REPEAT_SAME_DAY_STAR,
  STAR_VALUE_REVIEW,
  CONJECTURE_PER_WEEK,
  CONJECTURE_STAR_REWARD,
  planAnswer,
} from '@/lib/economy';
import { genId } from '@/lib/defaultState';

export function useAppState(): [AppState | null, (updater: (s: AppState) => void) => void, boolean, () => void] {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [initTick, setInitTick] = useState(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const code = getStoredFamilyCode();

    if (!isValidFamilyCode(code)) {
      setLoading(false);
      return;
    }

    // 本机已有缓存就先用缓存秒开，云端结果到了再覆盖，
    // 这样断网/弱网时小朋友点开 App 不会一直卡在「加载中」。
    const cached = peekLocalCache();
    if (cached) {
      setState(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    // Subscribe to sync engine state changes
    const unsub = subscribeState((s) => {
      if (mountedRef.current) {
        setState(s);
        setLoading(false);
      }
    });

    // Init from cloud
    initState(code).then((s) => {
      if (mountedRef.current) {
        setState(s);
        setLoading(false);
      }
      // 按天结算：宠物会变饿变渴变脏、定期存款满 30 天结息。
      // 先在副本上试算，确实有变化才写回云端，避免每次打开都推 rev。
      try {
        const probe = JSON.parse(JSON.stringify(s)) as AppState;
        if (settleDaily(probe)) {
          updateState((draft) => { settleDaily(draft); });
        }
      } catch { /* 结算失败不影响正常使用 */ }
    }).catch(() => {
      if (mountedRef.current) {
        setLoading(false);
      }
    });

    // 回到前台/重新可见时补拉一次云端，避免页面开着不动一直显示旧数字
    let lastPull = Date.now();
    const pull = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastPull < 20000) return;
      lastPull = Date.now();
      void pullFromCloud();
    };
    document.addEventListener('visibilitychange', pull);
    window.addEventListener('focus', pull);

    // Conflict handler — cloud wins, banner shown by App
    setConflictHandler(() => {
      // The sync engine already replaced local state with remote.
      // App.tsx shows a banner via hasConflict().
    });

    return () => {
      mountedRef.current = false;
      unsub();
      document.removeEventListener('visibilitychange', pull);
      window.removeEventListener('focus', pull);
    };
  }, [initTick]);

  // Allow external trigger to re-init (after family code entry)
  const reinit = useCallback(() => {
    setLoading(true);
    setInitTick((t) => t + 1);
  }, []);

  const update = useCallback((updater: (s: AppState) => void) => {
    updateState(updater);
  }, []);

  return [state, update, loading, reinit];
}

export function getWeekConjectureCount(state: AppState, week = weekLabel()): number {
  return (state.conjectureLog ?? []).filter((r) => r.week === week && r.stars > 0).length;
}

/**
 * 提交一次「每日猜想」并结算星星。
 * 记录进 state（会同步云端），所以换设备、清缓存都领不了第二次：
 *   - 当天已交过 → ok:false, reason:'today'
 *   - 本周已领满 2 次 → 照样存档，但 stars:0, reason:'week'
 */
export function recordConjecture(entry: {
  questionId: string;
  title: string;
  text: string;
}): { ok: boolean; stars: number; reason?: 'today' | 'week' } {
  const today = todayStr();
  const week = weekLabel();
  let ok = false;
  let stars = 0;
  let reason: 'today' | 'week' | undefined;

  updateState((s) => {
    if (!Array.isArray(s.conjectureLog)) s.conjectureLog = [];
    if (s.conjectureLog.some((r) => r.date === today)) {
      reason = 'today';
      return;
    }
    const paid = s.conjectureLog.filter((r) => r.week === week && r.stars > 0).length;
    stars = paid >= CONJECTURE_PER_WEEK ? 0 : CONJECTURE_STAR_REWARD;
    if (stars === 0) reason = 'week';

    s.conjectureLog.push({
      id: genId('cj'),
      week,
      date: today,
      questionId: entry.questionId,
      title: entry.title,
      text: entry.text,
      stars,
    });

    if (stars > 0) {
      s.stars = Math.max(0, s.stars + stars);
      let rec = s.answerRecords.find((r) => r.date === today);
      if (!rec) {
        rec = { date: today, correct: 0, wrong: 0, starsEarned: 0, starsLost: 0 };
        s.answerRecords.push(rec);
      }
      rec.starsEarned += stars;
    }
    ok = true;
  });

  return { ok, stars, reason };
}

export function awardStars(amount: number) {
  updateState((s) => {
    s.stars = Math.max(0, s.stars + amount);
    const today = todayStr();
    let rec = s.answerRecords.find((r) => r.date === today);
    if (!rec) {
      rec = { date: today, correct: 0, wrong: 0, starsEarned: 0, starsLost: 0 };
      s.answerRecords.push(rec);
    }
    if (amount > 0) rec.starsEarned += amount;
    else rec.starsLost += Math.abs(amount);
  });
}

export type LearningSubject = 'chinese' | 'reading' | 'english' | 'math';

// 上限统一由 lib/economy.ts 定义（那里是唯一权威来源），这里只是转出去，
// 避免同一组数字在几个文件里各写一遍、改一处漏一处。
export { DAILY_SUBJECT_STAR_CAPS, DAILY_LEARNING_STAR_CAP, WEEKLY_LEARNING_STAR_CAP } from '@/lib/economy';

export function getWeekLearningStars(state: AppState, week = weekLabel()): number {
  return state.answerRecords
    .filter((r) => weekLabel(new Date(`${r.date}T12:00:00Z`)) === week)
    .reduce((sum, r) => sum + (r.learningStarsEarned ?? 0), 0);
}

/**
 * 记一次答题，返回**实际**拿到的星星数。
 *
 * 返回值很重要：有每日/每周上限，孩子答对了也可能只拿到 0 颗，
 * 界面必须如实告诉他真相，不能一律显示「+2⭐」骗他（实际可能只到账 1 颗或 0 颗）。
 */
export function recordAnswer(
  correct: boolean,
  starReward: number,
  subject: LearningSubject,
  opts: { quick?: boolean; itemId?: string; noPenalty?: boolean } = {},
): number {  let earned = 0;
  updateState((s) => {
    const today = todayStr();
    let rec = s.answerRecords.find((r) => r.date === today);
    if (!rec) {
      rec = { date: today, correct: 0, wrong: 0, starsEarned: 0, starsLost: 0, learningStarsEarned: 0, starsBySubject: {} };
      s.answerRecords.push(rec);
    }
    if (correct) {
      rec.correct += 1;
      const per = rec.bySubject ?? (rec.bySubject = {});
      const cell = per[subject] ?? (per[subject] = { correct: 0, wrong: 0 });
      cell.correct += 1;

      // 计价与四道闸门统一在 economy.planAnswer 里（纯函数，可单测）
      const slow = rec.slowCorrectBySubject ?? (rec.slowCorrectBySubject = {});
      const bySubject = rec.starsBySubject ?? (rec.starsBySubject = {});
      const subjectEarned = bySubject[subject] ?? 0;
      const dayEarned = rec.learningStarsEarned ?? 0;
      const weekEarned = getWeekLearningStars(s);

      /*
       * 防套利（2026-12-13）：同一道题当天重复答对不再全价。
       *   今天第 1 次答对 → 全价
       *   今天第 2 次答对 → 半价（1 星）
       *   今天第 3 次及以后 → 0 星（还可以练，但没有钱了）
       * 另外「已经掌握的题」任何时候都只给复习价 1 星，
       * 不因为隔了几天就又能赚全价。
       */
      const key = opts.itemId;
      const priorToday = key ? correctTodayCount(s, key, today) : 0;
      const mastered = key ? masteryOf(s, key) === 'mastered' : false;
      let unitCap = starReward;
      if (priorToday >= 2) unitCap = 0;
      else if (priorToday === 1) unitCap = Math.min(starReward, REPEAT_SAME_DAY_STAR);
      else if (mastered) unitCap = Math.min(starReward, STAR_VALUE_REVIEW);

      const eligible = Math.min(unitCap, planAnswer({
        subject,
        quick: opts.quick,
        slowCorrectBefore: slow[subject] ?? 0,
        quickPaidToday: rec.quickPaidToday ?? 0,
        subjectStarsToday: subjectEarned,
        dayStarsToday: dayEarned,
        weekStars: weekEarned,
      }));

      if (opts.quick) {
        if (eligible > 0) rec.quickPaidToday = (rec.quickPaidToday ?? 0) + 1;
      } else {
        slow[subject] = (slow[subject] ?? 0) + 1;
      }
      s.stars += eligible;
      rec.starsEarned += eligible;
      rec.learningStarsEarned = dayEarned + eligible;
      bySubject[subject] = subjectEarned + eligible;
      earned = eligible;
    } else {
      rec.wrong += 1;
      const per = rec.bySubject ?? (rec.bySubject = {});
      const cell = per[subject] ?? (per[subject] = { correct: 0, wrong: 0 });
      cell.wrong += 1;
      // 答错扣 1 星：先扣手上现金，现金不够再扣活期、最后扣定期。
      // 之所以要跨账户扣，是因为孩子习惯把星星全存进小金库，
      // 只扣「手上现金」等于错题不用付代价（2026-12-12 家长要求）。
      // 读题闸门判定「点得太快」时，这题本来就没星，答错也不倒扣（noPenalty）
      if (!opts.noPenalty) {
        if (s.stars > 0) s.stars -= 1;
        else if (s.bank.checking > 0) s.bank.checking -= 1;
        else if (s.bank.fixed > 0) s.bank.fixed -= 1;
        rec.starsLost += 1;
      }
    }
    // 记「这道题做过了」：下一轮出题会避开，也用来判掌握度
    if (opts.itemId) recordItem(s, opts.itemId, correct);
  });
  return earned;
}

/** 今天某个学科已经拿到多少星 / 还能拿多少星（用于界面展示真实进度） */
export function subjectStarStatus(state: AppState, subject: LearningSubject) {
  const today = todayStr();
  const rec = state.answerRecords.find((r) => r.date === today);
  const earned = rec?.starsBySubject?.[subject] ?? 0;
  const cap = SUBJECT_CAPS[subject];
  const dayEarned = rec?.learningStarsEarned ?? 0;
  // 每日总上限也可能先卡住，取两者较小的剩余
  const remaining = Math.max(0, Math.min(cap - earned, DAILY_LEARNING_STAR_CAP - dayEarned));
  return { earned, cap, remaining };
}

