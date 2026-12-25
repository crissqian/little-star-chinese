export type PetBreed = 'ragdoll' | 'british';

export type PetMood = 'happy' | 'normal' | 'sad' | 'sick' | 'hungry' | 'thirsty';

export interface Pet {
  id: string;
  name: string;
  breed: PetBreed;
  hunger: number;       // 0-100, 100 = starving
  thirst: number;       // 0-100, 100 = very thirsty
  health: number;       // 0-100, 100 = perfect
  happiness: number;    // 0-100, 100 = very happy
  cleanliness: number;  // 0-100
  isSick: boolean;
  sicknessReason?: string;
  lastVetVisit?: string;
  lastCheckup?: string;
  accessories: {
    hat?: string | null;
    clothes?: string | null;
    item?: string | null;
  };
}

/**
 * 一道题的作答记忆（按题库里的 id 记，例如 m01 / r21 / 某道辨字题）。
 * 用途：出题时避开「已经掌握」的题，并让熟题只能拿复习价。
 */
export interface ItemMemory {
  /** 答对次数 */
  c: number;
  /** 答错次数 */
  w: number;
  /** 连续答对次数（答错清零） */
  streak: number;
  /** 这一串连对横跨了几个不同的日子（判「隔天还会」用，旧数据缺省按 1 算） */
  sdays?: number;
  /** 最后一次作答日期 YYYY-MM-DD */
  last: string;
  /** 第一次达标的日期（连对 ≥2 且跨 ≥2 天）；旧数据没有，按「无法判断」处理 */
  maAt?: string;
  /**
   * 当天答对过几次（换天自动归零）。
   * 用来堵「重刷熟题」的套利：当天第 2 次答对只给半价，第 3 次起不给星。
   */
  ct?: number;
}

/** 「想一想」的一条提交记录：开放题没有标准答案，只记录她说了什么 */
export interface ConjectureRecord {
  id: string;
  /** YYYY-Www，用于「每周前 2 次发星」 */
  week: string;
  /** YYYY-MM-DD，用于「每天只能交 1 次」 */
  date: string;
  questionId: string;
  title: string;
  /** 她写的猜想原文 */
  text: string;
  /** 这次实际发了多少星（0 = 本周星已领满，只存笔记） */
  stars: number;
}

export interface ThinkingRecord {
  id: string;
  /** YYYY-Www，限定每周只有 2 道 */
  week: string;
  questionId: string;
  /** YYYY-MM-DD */
  date: string;
  /** 她写的想法原文 */
  text: string;
  /** 提交时到账的星（12） */
  stars: number;
  /** 家长「想得妙」追加的星（0 或 3） */
  bonus?: number;
}

export interface BankAccount {
  checking: number;     // 活期
  fixed: number;        // 定期
  fixedDepositDate?: string;
  fixedInterestRate: number;
  /** 上次结息日期（YYYY-MM-DD），每满 30 天结一次 5% */
  lastInterestDate?: string;
}

export interface TalentScore {
  language: number;
  math: number;
  english: number;
  memory: number;
  logic: number;
  creativity: number;
  music: number;
  sports: number;
}

export type StudioStageType = 'news' | 'pitch' | 'story' | 'debate';

export interface JournalEntry {
  id: string;
  weekLabel: string;      // e.g. "2026-W48"
  date: string;
  text: string;
  mood: string;
  hasVoice: boolean;
  /** 星光演播厅舞台类型（老周记缺省） */
  stageType?: StudioStageType;
  /** 星光演播厅通告主题 */
  promptTitle?: string;
  /** 关联的 VoiceNote ID，便于档案页一键回听 */
  voiceNoteId?: string;
  /** 播报录音时长（秒） */
  audioDurationSec?: number;
}

export interface RewardItem {
  id: string;
  name: string;
  cost: number;
  icon: string;
  claimed: boolean;
  claimedDate?: string;
}

export interface WeeklyRewardClaim {
  week: string;
  rewardId: string;
  claimedAt: string;
}

/** 兑换流水：余额够就能兑，不再限制每周次数，所以用流水代替「本周已兑换」标记 */
export interface RedeemRecord {
  id: string;
  rewardId: string;
  name: string;
  cost: number;
  at: string;
}

export interface GardenPlot {
  seedId: string | null;
  plantedAt: number | null;
}

export interface AnswerRecord {
  date: string;
  correct: number;
  wrong: number;
  starsEarned: number;
  starsLost: number;
  learningStarsEarned?: number;
  starsBySubject?: Partial<Record<'chinese' | 'reading' | 'english' | 'math', number>>;
  /** 每科当天对错数，供「每日三格」做诊断（老数据没有这个字段，按无样本处理） */
  bySubject?: Partial<Record<'chinese' | 'reading' | 'english' | 'math', { correct: number; wrong: number }>>;
  /** 每科当天「非口算」答对数，用于递减计价（口算不占主科目的降价名额） */
  slowCorrectBySubject?: Partial<Record<'chinese' | 'reading' | 'english' | 'math', number>>;
  /** 今天已经在口算热身里拿到过星的题数（第 6 题起不给星） */
  quickPaidToday?: number;
}

