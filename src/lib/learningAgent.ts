import type { AppState } from '@/types';
import { todayStr, weekLabel } from '@/lib/defaultState';
import { masteryOf, REVIEW_GAP_DAYS } from '@/lib/itemMemory';
import { buildTodayGrid, SUBJECT_LABEL, SUBJECT_PAGE, type GridSubject } from '@/lib/threeGrid';
import { weeklyThinkingQuestions, thinkingSubmitted } from '@/lib/thinking';

export interface AgentMemorySnapshot {
  totalTracked: number;
  masteredCount: number;
  wrongCount: number;
  learningCount: number;
  dueReviewCount: number;
  todayTotal: number;
  eyeCareAlert: boolean;
}

export interface AgentMission {
  step: 1 | 2 | 3;
  tag: string;
  title: string;
  reason: string;
  targetPage: string;
  done: boolean;
}

export interface DailyAgentPlan {
  memory: AgentMemorySnapshot;
  missions: AgentMission[];
  voiceBriefing: string;
}

export interface ParentCopilotInsights {
  headline: string;
  observations: string[];
  recommendedFocus: GridSubject;
  shareSummaryText: string;
}

function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

/**
 * 个人学习 Agent 记忆层：
 * 从 itemLog 与 answerRecords 提炼掌握度、错题积压与今日护眼节奏。
 */
export function buildAgentMemory(state: AppState, today = todayStr()): AgentMemorySnapshot {
  const log = state.itemLog ?? {};
  let totalTracked = 0;
  let masteredCount = 0;
  let wrongCount = 0;
  let learningCount = 0;
  let dueReviewCount = 0;

  for (const [id, entry] of Object.entries(log)) {
    totalTracked += 1;
    const m = masteryOf(state, id);
    if (m === 'mastered') {
      masteredCount += 1;
      if (entry.last && daysBetween(entry.last, today) >= REVIEW_GAP_DAYS) {
        dueReviewCount += 1;
      }
    } else if (m === 'wrong') {
      wrongCount += 1;
    } else if (m === 'learning') {
      learningCount += 1;
    }
  }

  const todayRec = state.answerRecords.find((r) => r.date === today);
  const todayTotal = todayRec ? todayRec.correct + todayRec.wrong : 0;

  return {
    totalTracked,
    masteredCount,
    wrongCount,
    learningCount,
    dueReviewCount,
    todayTotal,
    eyeCareAlert: todayTotal >= 22,
  };
}

/**
 * 个人学习 Agent 每日动态规划器（Planner）：
 * 根据掌握记忆 + 家长设定优先级 + 周输出任务，编排今日 3 步专属任务流。
 */
export function buildDailyAgentPlan(state: AppState, today = todayStr()): DailyAgentPlan {
  const memory = buildAgentMemory(state, today);
  const grid = buildTodayGrid(state, today);

  const focusSubject: GridSubject =
    state.agentFocus && state.agentFocus !== 'auto'
      ? state.agentFocus
      : grid.weak.subject;

  const focusLabel = SUBJECT_LABEL[focusSubject];
  const strongLabel = SUBJECT_LABEL[grid.strong.subject];

  // Step 1: 强项热身或错题唤醒
  const step1Done = grid.strong.finished;
  const step1: AgentMission = {
    step: 1,
    tag: '热身唤醒',
    title: step1Done ? `${strongLabel}热身已完成` : `先玩${strongLabel}拿稳第一波星`,
    reason:
      memory.wrongCount > 0
        ? `题库记忆里有 ${memory.wrongCount} 道待巩固错题，热身时顺手消灭它们`
        : `强项开局最顺手（目标 ${grid.strong.count} 题，已完成 ${grid.strong.done} 题）`,
    targetPage: SUBJECT_PAGE[grid.strong.subject],
    done: step1Done,
  };

  // Step 2: 薄弱项或家长指定重点突破
  const isParentFocus = !!(state.agentFocus && state.agentFocus !== 'auto');
  const step2Done =
    focusSubject === grid.weak.subject
      ? grid.weak.finished
      : focusSubject === grid.strong.subject
        ? grid.strong.finished
        : !!grid.free?.finished;
  const step2: AgentMission = {
    step: 2,
    tag: isParentFocus ? '重点强化' : '薄弱突破',
    title: step2Done ? `${focusLabel}突破已达标` : `主攻${focusLabel}（补齐小漏洞）`,
    reason: isParentFocus
      ? `家长副驾驶指定本周重点强化「${focusLabel}」，建议搭配交互教具慢做`
      : grid.weak.accPct !== null
        ? `近7天正确率 ${grid.weak.accPct}%，今天做 ${grid.weak.count} 题稳步拉升`
        : `今天安排 ${grid.weak.count} 题做核心巩固`,
    targetPage: SUBJECT_PAGE[focusSubject],
    done: step2Done,
  };

  // Step 3: 高阶思维与表达输出（周记 / 想一想 / 自由探索）
  const thisWeek = weekLabel();
  const thinkQs = weeklyThinkingQuestions(thisWeek);
  const thinkDone = thinkQs.filter((q) => thinkingSubmitted(state, q.id, thisWeek)).length;
  const journalDoneToday = state.journalSubmittedDate === today;

  let step3: AgentMission;
  if (thinkDone < thinkQs.length) {
    step3 = {
      step: 3,
      tag: '高阶思维',
      title: '完成本周「想一想」猜想',
      reason: `没有标准答案的发散思考（本周还差 ${thinkQs.length - thinkDone} 题，高星激励）`,
      targetPage: 'think',
      done: false,
    };
  } else if (!journalDoneToday) {
    step3 = {
      step: 3,
      tag: '表达输出',
      title: '口述 1 篇今日语音周记',
      reason: '用嘴巴讲出今天最有趣的事，让蓝蓝帮你打分润色',
      targetPage: 'journal',
      done: false,
    };
  } else {
    step3 = {
      step: 3,
      tag: '自由探索',
      title: grid.free?.finished ? '今日全能通关' : '自由挑一科冲刺收尾',
      reason: memory.eyeCareAlert
        ? '今日题量已达护眼上限，通关后记得休息眼睛、去花园喂猫！'
        : '前两步和高阶输出都完成啦，自由选择喜欢的科目收尾',
      targetPage: grid.freeChosen ? SUBJECT_PAGE[grid.freeChosen] : SUBJECT_PAGE[grid.freeCandidates[0]],
      done: !!grid.free?.finished,
    };
  }

  const nextMission = [step1, step2, step3].find((m) => !m.done);
  const voiceBriefing = memory.eyeCareAlert && grid.allDone
    ? `${state.childName}，今天你已经认真学了 ${memory.todayTotal} 题，任务全部达标啦！快放下屏幕休息一下眼睛吧。`
    : nextMission
      ? `${state.childName}你好，我是星宝！你已经掌握了 ${memory.masteredCount} 道题。今天第 ${nextMission.step} 步建议先去${nextMission.title}，${nextMission.reason}`
      : `${state.childName}太棒了，今天的伴学任务全部完成！`;

  return {
    memory,
    missions: [step1, step2, step3],
    voiceBriefing,
  };
}

