/**
 * 英语单词拼写 / 默写引擎
 *
 * 设计原则：
 *  1. 出题**完全本地**，不依赖题库更新 —— 直接用题库里已有的 WORDS 数据；
 *  2. 拼写错误要能看懂：不是简单判对错，而是按错误类型给提示
 *     （首字母错 / 中间漏字母 / 多字母 / 字母顺序颠倒）；
 *  3. 记录错词时按**词**记，不按题记 —— 这样下次能优先复习真正不会的词；
 *  4. 所有难度参数集中在这里，方便调。
 */

import type { BankWord } from '@/lib/bank';

/* ------------------------------------------------------------------ */
/* 难度分级                                                            */
/* ------------------------------------------------------------------ */

export type SpellMode = 'easy' | 'normal' | 'hard';

export const SPELL_MODES: {
  id: SpellMode;
  name: string;
  desc: string;
  /** 每个字母是否显示 */
  lettersVisible: boolean;
  /** 显示几个首字母作为提示 */
  prefixHint: number;
  /** 总分（满分） */
  maxScore: number;
}[] = [
  {
    id: 'easy',
    name: '看词拼写',
    desc: '单词和中文都显示，照着拼一遍',
    lettersVisible: true,
    prefixHint: 0,
    maxScore: 100,
  },
  {
    id: 'normal',
    name: '首字母提示',
    desc: '只显示第一个字母，其余自己拼',
    lettersVisible: false,
    prefixHint: 1,
    maxScore: 100,
  },
  {
    id: 'hard',
    name: '纯默写',
    desc: '听发音、看中文，完全不提示字母',
    lettersVisible: false,
    prefixHint: 0,
    maxScore: 100,
  },
];

export function getMode(id: SpellMode) {
  return SPELL_MODES.find((m) => m.id === id) ?? SPELL_MODES[1];
}

/* ------------------------------------------------------------------ */
/* 判分                                                                */
/* ------------------------------------------------------------------ */

export type SpellVerdict = 'correct' | 'case' | 'near' | 'wrong';

export interface SpellCheck {
  verdict: SpellVerdict;
  /** 0-100 */
  score: number;
  /** 给孩子看的提示，一句话 */
  hint: string;
  /** 哪些位置错了（用于字母级高亮），下标从 0 开始 */
  wrongIndexes: number[];
}

function norm(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z]/g, '');
}

/**
 * 字母级差异高亮。
 *
 * 不做完整的 LCS 对齐（对儿童题没必要），用「同位比较」就够了：
 * 长度相同 → 逐位比；长度不同 → 标出多/少的区间。
 */
function diffIndexes(input: string, target: string): number[] {
  const idx: number[] = [];
  if (input.length === target.length) {
    for (let i = 0; i < target.length; i++) if (input[i] !== target[i]) idx.push(i);
    return idx;
  }
  // 长度不同时，标出较长的那个里多出来的位置
  const longer = input.length > target.length ? input.length : target.length;
  for (let i = 0; i < longer; i++) {
    if (input[i] !== target[i]) idx.push(i);
  }
  return idx;
}

/**
 * 判断一次拼写。
 *
 * @param input  孩子输入的
 * @param target 正确单词（来自题库 WORDS[].w）
 *
 * 判定顺序：
 *   完全一致            → correct 100
 *   只差大小写          → case     90（拼对了，提醒别漏大写 / 别乱大写）
 *   只差相邻两个字母颠倒 → near     70（aplle → apple，很接近）
 *   5 字母以上的词差 1 个字母 → near 60
 *   其余                → wrong     0
 *
 * 短词（≤4 字母）不做编辑距离容错：cat/cut、bed/bad 是完全不同的词，
 * 容错会把「读错了」当成「差一点」。
 */
export function checkSpelling(input: string, target: string): SpellCheck {
  const raw = input.trim();
  const a = norm(input);
  const b = norm(target);

  if (!a) {
    return { verdict: 'wrong', score: 0, hint: '还没有写，试着拼一下吧', wrongIndexes: [] };
  }

  if (raw === target.trim()) {
    return { verdict: 'correct', score: 100, hint: '拼对了！', wrongIndexes: [] };
  }

  // 内容一致，只是大小写不一致
  if (a === b) {
    return { verdict: 'case', score: 90, hint: '拼对了，注意大小写', wrongIndexes: [] };
  }

  const wrongIndexes = diffIndexes(a, b);

  // 字母写反（apple → aplle / banana → bnaana）：本质上只是把两个字母的位置调换了
  // 只对 ≥5 字母的词生效：cat/cut、bed/bad 差一个字母就是另一个词，不能容错
  if (a.length === b.length && b.length >= 5 && isSwapLike(a, b)) {
    const start = firstSwapIndex(a, b);
    const end = lastSwapIndex(a, b);
    return {
      verdict: 'near',
      score: 70,
      hint: '差一点，有几个字母写反了',
      wrongIndexes: start >= 0 ? range(start, end) : wrongIndexes,
    };
  }

  const dist = editDistance(a, b);

  // 长词容错 1 个字母（apples → aples / banana → bnana）
  if (b.length >= 5 && dist === 1) {
    return {
      verdict: 'near',
      score: 60,
      hint: hintForOneError(a, b),
      wrongIndexes,
    };
  }

  return {
    verdict: 'wrong',
    score: 0,
    hint: `正确写法是 ${target}`,
    wrongIndexes,
  };
}