/**
 * 副业收入流水（周记 / 花园 / 利息 / 家长奖励）。
 * 每周副业收入上限按这张表重算，不额外存计数器 —— 有计数器就能被删除操作绕过。
 */
export interface SideIncomeRecord {
  id: string;
  /** YYYY-MM-DD（Asia/Shanghai） */
  date: string;
  /** YYYY-Www */
  week: string;
  source: 'journal' | 'garden' | 'interest' | 'parent';
  amount: number;
  /** 说明，例如「写周记 2026-W50」「收获玉米」 */
  note: string;
}

export interface ShopItemDef {
  id: string;
  name: string;
  type: 'food' | 'drink' | 'medicine' | 'checkup' | 'toy' | 'accessory';
  cost: number;
  icon: string;
  description: string;
  effect?: Partial<Pick<Pet, 'hunger' | 'thirst' | 'health' | 'happiness' | 'cleanliness'>>;
  accessorySlot?: 'hat' | 'clothes' | 'item';
}

export interface InventoryItem {
  itemId: string;
  quantity: number;
}

export interface VoiceNote {
  id: string;
  word: string;
  /** repeat=英语跟读片段（默认，老数据都按这个看）；journal=周记口述 */
  kind?: 'repeat' | 'journal';
  createdAt: string;
  durationMs: number;
  mime: string;
  dataUrl: string;
}

export interface AppState {
  familyCode: string;
  childName: string;
  avatar: string;
  stars: number;
  pets: Pet[];
  bank: BankAccount;
  talent: TalentScore;
  talentAssessmentDone: boolean;
  journals: JournalEntry[];
  rewards: RewardItem[];
  weeklyRewardClaim?: WeeklyRewardClaim;
  /** 最近的兑换记录，最新的在最前面 */
  redeemHistory?: RedeemRecord[];
  garden: { plots: GardenPlot[] };
  inventory: InventoryItem[];
  answerRecords: AnswerRecord[];
  /** 副业收入流水（周记/花园/利息/家长奖励），按周汇总后受 WEEKLY_SIDE_STAR_CAP 限制 */
  sideIncomeLog?: SideIncomeRecord[];
  /** 最近一次提交周记的日期（YYYY-MM-DD），用于「每天只能写一次」，删掉周记也不回滚 */
  journalSubmittedDate?: string;
  voiceNotes: VoiceNote[];
  parentReview: Record<string, 'good' | 'needs_work'>;
  stickers: string[];
  lastBackupDate: string;
  lastVetCheckDate: string;
  /** 宠物状态上次按天结算的日期（YYYY-MM-DD），用于补算漏掉的日子 */
  lastPetTick?: string;
  /** 每道题的作答记忆：用于「不重复出会的题」和掌握度判定 */
  itemLog?: Record<string, ItemMemory>;
  /** 「想一想」提交记录（每周 2 道开放题，独立 24 星池） */
  thinkingLog?: ThinkingRecord[];
  /** 「每日猜想」提交记录：题每天可写，每周前 2 次发星；写在 state 里防止换设备重复领 */
  conjectureLog?: ConjectureRecord[];
  /** 周记家长改分：weekLabel → 家长给的 1–5 星（覆盖自动评级的星数） */
  journalGradeOverride?: Record<string, number>;
  /** 今天的「每日三格」：只记孩子自己挑的那一格，其余每天自动算 */
  todayGrid?: { date: string; free?: 'chinese' | 'reading' | 'english' | 'math' };
  /** 家长副驾驶指定的优先强化科目（'auto' 或未设置则由 Agent 自动判断） */
  agentFocus?: 'auto' | 'chinese' | 'reading' | 'english' | 'math';
  /** 英语每日开放表达记录（date -> text） */
  openEnglishLog?: Record<string, string>;
  /** 花园每周小小设计师审美灵感记录（weekLabel -> text） */
  gardenDesignLog?: Record<string, string>;
  /** 海外华裔版偏好：简体 / 繁體（預設 simplified） */
  scriptVariant?: 'simplified' | 'traditional';
  /** 家长中心语言偏好：en（海外默认）/ zh */
  parentLocale?: 'en' | 'zh';
  /** 阅读与识字分级：starter（海外入门 100-300 字）/ g2（二年级完整题库） */
  readingLevel?: 'starter' | 'g2';
  /** COPPA 家长知情同意时间戳（ISO string） */
  coppaConsentAt?: string;
  /** 付费权益档位（free / family_pass） */
  planTier?: 'free' | 'family_pass';
  /** 权益激活时间（ISO string） */
  planActivatedAt?: string;
  /** 支付订单参考号（Creem / Lemon Squeezy / Paddle / Stripe） */
  planOrderRef?: string;
  createdAt: string;
  rev: number;
}
