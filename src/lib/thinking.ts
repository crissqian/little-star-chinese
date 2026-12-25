/**
 * 「想一想」——每周 2 道没有标准答案的开放题（2026-12-13 家长新增）
 *
 * 为什么要单独做一块，而不是在数学里加两道题：
 *   1) 数学 Tab 里的每一道题都有唯一正确答案，她习惯「先看选项再倒推」；
 *      开放题没有选项、没有答案，逼她用嘴或笔说清楚「我猜……因为……」。
 *   2) 单价必须高。基础题单价 2 星、口算 1 星、第 27 题起 0 星；
 *      这里一道 12 星 ≈ 6 道应用题 ≈ 20 道口算。她自己会算账，
 *      不用大人劝，自然会把时间挪到贵的那一类。
 *   3) 稀缺。一周只有 2 道，写完就没了，不会变成新的刷题场。
 *
 * 给星口径：
 *   提交（真的写出自己的想法，≥10 字）即 12 星，**不要求答对**。
 *   家长在家长中心点「想得妙」再 +3，一周最多 6 星。
 *   独立第四池：不进学习 420，也不进副业 100。
 */
import type { AppState, ThinkingRecord } from '@/types';
import { genId } from '@/lib/defaultState';
import { weekLabel } from '@/lib/defaultState';
import {
  THINKING_PER_WEEK,
  THINKING_STAR_REWARD,
  THINKING_PARENT_BONUS,
  WEEKLY_THINKING_STAR_CAP,
  WEEKLY_THINKING_BONUS_CAP,
} from '@/lib/economy';

/** 提交时至少写这么多字（去掉空格），否则「一个字」也能拿 12 星 */
export const THINKING_MIN_CHARS = 10;

export interface ThinkingQuestion {
  id: string;
  /** 卡片标题 */
  title: string;
  /** 题目正文 */
  prompt: string;
  /** 大人偷看用的小提示：怎么带她往下想 */
  hint: string;
}

/**
 * 题目池：全部「没有标准答案」，也不需要超纲知识，
 * 二年级能听懂、能说出一个猜想，就算回答。
 */
