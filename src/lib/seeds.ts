import { SEED_MIN_GROW_HOURS } from './economy';

const BASE = 'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/seeds';

export interface Seed {
  id: string;
  name: string;
  cost: number;
  reward: number;
  /** 生长时长（分钟） */
  growMin: number;
  img: string;
}

/* ==========================================================================
 * 种子表
 *
 * 定价原则（按每周副业 100 星额度反推，别随手改）：
 *
 *   最快的种子 20 小时一茬，一周最多 8 茬；6 块地全种最赚的那种，
 *   一茬净赚 2 星 → 8 × 6 × 2 = 96 星，正好把 100 星的副业额度填满。
 *
 *   所以 (reward - cost) 按生长时长分档：快的赚得少（2 星），
 *   慢的赚得多（4 星），让「勤快」和「耐心」价值相当，
 *   孩子不会只盯着一种种。绝对收益被压得很低 —— 花园本来就是零花钱，
 *   不是主力收入，主力是学习那 300 星。
 *
 * 生长时长：
 *   最短 20 小时。以前的胡萝卜 30 分钟、向日葵 60 分钟，
 *   孩子守在页面上一下午能收七八轮，这是这次「赚星星太快」的主因。
 *   20 小时意味着早上种下、当天收不了，必须隔天早上，
 *   「一直刷新」彻底失去意义；一周 8 茬也刚好铺满七天。
 * ========================================================================== */

export const SEEDS: Seed[] = [
  // 快线：20 小时 —— 早上种、隔天早上收，一周 8 茬，一茬净赚 2 星，全花园一周约 96 星
  { id: 'carrot', name: '胡萝卜', cost: 8, reward: 10, growMin: 20 * 60, img: `${BASE}/carrot.webp` },
  { id: 'sunflower', name: '向日葵', cost: 9, reward: 11, growMin: 22 * 60, img: `${BASE}/sunflower.webp` },
  { id: 'tulip', name: '郁金香', cost: 10, reward: 12, growMin: 24 * 60, img: `${BASE}/tulip.webp` },

  // 中线：一天半到两天一茬，一茬净赚 3 星
  { id: 'strawberry', name: '草莓', cost: 10, reward: 13, growMin: 30 * 60, img: `${BASE}/strawberry.webp` },
  { id: 'blueberry', name: '蓝莓', cost: 11, reward: 14, growMin: 36 * 60, img: `${BASE}/blueberry.webp` },

  // 长线：两到三天一茬，单次收益最高，一茬净赚 4 星
  { id: 'tomato', name: '番茄', cost: 11, reward: 15, growMin: 48 * 60, img: `${BASE}/tomato.webp` },
  { id: 'corn', name: '玉米', cost: 12, reward: 16, growMin: 56 * 60, img: `${BASE}/corn.webp` },
  { id: 'pumpkin', name: '南瓜', cost: 13, reward: 17, growMin: 64 * 60, img: `${BASE}/pumpkin.webp` },
];

/** 净赚多少（收成 - 种子价） */
export function seedProfit(seed: Seed): number {
  return seed.reward - seed.cost;
}

/** 生长时长，按硬下限兜底，防止以后有人把 growMin 改得太短 */
export function seedGrowMs(seed: Seed): number {
  return Math.max(SEED_MIN_GROW_HOURS * 60, seed.growMin) * 60 * 1000;
}

/** 把生长时长写成孩子看得懂的话 */
export function growText(seed: Seed): string {
  const h = Math.max(SEED_MIN_GROW_HOURS, Math.round(seed.growMin / 60));
  if (h < 24) return `${h} 小时`;
  const d = Math.round((h / 24) * 10) / 10;
  return `${d} 天`;
}

export function getSeedById(id: string): Seed | undefined {
  return SEEDS.find((s) => s.id === id);
}
