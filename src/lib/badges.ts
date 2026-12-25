import type { AppState } from '@/types';

export interface BadgeDef {
  id: string;
  icon: string;
  name: string;
  desc: string;
  unit: string;
  current: number;
  target: number;
}

/**
 * 纯派生计算的 Duolingo 风格学习勋章进度（不修改 AppState 结构，向后 100% 兼容）
 */
export function computeBadges(state: AppState): BadgeDef[] {
  const daysLearned = state.answerRecords.filter((r) => r.correct + r.wrong > 0).length;
  const totalCorrect = state.answerRecords.reduce((s, r) => s + r.correct, 0);
  const readingCorrect = state.answerRecords.reduce(
    (s, r) => s + (r.bySubject?.reading?.correct ?? 0),
    0,
  );
  const englishCorrect = state.answerRecords.reduce(
    (s, r) => s + (r.bySubject?.english?.correct ?? 0),
    0,
  );
  const mathCorrect = state.answerRecords.reduce(
    (s, r) => s + (r.bySubject?.math?.correct ?? 0),
    0,
  );
  const bankTotal = (state.bank.checking || 0) + (state.bank.fixed || 0);
  const plantedCount = state.garden.plots.filter((p) => Boolean(p.seedId)).length;
  const happyPets = state.pets.filter((p) => !p.isSick && p.health >= 70 && p.happiness >= 60).length;

  return [
    {
      id: 'streak_days',
      icon: '🔥',
      name: '坚持小达人',
      desc: '累计学习打卡满 7 天',
      unit: '天',
      current: daysLearned,
      target: 7,
    },
    {
      id: 'total_correct',
      icon: '🧠',
      name: '百题小侦探',
      desc: '累计答对 100 道题目',
      unit: '题',
      current: totalCorrect,
      target: 100,
    },
    {
      id: 'math_star',
      icon: '🧮',
      name: '数学小能手',
      desc: '数学累计答对 30 题',
      unit: '题',
      current: mathCorrect,
      target: 30,
    },
    {
      id: 'reading_star',
      icon: '📖',
      name: '阅读小博士',
      desc: '阅读与科普累计答对 20 题',
      unit: '题',
      current: readingCorrect,
      target: 20,
    },
    {
      id: 'english_star',
      icon: '🗣️',
      name: '英语小达人',
      desc: '英语累计答对 30 题',
      unit: '题',
      current: englishCorrect,
      target: 30,
    },
    {
      id: 'writer',
      icon: '✍️',
      name: '小小作家',
      desc: '写满 3 篇成长周记',
      unit: '篇',
      current: state.journals.length,
      target: 3,
    },
    {
      id: 'banker',
      icon: '🏦',
      name: '小小理财家',
      desc: '小金库存满 100 颗星星',
      unit: '星',
      current: bankTotal,
      target: 100,
    },
    {
      id: 'caretaker',
      icon: '🐾',
      name: '暖心小主人',
      desc: '把全部猫咪照顾得健康又开心',
      unit: '只',
      current: happyPets + (plantedCount > 0 ? 0 : 0),
      target: Math.max(1, state.pets.length),
    },
  ];
}