/**
 * 判断两串等长字符串「是不是只是字母写反了」。
 *
 * 方法：剥掉公共前缀和公共后缀，剩下的片段如果长度 ≤ 2，
 * 说明差异被压缩在一个很小的窗口里 —— 那就是写反，不是拼错。
 *
 *   apple / aplle  → 前缀 a，后缀 e，中间 "ppl" / "pll" 长度 3 … 不算
 *   bnaana/banana  → 前缀 b，后缀 aana → 中间 "n"/"an" 长度 ≤2 → 算
 *
 * 为了让 apple/aplle 也能命中，额外允许「剩余片段排序后相同」。
 */
function isSwapLike(a: string, b: string): boolean {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  let j = a.length - 1;
  while (j >= i && a[j] === b[j]) j--;
  const segA = a.slice(i, j + 1);
  const segB = b.slice(i, j + 1);
  if (segA.length <= 2 && segB.length <= 2) return true;
  // 片段字符相同但顺序不同 → 视为写反
  return segA.length === segB.length && segA.split('').sort().join('') === segB.split('').sort().join('');
}

function firstSwapIndex(a: string, b: string): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return i;
  return -1;
}

function lastSwapIndex(a: string, b: string): number {
  for (let i = a.length - 1; i >= 0; i--) if (a[i] !== b[i]) return i;
  return -1;
}

function range(from: number, to: number): number[] {
  if (from < 0 || to < 0) return [];
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
}

/** 差一个字母时，说清楚差在哪儿 */
function hintForOneError(input: string, target: string): string {
  if (input[0] !== target[0]) return `第一个字母应该是 ${target[0].toUpperCase()}`;
  if (input.length < target.length) return '少写了一个字母';
  if (input.length > target.length) return '多写了一个字母';
  return '字母顺序不太对';
}

/** 标准编辑距离 */
function editDistance(a: string, b: string): number {
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(
        prev[j] + 1,
        prev[j - 1] + 1,
        diag + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diag = tmp;
    }
  }
  return prev[b.length];
}

/* ------------------------------------------------------------------ */
/* 出题                                                                */
/* ------------------------------------------------------------------ */

export interface SpellQuestion {
  word: string;
  zh: string;
  emoji: string;
  /** 可选的 4 个中文选项（判断题模式用） */
  zhOptions: string[];
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 抽一批题。
 *
 * @param words    题库全部单词
 * @param count    要几题
 * @param wrongBag 错词袋（优先出这些词，最多占一半，避免一直只考错词）
 */
export function buildQuestions(words: BankWord[], count: number, wrongBag: string[] = []): SpellQuestion[] {
  if (words.length === 0) return [];

  const byWord = new Map(words.map((w) => [w.w, w]));

  // 错词优先：最多占一半，剩下的从全部词里随机
  const fromBag = shuffle(wrongBag)
    .map((w) => byWord.get(w))
    .filter((w): w is BankWord => Boolean(w))
    .slice(0, Math.ceil(count / 2));

  const bagSet = new Set(fromBag.map((w) => w.w));
  const rest = shuffle(words.filter((w) => !bagSet.has(w.w)));

  const picked = [...fromBag, ...rest].slice(0, count);

  return picked.map((w) => ({
    word: w.w,
    zh: w.zh,
    emoji: w.e || '',
    zhOptions: shuffle([
      w.zh,
      ...shuffle(words.filter((x) => x.zh !== w.zh)).slice(0, 3).map((x) => x.zh),
    ]),
  }));
}

/* ------------------------------------------------------------------ */
/* 错词袋（localStorage，按家庭码隔离）                                 */
/* ------------------------------------------------------------------ */

const BAG_PREFIX = 'xxs_spell_bag_';

interface BagEntry {
  /** 这个单词错了几次 */
  wrong: number;
  /** 最近一次错的时间戳 */
  last: number;
}

type Bag = Record<string, BagEntry>;

function bagKey(familyCode: string): string {
  return `${BAG_PREFIX}${familyCode || 'default'}`;
}

export function loadWrongBag(familyCode: string): Bag {
  try {
    const raw = localStorage.getItem(bagKey(familyCode));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Bag;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveBag(familyCode: string, bag: Bag): void {
  try { localStorage.setItem(bagKey(familyCode), JSON.stringify(bag)); } catch { /* ignore */ }
}

/** 记一个错词。同一个词反复错，权重会上去。 */
export function addWrongWord(familyCode: string, word: string): void {
  const bag = loadWrongBag(familyCode);
  const cur = bag[word] ?? { wrong: 0, last: 0 };
  bag[word] = { wrong: Math.min(9, cur.wrong + 1), last: Date.now() };
  saveBag(familyCode, bag);
}

/** 拼对了就从这个词的错误里减一点，连续对两次就移出错词袋 */
export function easeWrongWord(familyCode: string, word: string): void {
  const bag = loadWrongBag(familyCode);
  const cur = bag[word];
  if (!cur) return;
  if (cur.wrong <= 1) delete bag[word];
  else bag[word] = { ...cur, wrong: cur.wrong - 1 };
  saveBag(familyCode, bag);
}

/** 取最该复习的错词（错的次数多、时间近的排前面） */
export function pickWrongWords(familyCode: string, limit = 8): string[] {
  const bag = loadWrongBag(familyCode);
  return Object.entries(bag)
    .sort(([, a], [, b]) => b.wrong - a.wrong || b.last - a.last)
    .slice(0, limit)
    .map(([w]) => w);
}

/** 错词袋里还剩多少个词 */
export function wrongBagSize(familyCode: string): number {
  return Object.keys(loadWrongBag(familyCode)).length;
}

/** 清空错词袋（家长端用） */
export function clearWrongBag(familyCode: string): void {
  try { localStorage.removeItem(bagKey(familyCode)); } catch { /* ignore */ }
}