export const THINKING_QUESTIONS: ThinkingQuestion[] = [
  {
    id: 'q1',
    title: '数有尽头吗？',
    prompt: '1、2、3、4……一直数下去，会不会有一个「最大的数」，数到它就没有了？为什么？',
    hint: '可以问她：如果我说有一个最大的数，你能不能在它上面再加 1？',
  },
  {
    id: 'q2',
    title: '正方形能切成几块？',
    prompt: '一个正方形，剪成一样大的小三角形，最多你能剪出几种不同的剪法？',
    hint: '让她先画，再数；答案不唯一，能说出「为什么这些一样大」就够了。',
  },
  {
    id: 'q3',
    title: '1 加到 100',
    prompt: '1+2+3+……一直加到 100，除了一个一个加，还有没有更快的办法？说说你的招。',
    hint: '提示「首尾配对」：1+100、2+99……但不要求她一定想到。',
  },
  {
    id: 'q4',
    title: '为什么不能除以 0？',
    prompt: '12 个苹果平均分给 0 个人，每人分几个？为什么大人说「不能除以 0」？',
    hint: '让她用「分东西」和「乘法倒推」两种说法解释，能说出一种就算想过。',
  },
  {
    id: 'q5',
    title: '圆和方谁铺得满地？',
    prompt: '如果要用瓷砖铺满地面，正方形可以，圆形好像不行。为什么？那还有什么形状可以？',
    hint: '拿硬币在桌上摆一摆，比画图更直观。',
  },
  {
    id: 'q6',
    title: '对折 30 次有多高？',
    prompt: '一张纸对折 1 次变 2 层，对折 30 次有多少层？你猜它会有多厚？',
    hint: '重点不是算对，是让她感到「翻倍很吓人」，可以和楼房比一比。',
  },
  {
    id: 'q7',
    title: '先涨 10% 再降 10%',
    prompt: '一双鞋 100 元，先涨价 10%，再降价 10%，现在还是 100 元吗？为什么？',
    hint: '这是她自己零花钱会碰到的事，先猜再算。',
  },
  {
    id: 'q8',
    title: '握手要握几次？',
    prompt: '6 个人，每两个人都要握一次手，一共握几次？你是怎么数的？',
    hint: '让她用画点连线的方式数，重点在「不重复不漏」。',
  },
  {
    id: 'q9',
    title: '除以 0.5 会变大？',
    prompt: '一个数除以 0.5，结果会比原来大还是小？为什么「除以一个小数」反而变大？',
    hint: '用「8 块饼干，每半块一份，能分几份」来讲。',
  },
  {
    id: 'q10',
    title: '没有 0 的世界',
    prompt: '如果世界上从来没有「0」这个数字，生活会有什么麻烦？举两个例子。',
    hint: '从电梯楼层、体温计、钱包余额这些地方想。',
  },
  {
    id: 'q11',
    title: '一年为什么多一天？',
    prompt: '为什么差不多每 4 年，二月会多出一天？这一天是从哪里来的？',
    hint: '用「地球转一圈不是正好 365 天」来解释，允许她说不完整。',
  },
  {
    id: 'q12',
    title: '三角形有脾气',
    prompt: '为什么做风筝、搭架子都要用三角形，而不用四边形？你猜三角形有什么「脾气」？',
    hint: '用吸管和皮筋搭一个四边形推一推，再看三角形。',
  },
  {
    id: 'q13',
    title: '帮 AI 挑出假规律',
    prompt: '小机器人读完童话书说：「只要天上打雷，地面就会长出蘑菇，所以是蘑菇把雷叫来的！」你同意吗？谁才是因、谁才是果？',
    hint: '帮她区分「两件事先后发生」和「谁引起了谁」，用雨水浇花打比方。',
  },
  {
    id: 'q14',
    title: '星币不够怎么排顺序？',
    prompt: '周末小猫饿了要 3 颗星买小鱼干，花园买种子要 9 颗星，你还差 20 颗星就能换大礼盒了。如果你今天只赚了 12 颗星，你会怎么安排？为什么？',
    hint: '没有标准答案，只要能说出「先保什么、再存什么」的理由就很棒。',
  },
  {
    id: 'q15',
    title: '两句话谁更有画面感？',
    prompt: '描写夏天的傍晚，A 说「天黑了风很大」，B 说「晚风把云朵吹成了橘子汽水的颜色」。你更喜欢哪一句？如果你来写一句，你会把云朵比成什么？',
    hint: '鼓励她用颜色、味道或动物去比喻眼前的风景。',
  },
  {
    id: 'q16',
    title: '今天换你当小出题官',
    prompt: '今天不当答题的小朋友，换你当老师！请结合家里的水果或小猫，自己编一道「需要先加再减（或先乘再加）」的生活应用题，写下来晚上考妈妈！',
    hint: '能把已知条件和问题写完整，自己心里知道怎么算就满分。',
  },
  {
    id: 'q17',
    title: 'AI 算账错在哪？',
    prompt: '小机器人说：「一双袜子 5 块钱，买 3 送 1，所以 4 双一共要花 20 块钱！」它哪里算糊涂了？如果你是店长，实际应该收多少钱？',
    hint: '用手指头数一数「买 3 送 1」时，付钱的那 3 双和白送的那 1 双。',
  },
  {
    id: 'q18',
    title: '为什么好故事要有「小麻烦」？',
    prompt: '如果一个故事写「小猫起床吃了鱼，玩了一天，晚上睡觉了」，是不是有点无聊？你觉得故事里加一个什么「小麻烦」，才会让人一直想往下看？',
    hint: '比如鱼干不见了、迷路了、或者遇到一只不会说话的小鸟。',
  },
  {
    id: 'q19',
    title: '给房间留一点「空白」',
    prompt: '如果要重新布置你的小书桌，只能留下 3 样东西放在桌面上，你会留哪 3 样？为什么要把其他东西收进抽屉？',
    hint: '聊聊「眼睛看到空空的地方，心情会不会更静下来」的审美感受。',
  },
  {
    id: 'q20',
    title: '假如小猫会写周记',
    prompt: '今天换蓝蓝或团团来写一篇 3 句话的日记！猜猜在它眼里，今天你做过的哪件事让它最开心，或者哪件事让它觉得人类好搞笑？',
    hint: '站在小动物的视角看自己的一天，往往能写出特别可爱的话。',
  },
  {
    id: 'q21',
    title: '怎么向机器人点菜？',
    prompt: '如果家里来了一位只会听字面意思的机器厨师，你只说「给我做一份美味早餐」，它可能会把冰激凌和酱油炒在一起。你会给出哪 3 条清晰指令？',
    hint: '训练把模糊需求拆成「食材、温度、不能放什么」的具体规则。',
  },
  {
    id: 'q22',
    title: '20 分钟能比 2 小时更好吗？',
    prompt: '为什么有人坐书桌前 2 小时只写了半页纸，而有人专心 20 分钟就把三步任务做完去玩了？如果请你给磨蹭的小朋友提一个建议，你会说什么？',
    hint: '结合她自己的经验，说说「先定一个短闹钟」或者「一次只做一件事」。',
  },
  {
    id: 'q23',
    title: '最温柔的一种颜色',
    prompt: '闭上眼睛想一想，如果「妈妈的拥抱」或者「周末的早晨」是一种颜色和一种味道，你觉得是什么颜色、什么味道？为什么？',
    hint: '没有对错，纯粹锻炼对颜色、气味和情绪的感知力。',
  },
  {
    id: 'q24',
    title: '小金库要不要「借给朋友」？',
    prompt: '假如好朋友想借走你的 20 颗星星去买小猫帽子，约定下周还你 22 颗，你会借吗？借之前你会先问清楚哪 2 件事？',
    hint: '引导想想「万一对方下周忘了还怎么办」「自己这周急用怎么办」。',
  },
  {
    id: 'q25',
    title: '帮古诗换个现代画面',
    prompt: '读「小荷才露尖尖角，早有蜻蜓立上头」时，如果用手机拍一张照片，你会把镜头对准哪里？画面里要保留大片天空还是大片绿叶？',
    hint: '让孩子当小摄影师构图，感受古诗里的焦距与色彩对比。',
  },
  {
    id: 'q26',
    title: '机器人分不清真假的新闻',
    prompt: '网上传「只要每天吃 10 颗糖就能变聪明」，AI 把它转发了出来。作为小侦探，你会用哪 2 个办法去查证这是不是真的？',
    hint: '比如「问爸爸妈妈/医生」「看看是谁写的、有没有科学道理」。',
  },
  {
    id: 'q27',
    title: '如果一天不用电',
    prompt: '假如明天周日全小区停电一天（没有平板、电视、空调和电梯），你打算怎么把这一天安排得超级好玩？写出至少 2 个点子！',
    hint: '比如在阳台搭帐篷、用纸箱做玩具、或者玩影子游戏。',
  },
  {
    id: 'q28',
    title: '把缺点变成超能力',
    prompt: '如果一个小孩子做事特别慢、总是仔细看半天细节，大家说他「慢吞吞」。你在什么事情上反而觉得「慢一点仔细看」比「飞快做完」更厉害？',
    hint: '比如观察小蚂蚁、挑错字、检查数学题里的单位，帮孩子看到不同性格的价值。',
  },
  {
    id: 'q29',
    title: '设计一件「不让人迷路」的发明',
    prompt: '逛大商场或游乐园时小朋友容易跟丢。如果让你在鞋子、背包或手表上发明一个小小机关来防走丢，你会设计成什么样？',
    hint: '不用管技术能不能实现，只要说出怎么触发、怎么提醒大人就行。',
  },
  {
    id: 'q30',
    title: '为什么同一件事两个人说法不一样？',
    prompt: '下了一阵太阳雨，农民伯伯笑眯眯说「好雨」，刚洗完车的人却叹气说「真糟」。同一场雨为什么变出了两种心情？这让你想到什么？',
    hint: '理解「站的位置和需求不同，看到的感受就不同」。',
  },
  {
    id: 'q31',
    title: '给「零花钱」定一条家规',
    prompt: '如果每周给你 10 块钱零花钱，由你和妈妈一起定规则（比如多少存起来、多少可以马上买喜欢的小东西），你会怎么定？',
    hint: '鼓励自己提出比例，比如「一半存着等大玩具，一半自由花」。',
  },
  {
    id: 'q32',
    title: '大声读和心里默读',
    prompt: '读故事书时，大声念出来和在心里悄悄默读，哪一种让你更容易发现自己读错字了？哪一种让你读得更快？',
    hint: '结合平时逐句点读的体验，说说两种读法各自适合什么时候。',
  },
  {
    id: 'q33',
    title: '如果把错题变成小怪兽',
    prompt: '假如每一道做错的题都会变成一只捣蛋小怪兽，过 3 天再答对它就能把它收服变成好朋友。你想给你的错题小怪兽起个什么名字？怎么打败它？',
    hint: '用游戏化视角看待错题：错题不是丢脸，而是待收服的新伙伴。',
  },
  {
    id: 'q34',
    title: '挑出一段「太啰嗦」的话',
    prompt: '有人写日记：「今天早上我睁开眼睛，我从床上坐起来，我穿好左脚袜子又穿右脚袜子……」如果请你当小编辑，怎么把它删成一句清爽又有精神的话？',
    hint: '练习去掉流水账，留下最有趣的那一个动作。',
  },
  {
    id: 'q35',
    title: '假如你能听懂一种非人类的声音',
    prompt: '如果给你一天超能力，能听懂风、树叶、小猫或者铅笔里其中一种东西说话，你最想听谁说话？猜猜它会抱怨或夸奖你什么？',
    hint: '纯粹的想象力与共情训练，越具体越可爱。',
  },
  {
    id: 'q36',
    title: '给这学期的自己颁一个奖',
    prompt: '不许颁「考 100 分奖」，如果由你自己设计一个奖状发给最近的自己，你想叫它什么奖（比如「自己早起奖」「忍住不买坚持奖」）？写出获奖理由！',
    hint: '让孩子自己看见自己在自律、坚持、善良或创造上的闪光点。',
  },
];

