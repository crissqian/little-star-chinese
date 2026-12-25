/**
 * 星星经济模型仿真
 *
 * 目的：证明这套规则在「典型玩法」和「极端刷星」两种情况下，
 * 一周收入都落在 400 左右、宠物开销都在 200 左右。
 *
 * 跑法：npx tsx scripts/simulate-economy.ts
 */

import {
  WEEKLY_LEARNING_STAR_CAP,
  DAILY_LEARNING_STAR_CAP,
  DAILY_SUBJECT_STAR_CAPS,
  WEEKLY_SIDE_STAR_CAP,
  WEEKLY_PET_COST,
  SEED_MIN_GROW_HOURS,
  JOURNAL_STAR_REWARD,
} from '../src/lib/economy.ts';
import { SEEDS, seedProfit, seedGrowMs } from '../src/lib/seeds.ts';
import { shopItems } from '../src/lib/content.ts';

/* ------------------------------------------------------------------ *
 * 学习侧：模拟一天做题，受学科/每日/每周三重上限约束
 * ------------------------------------------------------------------ */

const SUBJECTS = ['chinese', 'reading', 'english', 'math'] as const;

interface LearningResult {
  total: number;
  bySubject: Record<string, number>;
}

/**
 * 一天内「无限做题」能拿到多少星 —— 这是理论上限。
 * 真实孩子达不到，但我们要保证连上限也不超标。
 */
function dayLearningMax(): LearningResult {
  const bySubject: Record<string, number> = {};
  let total = 0;
  let day = 0;
  for (const s of SUBJECTS) {
    const cap = DAILY_SUBJECT_STAR_CAPS[s];
    const room = Math.min(cap, DAILY_LEARNING_STAR_CAP - day);
    bySubject[s] = room;
    day += room;
    total += room;
  }
  return { total, bySubject };
}

/** 一周学习收入（每天刷满，但受每周 300 上限） */
function weekLearningMax(): number {
  let total = 0;
  const day = dayLearningMax().total;
  for (let i = 0; i < 7; i += 1) {
    total = Math.min(WEEKLY_LEARNING_STAR_CAP, total + day);
  }
  return total;
}

/* ------------------------------------------------------------------ *
 * 花园：按「6 块地全满 + 每天看两次」推算一周最多收几茬
 * ------------------------------------------------------------------ */

interface GardenWeek {
  harvestsPerPlot: number;
  profitPerHarvest: number;
  grossWeek: number;
}

/** 口径：一周每块地能收 floor(7 / 生长天数) 茬 */
function gardenWeekSimple(seedId: string): GardenWeek {
  const seed = SEEDS.find((s) => s.id === seedId)!;
  const growDays = seedGrowMs(seed) / 86400000;
  const harvests = Math.floor(7 / growDays);
  return {
    harvestsPerPlot: harvests,
    profitPerHarvest: seedProfit(seed),
    grossWeek: harvests * seedProfit(seed) * 6,
  };
}

/* ------------------------------------------------------------------ *
 * 宠物：一周必须花多少
 * ------------------------------------------------------------------ */

function petWeekCost(petCount = 2) {
  // 每天每只：饥饿 +18 → 1 份猫粮(-30) 5 星；口渴 +15 → 3 份清水(-30) 9 星
  const food = shopItems.find((i) => i.id === 'food1')!;
  const water = shopItems.find((i) => i.id === 'drink1')!;
  const perPetPerDay = food.cost * 1 + water.cost * 3;
  return {
    perPetPerDay,
    twoPetsPerDay: perPetPerDay * 2,
    week: perPetPerDay * petCount * 7,
  };
}

/* ------------------------------------------------------------------ *
 * 极端刷星：孩子想尽办法刷，能不能超过 400
 * ------------------------------------------------------------------ */

function extremeWeek() {
  // 1) 学习：每天刷满，受每日 + 每周上限
  const learning = weekLearningMax();

  // 2) 周记：一周最多 7 天 × 每次 5 星 = 35，但受副业周额度 100
  const journalRaw = JOURNAL_STAR_REWARD * 7;

  // 3) 花园：挑最赚的种子、6 块地全满、最快的生长周期
  const bestSeed = [...SEEDS].sort((a, b) => seedProfit(b) / seedGrowMs(b) - seedProfit(a) / seedGrowMs(a))[0];
  const garden = gardenWeekSimple(bestSeed.id);

  // 4) 利息：假设存了 400 星，30 天一期 5% = 20 星
  const interest = Math.floor(400 * 0.05);

  const sideRaw = journalRaw + garden.grossWeek + interest;
  const sideActual = Math.min(WEEKLY_SIDE_STAR_CAP, sideRaw);

  return {
    learning,
    journalRaw,
    gardenRaw: garden.grossWeek,
    interest,
    sideRaw,
    sideActual,
    total: learning + sideActual,
    bestSeed: bestSeed.name,
    gardenHarvests: garden.harvestsPerPlot,
  };
}