/**
 * 家长 AI 副驾驶洞察：
 * 把原始做题与输出数据翻译成「诊断结论 + 下一步建议 + 可直接分享的战报文案」。
 */
export function buildParentCopilotInsights(state: AppState, today = todayStr()): ParentCopilotInsights {
  const memory = buildAgentMemory(state, today);
  const grid = buildTodayGrid(state, today);
  const thisWeek = weekLabel();
  const thinkQs = weeklyThinkingQuestions(thisWeek);
  const thinkDone = thinkQs.filter((q) => thinkingSubmitted(state, q.id, thisWeek)).length;
  const weekJournalCount = state.journals.filter((j) => j.weekLabel === thisWeek).length;

  const weakLabel = SUBJECT_LABEL[grid.weak.subject];
  const strongLabel = SUBJECT_LABEL[grid.strong.subject];
  const weakAccText = grid.weak.accPct !== null ? `${grid.weak.accPct}%` : '样本积累中';

  const headline =
    memory.wrongCount >= 8
      ? `当前累计已掌握 ${memory.masteredCount} 题，但有 ${memory.wrongCount} 道错题待消化，建议优先巩固「${weakLabel}」。`
      : `本周学习节奏稳健：已稳定掌握 ${memory.masteredCount} 题，强项「${strongLabel}」带动良好。`;

  const observations: string[] = [
    `知识图谱记忆：已追踪 ${memory.totalTracked} 题，跨天真掌握 ${memory.masteredCount} 题，错题本待重练 ${memory.wrongCount} 题，到期复习 ${memory.dueReviewCount} 题。`,
    `学科诊断：近 7 天最需关注「${weakLabel}」（正确率 ${weakAccText}），强项「${strongLabel}」可作为每日热身入口。`,
    `思维与表达输出：本周「想一想」开放猜想已完成 ${thinkDone}/${thinkQs.length} 题，语音/文字周记已记录 ${weekJournalCount} 篇。`,
  ];

  const bankTotal = (state.bank.checking || 0) + (state.bank.fixed || 0);
  const totalStars = state.stars + bankTotal;
  const shareSummaryText = [
    `🌟 ${state.childName} · 小星星个人学习 Agent 本周诊断`,
    `✅ 跨天真掌握题库：${memory.masteredCount} 题（待巩固错题 ${memory.wrongCount} 题）`,
    `🎯 强项学科：${strongLabel} ｜ 重点提升：${weakLabel}（${weakAccText}）`,
    `💡 高阶输出：数学开放猜想 ${thinkDone}/${thinkQs.length} 题 · 本周周记 ${weekJournalCount} 篇`,
    `⭐ 累计星币资产：${totalStars} 颗（坚持每天20分钟高效伴学，拒绝题海！）`,
  ].join('\n');

  return {
    headline,
    observations,
    recommendedFocus: grid.weak.subject,
    shareSummaryText,
  };
}