function weekNumber(week: string): number {
  const m = /W(\d+)/.exec(week);
  return m ? Number(m[1]) : 0;
}

/** 本周的两道题（按周轮换，同一周内固定不变） */
export function weeklyThinkingQuestions(week = weekLabel()): ThinkingQuestion[] {
  const n = THINKING_QUESTIONS.length;
  if (n === 0) return [];
  const start = (weekNumber(week) * THINKING_PER_WEEK) % n;
  return Array.from({ length: THINKING_PER_WEEK }, (_, i) => THINKING_QUESTIONS[(start + i) % n]);
}

export function thinkingThisWeek(state: AppState, week = weekLabel()): ThinkingRecord[] {
  return (state.thinkingLog ?? []).filter((r) => r.week === week);
}

/** 本周「想一想」已经到账多少星（含家长追加） */
export function weekThinkingStars(state: AppState, week = weekLabel()): number {
  return thinkingThisWeek(state, week).reduce((sum, r) => sum + r.stars + (r.bonus ?? 0), 0);
}

export function thinkingSubmitted(state: AppState, questionId: string, week = weekLabel()): ThinkingRecord | undefined {
  return thinkingThisWeek(state, week).find((r) => r.questionId === questionId);
}

/** 本周还能不能领「想得妙」追加 */
export function thinkingBonusLeft(state: AppState, week = weekLabel()): number {
  const used = thinkingThisWeek(state, week).reduce((sum, r) => sum + (r.bonus ?? 0), 0);
  return Math.max(0, WEEKLY_THINKING_BONUS_CAP - used);
}

