import type { AppState, Pet, GardenPlot, RewardItem } from '@/types';

let petIdCounter = 0;
export function genPetId(): string {
  petIdCounter += 1;
  return `pet_${Date.now()}_${petIdCounter}`;
}

export function genId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createDefaultPets(): Pet[] {
  return [
    {
      id: genPetId(),
      name: '团团',
      breed: 'ragdoll',
      hunger: 30,
      thirst: 30,
      health: 90,
      happiness: 80,
      cleanliness: 85,
      isSick: false,
      accessories: { hat: null, clothes: null, item: null },
    },
    {
      id: genPetId(),
      name: '蓝蓝',
      breed: 'british',
      hunger: 35,
      thirst: 25,
      health: 88,
      happiness: 75,
      cleanliness: 80,
      isSick: false,
      accessories: { hat: null, clothes: null, item: null },
    },
  ];
}

function createDefaultGarden(): { plots: GardenPlot[] } {
  return {
    plots: Array.from({ length: 6 }, () => ({
      seedId: null,
      plantedAt: null,
    })),
  };
}

/**
 * 奖励价目表（唯一权威来源）。
 *
 * 价格按「余额够就能兑」的口径设定，不再和每周学习星星上限挂钩。
 * 改价只改这里；已经存进本地缓存 / 云端的旧状态由 migrateRewardCatalog 覆盖，
 * 迁移只动 name/cost/icon，绝不碰 stars、bank 等余额字段。
 */
export const REWARD_CATALOG: Array<Pick<RewardItem, 'id' | 'name' | 'cost' | 'icon'>> = [
  { id: 'r1', name: '看动画片20分钟', cost: 200, icon: '📺' },
  { id: 'r2', name: '去公园玩', cost: 300, icon: '🌳' },
  { id: 'r3', name: '选一个小玩具', cost: 500, icon: '🧸' },
  { id: 'r4', name: '吃一次冰激凌', cost: 300, icon: '🍦' },
  { id: 'r5', name: '去游乐场', cost: 1000, icon: '🎡' },
  { id: 'r6', name: '睡前多讲一个故事', cost: 10, icon: '📖' },
];

function createDefaultRewards(): RewardItem[] {
  return REWARD_CATALOG.map((r) => ({ ...r, claimed: false }));
}

/**
 * 把已存在的状态里的奖励项对齐到 REWARD_CATALOG。
 * - 同 id：覆盖名称/价格/图标，保留 claimed、claimedDate
 * - 缺失项：补进列表
 * - 用户自己加的（不在 catalog 里的 id）：原样保留，不删
 * 返回值表示是否有改动，方便调用方决定是否回写。
 */
export function migrateRewardCatalog(state: AppState): boolean {
  if (!Array.isArray(state.rewards)) {
    state.rewards = createDefaultRewards();
    return true;
  }
  let changed = false;
  for (const item of REWARD_CATALOG) {
    const existing = state.rewards.find((r) => r.id === item.id);
    if (!existing) {
      state.rewards.push({ ...item, claimed: false });
      changed = true;
      continue;
    }
    if (existing.name !== item.name || existing.cost !== item.cost || existing.icon !== item.icon) {
      existing.name = item.name;
      existing.cost = item.cost;
      existing.icon = item.icon;
      changed = true;
    }
  }
  return changed;
}

/**
 * 旧数据兼容：补齐新版本新增的字段。
 *
 * 只做「补缺」，绝不改余额、不改已有记录 —— 迁移一旦动了钱，
 * 家长就再也说不清账了。
 */