/* ------------------------------------------------------------------ *
 * 输出
 * ------------------------------------------------------------------ */

const line = (n = 68) => '─'.repeat(n);

console.log('\n=== 1. 学习侧上限 ===\n');
const day = dayLearningMax();
console.log(`  单科每日上限: ${SUBJECTS.map((s) => `${s} ${DAILY_SUBJECT_STAR_CAPS[s]}`).join(' / ')}`);
console.log(`  每日合计上限: ${day.total} 星（economy 里写的是 ${DAILY_LEARNING_STAR_CAP}）`);
console.log(`  一周刷满（每天上限 × 7）: ${day.total * 7} → 被周上限截到 ${weekLearningMax()} 星`);

console.log('\n' + line());
console.log('\n=== 2. 花园：每种种子一周最多能赚多少（6 块地全满）===\n');
console.log('  种子      成本  收成  净赚  生长     一茬/周  一周净赚');
for (const s of SEEDS) {
  const g = gardenWeekSimple(s.id);
  const hours = Math.round(seedGrowMs(s) / 3600000);
  console.log(
    `  ${s.name.padEnd(5, '　')} ${String(s.cost).padStart(4)}  ${String(s.reward).padStart(4)}  ${String(
      seedProfit(s),
    ).padStart(4)}  ${String(hours).padStart(3)}h  ${String(g.harvestsPerPlot).padStart(8)}  ${String(
      g.grossWeek,
    ).padStart(8)}`,
  );
}
const minHours = Math.min(...SEEDS.map((s) => seedGrowMs(s) / 3600000));
console.log(`\n  最短成熟时间: ${minHours} 小时（下限要求 ${SEED_MIN_GROW_HOURS} 小时）→ ${minHours >= SEED_MIN_GROW_HOURS ? '通过' : '不达标'}`);

console.log('\n' + line());
console.log('\n=== 3. 宠物一周固定开销 ===\n');
const pc = petWeekCost();
console.log(`  每只每天: ${pc.perPetPerDay} 星（1 份猫粮 5 + 3 份清水 9）`);
console.log(`  两只每天: ${pc.twoPetsPerDay} 星`);
console.log(`  一周合计: ${pc.week} 星（economy 里写的是 ${WEEKLY_PET_COST}）→ ${Math.abs(pc.week - WEEKLY_PET_COST) <= 4 ? '一致' : '需要核对'}`);

console.log('\n' + line());
console.log('\n=== 4. 极端刷星一周能拿多少 ===\n');
const ext = extremeWeek();
console.log(`  学习（每天刷满）:            ${ext.learning}`);
console.log(`  周记（7 天 × 5 星）:         ${ext.journalRaw}`);
console.log(`  花园（${ext.bestSeed}，${ext.gardenHarvests} 茬/周）:   ${ext.gardenRaw}`);
console.log(`  利息（400 本金，30 天 5%）:  ${ext.interest}`);
console.log(`  ── 副业小计（刷之前）:       ${ext.sideRaw}`);
console.log(`  ── 副业被截到:               ${ext.sideActual}`);
console.log(`\n  一周总收入: ${ext.total} 星`);
console.log(`  一周宠物开销: ${pc.week} 星`);
console.log(`  净结余: ${ext.total - pc.week} 星`);
console.log(`\n  目标: 收入 400±10 → ${Math.abs(ext.total - 400) <= 10 ? '通过' : `偏差 ${ext.total - 400}`}`);

console.log('\n' + line());
console.log('\n=== 5. 典型玩法（不是极端刷）===\n');
const typicalLearning = Math.round(WEEKLY_LEARNING_STAR_CAP * 0.8); // 一周认真做 5 天
const typicalJournal = JOURNAL_STAR_REWARD; // 写一篇
const typicalGarden = 4 * 6 * 2; // 一周收 4 茬，6 块地，每茬净赚 2 星
const typicalInterest = 0; // 大多数时候没到结息日
const typicalTotal = typicalLearning + typicalJournal + typicalGarden + typicalInterest;
console.log(`  学习（一周认真做 5 天）:  ${typicalLearning}`);
console.log(`  周记（1 篇）:             ${typicalJournal}`);
console.log(`  花园（4 茬 × 6 块地 × 2 星）: ${typicalGarden}`);
console.log(`  利息:                     ${typicalInterest}`);
console.log(`  ── 合计:                  ${typicalTotal}`);
console.log(`  减去宠物 ${pc.week} → 净存 ${typicalTotal - pc.week}`);
console.log(`\n  目标: 300（学习）+ 100（副业）= 400 → ${typicalTotal <= 400 ? '未超标' : '超标'}`);

console.log('\n' + line() + '\n');