/**
 * 提交一个想法，返回实际到账的星。必须在 updateState 的 updater 内调用。
 * 同一个问题同一周只认一次；本周池满（24）就不再发。
 */
export function grantThinkingIdea(
  s: AppState,
  questionId: string,
  text: string,
  date = '',
): number {
  if (!Array.isArray(s.thinkingLog)) s.thinkingLog = [];
  const week = weekLabel(date ? new Date(`${date}T12:00:00Z`) : undefined);
  const clean = text.replace(/\s/g, '');
  if (clean.length < THINKING_MIN_CHARS) return 0;
  if (s.thinkingLog.some((r) => r.week === week && r.questionId === questionId)) return 0;

  const used = s.thinkingLog
    .filter((r) => r.week === week)
    .reduce((sum, r) => sum + r.stars + (r.bonus ?? 0), 0);
  const got = Math.max(0, Math.min(THINKING_STAR_REWARD, WEEKLY_THINKING_STAR_CAP - used));
  if (got <= 0) return 0;

  s.stars += got;
  s.thinkingLog.push({
    id: genId('think'),
    week,
    questionId,
    date: date || new Date().toISOString().slice(0, 10),
    text,
    stars: got,
    bonus: 0,
  });
  // 只留最近 12 周，避免云端 payload 变大
  if (s.thinkingLog.length > 60) s.thinkingLog = s.thinkingLog.slice(-60);
  return got;
}

/** 家长点「想得妙」，返回实际追加的星（一条只能加一次） */
export function grantThinkingBonus(s: AppState, recordId: string): number {
  const rec = (s.thinkingLog ?? []).find((r) => r.id === recordId);
  if (!rec) return 0;
  if ((rec.bonus ?? 0) > 0) return 0;
  const used = thinkingThisWeek(s, rec.week).reduce((sum, r) => sum + (r.bonus ?? 0), 0);
  const got = Math.max(0, Math.min(THINKING_PARENT_BONUS, WEEKLY_THINKING_BONUS_CAP - used));
  if (got <= 0) return 0;
  rec.bonus = got;
  s.stars += got;
  return got;
}