export function migrateAppState(state: AppState): boolean {
  let changed = false;

  if (!Array.isArray(state.sideIncomeLog)) {
    state.sideIncomeLog = [];
    changed = true;
  }
  if (!Array.isArray(state.answerRecords)) {
    state.answerRecords = [];
    changed = true;
  }
  if (!state.itemLog || typeof state.itemLog !== 'object') {
    state.itemLog = {};
    changed = true;
  }
  if (!Array.isArray(state.thinkingLog)) {
    state.thinkingLog = [];
    changed = true;
  }
  if (!Array.isArray(state.conjectureLog)) {
    state.conjectureLog = [];
    changed = true;
  }
  // 老数据补「第一次达标日」：已知至少在 last 那天就掌握了，
  // 不补的话，她下周重做一遍旧题，周报会把它算成「本周新掌握」。
  if (state.itemLog && typeof state.itemLog === 'object') {
    for (const m of Object.values(state.itemLog)) {
      if (m && !m.maAt && m.streak >= 2 && (m.sdays ?? 1) >= 2 && m.last) {
        m.maAt = m.last;
        changed = true;
      }
    }
  }
  if (!state.journalGradeOverride || typeof state.journalGradeOverride !== 'object') {
    state.journalGradeOverride = {};
    changed = true;
  }
  // 花园地块数量固定 6 块，旧版本可能少于 6
  if (state.garden && Array.isArray(state.garden.plots) && state.garden.plots.length < 6) {
    while (state.garden.plots.length < 6) {
      state.garden.plots.push({ seedId: null, plantedAt: null });
    }
    changed = true;
  }
  // 宠物配饰：老版本存的是商城 id（acc_clo_uniform / acc_item_star），
  // 渲染层认的是 scarf / uniform / star_toy 这种纯 key，这里统一洗一遍。
  if (Array.isArray(state.pets)) {
    for (const pet of state.pets) {
      const acc = pet?.accessories;
      if (!acc) continue;
      for (const slot of ['hat', 'clothes', 'item'] as const) {
        const raw = acc[slot];
        if (!raw) continue;
        let key = raw.replace(/^acc_/, '').replace(/^(hat|clo|clothes|item)_/, '');
        if (slot === 'item' && key === 'star') key = 'star_toy';
        if (key !== raw) {
          acc[slot] = key;
          changed = true;
        }
      }
    }
  }
  if (state.scriptVariant !== 'simplified' && state.scriptVariant !== 'traditional') {
    state.scriptVariant = 'simplified';
    changed = true;
  }
  if (state.parentLocale !== 'en' && state.parentLocale !== 'zh') {
    state.parentLocale = 'en';
    changed = true;
  }
  if (state.readingLevel !== 'starter' && state.readingLevel !== 'g2') {
    state.readingLevel = 'starter';
    changed = true;
  }
  if (state.planTier !== 'free' && state.planTier !== 'family_pass') {
    state.planTier = 'free';
    changed = true;
  }
  return changed;
}

export function createDefaultState(familyCode: string): AppState {
  return {
    familyCode,
    childName: 'Little Star',
    avatar: '🌟',
    stars: 50,
    pets: createDefaultPets(),
    bank: {
      checking: 0,
      fixed: 0,
      fixedInterestRate: 0.05,
    },
    talent: {
      language: 0,
      math: 0,
      english: 0,
      memory: 0,
      logic: 0,
      creativity: 0,
      music: 0,
      sports: 0,
    },
    talentAssessmentDone: false,
    journals: [],
    rewards: createDefaultRewards(),
    garden: createDefaultGarden(),
    inventory: [],
    answerRecords: [],
    sideIncomeLog: [],
    voiceNotes: [],
    parentReview: {},
    stickers: [],
    lastBackupDate: '',
    lastVetCheckDate: '',
    scriptVariant: 'simplified',
    parentLocale: 'en',
    readingLevel: 'starter',
    planTier: 'free',
    createdAt: new Date().toISOString(),
    rev: 0,
  };
}

export function todayStr(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function weekLabel(d = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(d);
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const date = new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)));
  const weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const year = date.getUTCFullYear();
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Weekday = jan4.getUTCDay() || 7;
  const firstMonday = new Date(jan4);
  firstMonday.setUTCDate(jan4.getUTCDate() - jan4Weekday + 1);
  const week = Math.floor((date.getTime() - firstMonday.getTime()) / 604800000) + 1;
  return `${year}-W${String(week).padStart(2, '0')}`;
}
