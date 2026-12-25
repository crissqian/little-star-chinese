// Edit distance (Levenshtein) for English scoring
export function levenshtein(a: string, b: string): number {
  const s1 = a.toLowerCase().trim().replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ');
  const s2 = b.toLowerCase().trim().replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ');
  if (s1.length === 0) return s2.length;
  if (s2.length === 0) return s1.length;

  const matrix: number[][] = [];
  for (let i = 0; i <= s2.length; i++) matrix[i] = [i];
  for (let j = 0; j <= s1.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      const cost = s2[i - 1] === s1[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }

  return matrix[s2.length][s1.length];
}

export function scoreSpeech(spoken: string, target: string): number {
  const dist = levenshtein(spoken, target);
  const maxLen = Math.max(spoken.length, target.length);
  if (maxLen === 0) return 0;
  const similarity = 1 - dist / maxLen;
  return Math.round(similarity * 100);
}

/* ==========================================================================
 * 单词级跟读打分（小学英语场景专用）
 *
 * 为什么不用纯 Levenshtein：
 *   字符级编辑距离对短句极其敏感。比如 target 是 "I like apples"，
 *   孩子漏读了 "I"，字符相似度还有 85%，看着像「读得不错」，
 *   实际是漏词；反过来孩子把每个词都读对了但换了个顺序，
 *   相似度还是很低，也不知道错在哪。
 *
 * 这里改成「先切词、再逐个词比对」，好处是：
 *   1. 能明确指出哪个词没读出来（UI 上标红）；
 *   2. 语序错会被单独识别，不会把整句分数拉垮；
 *   3. 分数的构成对家长可解释 —— 没有黑盒。
 * ========================================================================== */

/** 把一句英文切成小写词数组，去掉标点 */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/'/g, '')
    .split(/\s+/)
    .filter(Boolean);
}

export type WordStatus = 'hit' | 'near' | 'miss' | 'order' | 'extra';

export interface WordResult {
  word: string;
  status: WordStatus;
  /** 孩子实际读出来的（near/miss 时有值） */
  heard?: string;
}

export interface SpeechDetail {
  /** 0-100 总分 */
  score: number;
  /** 每个目标词的判定 */
  words: WordResult[];
  /** 漏读的词 */
  missedWords: string[];
  /** 读得不到位的词 */
  weakWords: string[];
  /** 有没有语序问题 */
  orderIssue: boolean;
  /** 孩子多读出来的词（不影响评分，仅记录） */
  extraWords: string[];
}

/** 两个英文单词的编辑距离（差了几个字母） */
function wordDistance(a: string, b: string): number {
  return levenshtein(a, b);
}

/**
 * 判定阈值（按允许差几个字母算，随词长自适应）。
 *
 * 为什么必须随词长变：固定百分比对短词太苛刻，对长词太宽松。
 *   mother → mutter 相似度 0.67，只差 1 个字母，孩子明显读出来了；
 *   但如果用 0.72 的固定线，它会被判成「完全没读」。
 *
 *   hit（读对）：差 0 个字母
 *   near（读得不太准）：词长 ≤3 → 不允许容错（cat/cut、six/sick 是不同词）
 *                        4-5 → 容 1 个字母
 *                        6-7 → 容 2 个字母
 *                        8+  → 容 3 个字母
 * 超出容错范围 → miss（漏读或读成别的词）
 */
function allowedDiff(word: string): number {
  const len = word.length;
  if (len <= 3) return 0;
  if (len <= 5) return 1;
  if (len <= 7) return 2;
  return 3;
}

/** 这套规则用来区分「读得不准」和「读成别的词」 */
function classifyWord(target: string, heard: string): 'hit' | 'near' | 'miss' {
  const dist = wordDistance(target, heard);
  if (dist === 0) return 'hit';
  if (dist <= allowedDiff(target)) return 'near';
  return 'miss';
}

/**
 * 单词级跟读打分。
 *
 * @param spoken 语音识别出来的文本（孩子实际读的）
 * @param target 题库里的原句
 *
 * 算法：
 *   1. 目标词逐个去「已读词池」里找编辑距离最小的候选词；
 *   2. 按词长容错规则判定 hit / near / miss（见 classifyWord）；
 *   3. 命中的词如果在池里的出现顺序和目标顺序不一致，记 order 问题；
 *   4. 池里没被用到的词算 extra（多读的，不扣分只提示）。
 *
 * 分数：
 *   总分 = (命中词数 × 1 + near 词数 × 0.5) / 目标词数 × 100
 *   没有 order 问题时不额外扣分；有 order 问题时在这个基础上再 ×0.9，
 *   避免孩子因为识别引擎加了语气词就被判不及格。
 */
export function scoreSpeechDetailed(spoken: string, target: string): SpeechDetail {
  const t = tokenize(target);
  const s = tokenize(spoken);

  if (t.length === 0) {
    return { score: 0, words: [], missedWords: [], weakWords: [], orderIssue: false, extraWords: s };
  }

  const used = new Array(s.length).fill(false);
  const words: WordResult[] = [];
  const matchedIndexes: number[] = [];
  const missedWords: string[] = [];
  const weakWords: string[] = [];

  let credit = 0;

  for (const tw of t) {
    // 先找"完全一致"的，这一步必须优先：否则 "is" 可能被 "this" 抢走
    let bestIdx = -1;
    let bestDist = Number.POSITIVE_INFINITY;

    for (let i = 0; i < s.length; i++) {
      if (used[i]) continue;
      const dist = wordDistance(tw, s[i]);
      if (dist < bestDist) { bestDist = dist; bestIdx = i; }
      if (dist === 0) break; // 完全一致，不用再找了
    }

    const kind = bestIdx >= 0 ? classifyWord(tw, s[bestIdx]) : 'miss';

    if (kind === 'hit') {
      used[bestIdx] = true;
      matchedIndexes.push(bestIdx);
      words.push({ word: tw, status: 'hit' });
      credit += 1;
    } else if (kind === 'near') {
      used[bestIdx] = true;
      matchedIndexes.push(bestIdx);
      words.push({ word: tw, status: 'near', heard: s[bestIdx] });
      weakWords.push(tw);
      credit += 0.5;
    } else {
      words.push({ word: tw, status: 'miss' });
      missedWords.push(tw);
    }
  }

  // 语序检查：命中的词在原文里的下标应该单调递增
  let orderIssue = false;
  for (let i = 1; i < matchedIndexes.length; i++) {
    if (matchedIndexes[i] < matchedIndexes[i - 1]) { orderIssue = true; break; }
  }
  if (orderIssue) {
    for (const w of words) if (w.status === 'hit') w.status = 'order';
  }

  const extraWords = s.filter((_, i) => !used[i]);

  let score = Math.round((credit / t.length) * 100);
  if (orderIssue) score = Math.round(score * 0.9);
  score = Math.max(0, Math.min(100, score));

  return { score, words, missedWords, weakWords, orderIssue, extraWords };
}

