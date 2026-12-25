import type { StudioStageType } from '@/types';
import { evaluateJournal, type JournalEvaluation } from '@/lib/journalGrading';

export interface StudioStageMeta {
  id: StudioStageType;
  name: string;
  shortName: string;
  emoji: string;
  tagline: string;
  badgeColor: string;
  bgGradient: string;
  borderColor: string;
}

export interface StudioPrompt {
  id: string;
  stage: StudioStageType;
  title: string;
  brief: string;
  cueCards: [string, string, string];
  cueStarters: [string, string, string];
}

export interface ExpressionBadge {
  id: 'confidence' | 'structure' | 'vivid' | 'impact';
  icon: string;
  label: string;
  earned: boolean;
  hint: string;
}

export interface StudioEvaluation {
  base: JournalEvaluation;
  finalScore: number;
  badges: ExpressionBadge[];
  audienceCheers: { speaker: string; text: string }[];
  headline: string;
}

export const STUDIO_STAGES: StudioStageMeta[] = [
  {
    id: 'news',
    name: '小岛新闻台',
    shortName: '小主播',
    emoji: '🎙️',
    tagline: '60 秒播报新鲜事 · 练观察与开场',
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
    bgGradient: 'from-sky-50 to-cyan-50',
    borderColor: 'border-sky-200',
  },
  {
    id: 'pitch',
    name: '小老板路演',
    shortName: '小老板',
    emoji: '💡',
    tagline: '3 句话说服听众 · 练说服与财商',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    bgGradient: 'from-amber-50 to-orange-50',
    borderColor: 'border-amber-200',
  },
  {
    id: 'story',
    name: '故事大导演',
    shortName: '小导演',
    emoji: '🎬',
    tagline: '抽 3 张卡编故事 · 练想象与画面感',
    badgeColor: 'bg-violet-100 text-violet-800 border-violet-200',
    bgGradient: 'from-violet-50 to-fuchsia-50',
    borderColor: 'border-violet-200',
  },
  {
    id: 'debate',
    name: '小小辩论官',
    shortName: '辩论官',
    emoji: '⚖️',
    tagline: '亮观点摆理由 · 练逻辑与思辨',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    bgGradient: 'from-emerald-50 to-teal-50',
    borderColor: 'border-emerald-200',
  },
];

export function getStageMeta(stage?: StudioStageType): StudioStageMeta {
  return STUDIO_STAGES.find((s) => s.id === stage) ?? STUDIO_STAGES[0];
}

export const STUDIO_PROMPTS: StudioPrompt[] = [
  // 🎙️ 小岛新闻台（10 个）
  {
    id: 'news-1',
    stage: 'news',
    title: '放学路上的神秘发现',
    brief: '欢迎来到小岛新闻台！播报一件你最近在路上或校园里发现的新鲜事吧。',
    cueCards: ['① 主播问好亮新闻', '② 讲清看到的新奇画面', '③ 主播的一句小点评'],
    cueStarters: ['大家好，欢迎收看小星星新闻！今天我要播报', '我仔细一看，发现', '主播我觉得这件事真是太有趣了，因为'],
  },
  {
    id: 'news-2',
    stage: 'news',
    title: '家里今天的头号大新闻',
    brief: '假如家里有一份报纸，今天最值得上头版头条的是什么事？',
    cueCards: ['① 播报头版标题', '② 事情是怎么发生的', '③ 大家的心情怎么样'],
    cueStarters: ['各位观众好，今天我们家的头号大新闻是', '事情是这样的，当时', '最后大家都觉得'],
  },
  {
    id: 'news-3',
    stage: 'news',
    title: '团团和蓝蓝的秘密日常',
    brief: '小记者潜伏观察！向大家播报小猫团团和蓝蓝今天在干嘛。',
    cueCards: ['① 介绍今天的主角', '② 它们做了什么可爱举动', '③ 你想对它们说的话'],
    cueStarters: ['小岛快讯！今天我们的主角是团团和蓝蓝，', '我发现它们一会儿', '如果我是小猫，我一定会'],
  },
  {
    id: 'news-4',
    stage: 'news',
    title: '本周最让我骄傲的 10 秒钟',
    brief: '不用大事，哪怕是自己整理书包、解出一道难题，都可以上新闻！',
    cueCards: ['① 播报高光时刻', '② 当时遇到什么小困难', '③ 成功后的心情'],
    cueStarters: ['今天要播报一条骄傲快讯：这周我学会了', '一开始有点难，接着我', '完成以后我心里特别'],
  },
  {
    id: 'news-5',
    stage: 'news',
    title: '如果今天给天气打分',
    brief: '小小天气预报员上线！播报今天的天气，顺便推荐一个最适合玩的活动。',
    cueCards: ['① 播报今天的天气画面', '② 推荐最适合玩的事', '③ 提醒观众注意什么'],
    cueStarters: ['大家好，欢迎收看小岛天气预报！今天外面', '这样的天气最适合去', '提醒各位小朋友出门记得'],
  },
  {
    id: 'news-6',
    stage: 'news',
    title: '美食频道：我最爱的一道菜',
    brief: '化身美食小主播，把你最近吃过最好吃的一样东西介绍给听众流口水！',
    cueCards: ['① 介绍美食名字和样子', '② 咬下去是什么味道', '③ 推荐指数几颗星'],
    cueStarters: ['美食频道开播啦！今天推荐的美食是', '它看起来圆圆的香喷喷的，吃起来像', '我给它打五颗星，因为'],
  },
  {
    id: 'news-7',
    stage: 'news',
    title: '校园课间十分钟现场直播',
    brief: '把麦克风递到课间操场，直播同学们最爱玩的游戏！',
    cueCards: ['① 直播现场在哪里', '② 大家正在玩什么', '③ 最搞笑的一个瞬间'],
    cueStarters: ['我现在正在学校操场为大家现场直播！课间的时候', '同学们先是', '最让人开心的是'],
  },
  {
    id: 'news-8',
    stage: 'news',
    title: '好书/好动画片 30 秒安利',
    brief: '向小岛居民推荐一本你最近看过超棒的书或动画片，别剧透结局哦！',
    cueCards: ['① 推荐的作品叫什么', '② 里面最喜欢的角色是谁', '③ 为什么值得大家看'],
    cueStarters: ['各位观众，今天我要强烈推荐', '里面的主角特别勇敢，有一次', '推荐大家一定要看，因为'],
  },
  {
    id: 'news-9',
    stage: 'news',
    title: '夸夸榜：我想表扬一个人',
    brief: '今天新闻台特设「夸夸榜」！公开表扬一个帮过你或让你感动的人。',
    cueCards: ['① 今天要表扬谁', '② 他/她做了一件什么事', '③ 你想送给他/她一句话'],
    cueStarters: ['欢迎来到小岛夸夸榜！今天我要表扬', '那天我正好', '我想大声对他说：'],
  },
  {
    id: 'news-10',
    stage: 'news',
    title: '周末快乐预告片',
    brief: '向全家人播报你最期待的周末计划，像电影预告片一样精彩！',
    cueCards: ['① 这个周末最想干嘛', '② 准备怎么安排顺序', '③ 邀请家人一起加入'],
    cueStarters: ['周末预告片来啦！这个周末我最想', '我们可以先去', '大家准备好一起出发了吗？'],
  },

  // 💡 小老板 60 秒路演（10 个）
  {
    id: 'pitch-1',
    stage: 'pitch',
    title: '申请周末家庭特权！',
    brief: '小老板上线！用 3 句话说服爸爸妈妈同意你一个周末愿望（比如去公园、晚睡 15 分钟）。',
    cueCards: ['① 亮出你的申请方案', '② 说出 2 个对全家都好的理由', '③ 承诺你会做到什么'],
    cueStarters: ['各位家长评委好，我想申请一个周末特权：', '同意这个方案有两个好处，第一', '如果通过，我保证先认真'],
  },
  {
    id: 'pitch-2',
    stage: 'pitch',
    title: '推销我发明的超级书包',
    brief: '你发明了一款魔法书包，60 秒内让团团和蓝蓝忍不住下单！',
    cueCards: ['① 介绍产品的酷炫名字', '② 它能帮小朋友解决什么烦恼', '③ 喊出你的广告金句'],
    cueStarters: ['大家好，我发明了一款超级书包，名字叫', '它最神奇的地方是可以帮大家', '心动了吗？快来支持我吧！'],
  },
  {
    id: 'pitch-3',
    stage: 'pitch',
    title: '我设计的「自动叠被子机器人」',
    brief: '早上不想叠被子？向投资人（爸爸妈妈）路演你的家庭小发明！',
    cueCards: ['① 这个机器人长什么样', '② 它工作时有什么绝活', '③ 为什么每家都需要一台'],
    cueStarters: ['今天我要推销我的新发明——自动叠被子机器人，它看起来像', '每天早上它先', '有了它，全家人再也不用'],
  },
  {
    id: 'pitch-4',
    stage: 'pitch',
    title: '竞选小岛宠物店店长',
    brief: '小星星岛要选一位宠物店店长照顾团团和蓝蓝，发表你的竞选演讲！',
    cueCards: ['① 亮出你的竞选宣言', '② 你有哪些照顾小动物的本领', '③ 当选后的第一个计划'],
    cueStarters: ['大家好，我要竞选小岛宠物店店长！', '我特别擅长照顾小猫，因为我平时', '如果选我当选，我第一件事就是'],
  },
  {
    id: 'pitch-5',
    stage: 'pitch',
    title: '设计一款全校爆火的新零食',
    brief: '既要超好吃又要健康不蛀牙！介绍一下你的独家新零食吧。',
    cueCards: ['① 零食名字和神奇口味', '② 为什么吃了既开心又健康', '③ 定价几颗星星最划算'],
    cueStarters: ['小老板新品发布！我研发的新零食叫', '它吃起来香甜脆脆的，而且里面', '只要五颗星星就能买到，快投我一票！'],
  },
  {
    id: 'pitch-6',
    stage: 'pitch',
    title: '我给小星星岛提一条新点子',
    brief: '假如你是小星星学习岛的小小产品经理，你最想在岛上加什么好玩的功能？',
    cueCards: ['① 我想新增的新功能', '② 小朋友玩起来会多开心', '③ 怎么保证大家不沉迷护眼'],
    cueStarters: ['如果我是小星星岛的设计师，我最想加上', '这样大家每天学习完就可以', '而且玩到时间就会提醒休息，真是太棒了！'],
  },
  {
    id: 'pitch-7',
    stage: 'pitch',
    title: '开一家「快乐游乐场」招商啦',
    brief: '你要在岛上建一座独一无二的游乐场，介绍最吸引人的 2 个项目！',
    cueCards: ['① 游乐场叫什么名字', '② 最刺激/最好玩的项目是什么', '③ 欢迎大家来玩的邀请语'],
    cueStarters: ['欢迎来到我设计的游乐场，它叫做', '一进大门就能看到两个超级好玩的项目：先玩', '周末带上好朋友一起来玩吧！'],
  },
  {
    id: 'pitch-8',
    stage: 'pitch',
    title: '小小理财师：我的星星攒钱计划',
    brief: '结合你的小金库，讲讲你准备攒星星兑换什么大目标，怎么规划花钱？',
    cueCards: ['① 我最想攒钱兑换的大目标', '② 我打算怎么赚、怎么存定期', '③ 为什么值得耐心等待'],
    cueStarters: ['大家好，我是小小理财师！我最近的攒星目标是', '我打算先存一部分进小金库赚利息，接着', '虽然要等几天，但是我相信'],
  },
  {
    id: 'pitch-9',
    stage: 'pitch',
    title: '把家里一件旧玩具卖出高价',
    brief: '挑一件你身边的玩具或文具，当一次超级主播帮它找到新主人！',
    cueCards: ['① 介绍它的外形和特点', '② 讲一个它陪你的好玩玩法', '③ 为什么买到它超值'],
    cueStarters: ['直播间的朋友们看过来！今天介绍的宝贝是', '它不仅长得特别可爱，还可以用来', '拥有它你一定会每天都开心！'],
  },
  {
    id: 'pitch-10',
    stage: 'pitch',
    title: '给学校设计一节「最想上的课」',
    brief: '校长请你设计一节每周五下午的新课程，说说课上玩什么、学什么！',
    cueCards: ['① 这节神秘课程叫什么', '② 课上大家怎么动手玩', '③ 上完课能收获什么本领'],
    cueStarters: ['校长好！我提议周五下午新增一节超级课，叫做', '上课的时候同学们先', '这样大家既玩得开心，又能学到'],
  },

  // 🎬 故事大导演（10 个）
  {
    id: 'story-1',
    stage: 'story',
    title: '抽卡编故事：会飞的书包 + 蓝蓝 + 下雨天',
    brief: '大导演开拍！把「会飞的书包」「蓝蓝」「下雨天」3 张卡串成一个迷你故事！',
    cueCards: ['① 下雨天发生了什么开头', '② 书包和蓝蓝遇到什么意外', '③ 神奇又搞笑的大结局'],
    cueStarters: ['有一天外面下着大雨，蓝蓝突然发现书包长出了翅膀，', '接着他们飞到半空中，竟然遇到', '最后书包稳稳落下来，大家都笑得'],
  },
  {
    id: 'story-2',
    stage: 'story',
    title: '抽卡编故事：魔法橡皮 + 团团 + 恐龙岛',
    brief: '把「魔法橡皮」「团团」「恐龙岛」放进你的 45 秒小电影里！',
    cueCards: ['① 怎么意外闯进了恐龙岛', '② 魔法橡皮派上了什么大用场', '③ 团团怎么平安回家的'],
    cueStarters: ['今天团团捡到一块闪闪发光的魔法橡皮，一擦竟然到了恐龙岛！', '突然一只大恐龙走过来，团团赶紧用橡皮', '最后团团开心地带着秘密回到了家，觉得'],
  },
  {
    id: 'story-3',
    stage: 'story',
    title: '抽卡编故事：会说话的铅笔 + 数学题 + 星星糖',
    brief: '铅笔半夜突然开口说话了！编一段让人笑出声的童话吧。',
    cueCards: ['① 铅笔开口说的第一句话', '② 它帮你变出了什么惊喜', '③ 第二天早上发生了什么'],
    cueStarters: ['晚上写完作业，我的铅笔突然跳起来对我说：', '接着它像魔术师一样画出', '第二天早上我一看桌子，发现'],
  },
  {
    id: 'story-4',
    stage: 'story',
    title: '抽卡编故事：缩小手电筒 + 花园 + 小蚂蚁',
    brief: '你被缩小成一颗豆子那么大，掉进了花园里！讲讲你的奇幻大冒险！',
    cueCards: ['① 变小后看到的奇特风景', '② 认识了哪位昆虫新朋友', '③ 怎么变回原来的大小'],
    cueStarters: ['我按了一下缩小手电筒，一下子变得像蚂蚁一样小，落在了花园里！', '草叶像大树一样高，一只热心的小蚂蚁带我', '最后我顺利变大了，心想'],
  },
  {
    id: 'story-5',
    stage: 'story',
    title: '抽卡编故事：时间暂停表 + 冰淇淋 + 妈妈',
    brief: '如果你有一块能让全世界暂停 5 分钟的手表，故事会怎么发展？',
    cueCards: ['① 什么时候按下了暂停键', '② 5 分钟里偷偷做了什么好事', '③ 时间恢复后大家的反应'],
    cueStarters: ['星期六下午，我偷偷按下了时间暂停表，全世界瞬间定住了！', '我先是像小精灵一样帮妈妈', '五分钟后时间恢复，妈妈惊讶地说：'],
  },
  {
    id: 'story-6',
    stage: 'story',
    title: '抽卡编故事：云朵电梯 + 月亮 + 小猫开派对',
    brief: '坐上软绵绵的云朵电梯直达月亮，团团和蓝蓝正在开派对！',
    cueCards: ['① 坐云朵电梯上天的感觉', '② 月亮派对上有什么好吃好玩的', '③ 带着什么礼物回到地球'],
    cueStarters: ['晚上我推开窗户，坐上软绵绵的云朵电梯飞向了月亮！', '月亮上团团和蓝蓝正在开派对，大家一边', '离开前月亮送给我一颗小星星，我开心极了！'],
  },
  {
    id: 'story-7',
    stage: 'story',
    title: '如果我是小猫一天',
    brief: '一觉醒来你和家里的猫咪互换了身体，这一天你会干什么调皮事？',
    cueCards: ['① 早上发现变成小猫的反应', '② 白天最想尝试的 2 件事', '③ 变回小朋友后的感悟'],
    cueStarters: ['今天早上我一照镜子，竟然变成了一只毛茸茸的小猫！', '我先轻轻跳上窗台晒太阳，接着又', '当小猫虽然好玩，不过最后我还是觉得'],
  },
  {
    id: 'story-8',
    stage: 'story',
    title: '抽卡编故事：海底校车 + 会唱歌的鲸鱼 + 藏宝箱',
    brief: '今天校车一头扎进了大海！导演请讲出最精彩的海底冒险。',
    cueCards: ['① 海底校车窗外看到了什么', '② 鲸鱼带来了什么线索', '③ 打开藏宝箱里面竟然是…'],
    cueStarters: ['嘟嘟！今天我们的校车变成了潜水艇，开进了蓝蓝的大海！', '一条会唱歌的大鲸鱼游过来，带着我们找到', '打开宝箱一看，里面竟然不是金币，而是'],
  },
  {
    id: 'story-9',
    stage: 'story',
    title: '帮童话改个爆笑新结局',
    brief: '选一个你熟悉的故事（如小红帽、三只小猪、龟兔赛跑），改写一个反转结局！',
    cueCards: ['① 原来故事讲到哪里了', '② 突然发生什么大反转', '③ 这个新结局带给大家什么道理'],
    cueStarters: ['今天我要给龟兔赛跑改一个新结局！比赛进行到一半的时候，', '没想到兔子并没有睡觉，而是', '最后他们俩明白了一个道理：'],
  },
  {
    id: 'story-10',
    stage: 'story',
    title: '抽卡编故事：隐身斗篷 + 图书馆 + 调皮字母',
    brief: '披上隐身斗篷去图书馆，发现书里的字全都跑出来玩捉迷藏啦！',
    cueCards: ['① 披上斗篷偷偷溜进图书馆', '② 书里的字在干什么捣蛋事', '③ 你怎么帮它们回到书本里'],
    cueStarters: ['我披上隐身斗篷走进安静的图书馆，突然看见书里的字全都跳了出来！', '它们一会儿躲在书架后面，一会儿', '后来我想到一个好办法，终于把它们请回了书里。'],
  },

  // ⚖️ 小小辩论官（10 个）
  {
    id: 'debate-1',
    stage: 'debate',
    title: '作业应该全部交给机器人写吗？',
    brief: '正方：太爽了省时间！反方：那自己就变笨啦！你站哪一边？',
    cueCards: ['① 亮明我支持哪一边', '② 说出 1–2 个硬核理由', '③ 举一个生活中的例子'],
    cueStarters: ['关于作业要不要交给机器人，我支持', '因为如果', '举个例子，就像平时'],
  },
  {
    id: 'debate-2',
    stage: 'debate',
    title: '养一只温顺的小恐龙，还是养小猫？',
    brief: '如果法律允许养小恐龙，你会选小恐龙还是团团/蓝蓝？说出理由！',
    cueCards: ['① 我的选择是…', '② 它比另一种好在哪里', '③ 怎么解决养它的小麻烦'],
    cueStarters: ['如果可以二选一，我一定会选', '因为一方面它特别', '就算遇到小麻烦，我也可以'],
  },
  {
    id: 'debate-3',
    stage: 'debate',
    title: '小学生应该自己管零花钱吗？',
    brief: '有人说孩子会乱花钱，有人说管钱能学财商！小小辩论官怎么看？',
    cueCards: ['① 亮明我的立场', '② 为什么这样更好', '③ 给出一条靠谱的小规则'],
    cueStarters: ['我认为小学生应该自己管理一点零花钱，', '因为这样不仅能学会算账，还能', '只要和爸爸妈妈约定好'],
  },
  {
    id: 'debate-4',
    stage: 'debate',
    title: '超能力二选一：会飞 vs 会隐身',
    brief: '只能选一种超能力用一年，选会飞还是会隐身？说服台下听众！',
    cueCards: ['① 我选哪种超能力', '② 我最想用它做什么事', '③ 为什么它比另一个更实用'],
    cueStarters: ['如果只能选一种超能力，我毫不犹豫选', '因为有了它，我就能先去', '而且我觉得它比另一种更有用，因为'],
  },
  {
    id: 'debate-5',
    stage: 'debate',
    title: '周末应该完全自由玩，还是留 20 分钟学习？',
    brief: '结合你自己的体验，说说周末怎么安排最开心又不焦虑！',
    cueCards: ['① 我的观点是…', '② 这样做有什么好处', '③ 剩下的时间怎么玩最爽'],
    cueStarters: ['我觉得周末最好是', '因为每天只要花二十分钟，就可以', '学完以后就能安心痛快地去'],
  },
  {
    id: 'debate-6',
    stage: 'debate',
    title: '一年四季里，哪个季节最棒？',
    brief: '春天花开、夏天游泳、秋天落叶、冬天堆雪人——为你最爱的季节拉票！',
    cueCards: ['① 我为哪个季节投票', '② 它最美的画面是什么', '③ 在这个季节最开心的一件事'],
    cueStarters: ['四季里面我最喜欢的季节是', '一到这个时候，到处都像', '而且我最喜欢和家人一起'],
  },
  {
    id: 'debate-7',
    stage: 'debate',
    title: '看纸质绘本好，还是看电子平板好？',
    brief: '两种方式各有优点！说说你的真实看法。',
    cueCards: ['① 我更喜欢哪一种', '② 它的 2 个明显优点', '③ 另一种什么时候用也很好'],
    cueStarters: ['比起另一种，我更喜欢', '因为首先它', '不过有时候用另一种也不错，只要'],
  },
  {
    id: 'debate-8',
    stage: 'debate',
    title: '如果能穿越：去恐龙时代还是去 100 年后？',
    brief: '时光机只剩一张单程往返票！你想看过去还是看未来？',
    cueCards: ['① 我想去的时代', '② 最想亲眼看到的画面', '③ 想带回什么纪念品'],
    cueStarters: ['如果时光机可以出发，我想去', '我最想亲眼看看那里是不是', '回来之前我还要带回一件特别的礼物：'],
  },
  {
    id: 'debate-9',
    stage: 'debate',
    title: '当班长好，还是当自由小队员好？',
    brief: '当班长责任大，当小队员更轻松——你更愿意当哪一个？',
    cueCards: ['① 我更想当哪一个', '② 为什么适合我的性格', '③ 我能帮班级做什么贡献'],
    cueStarters: ['在班级里，我更愿意当', '因为我觉得', '不管是不是班长，我都会'],
  },
  {
    id: 'debate-10',
    stage: 'debate',
    title: '朋友不小心弄坏了我的心爱玩具，该怎么办？',
    brief: 'Alpha 社交情商大考验！既保护自己的感受，又智慧处理友谊。',
    cueCards: ['① 我当时的真实心情', '② 我会怎么心平气和地沟通', '③ 我们一起怎么解决'],
    cueStarters: ['如果好朋友不小心弄坏了我的玩具，我一开始肯定会有点难过，', '但是我会先深呼吸，接着告诉他', '最后我们可以一起'],
  },
];

export function getPromptsByStage(stage: StudioStageType): StudioPrompt[] {
  return STUDIO_PROMPTS.filter((p) => p.stage === stage);
}

/** 根据日期挑一个今日推荐通告（保证每天不重样） */
export function getDailyPrompt(stage: StudioStageType, offset = 0): StudioPrompt {
  const list = getPromptsByStage(stage);
  const dayNum = Math.floor(Date.now() / 86400000);
  const idx = ((dayNum + offset) % list.length + list.length) % list.length;
  return list[idx];
}

/**
 * 评估演播厅表现：复用 journalGrading，升级为 Alpha 4 维表达徽章 + 观众席喝彩
 * 若孩子真开口录了 >=8 秒但设备不支持语音转文字，也给予保底肯定，不打击表达积极性。
 */
export function evaluateStudioPerformance(
  rawText: string,
  audioDurationSec = 0,
): StudioEvaluation {
  const base = evaluateJournal(rawText);
  const cleanLen = rawText.replace(/\s/g, '').length;

  // 若有真实录音（>=8s），给予开口表达加分（最高封顶 100）
  const voiceBonus = audioDurationSec >= 20 ? 10 : audioDurationSec >= 8 ? 6 : 0;
  // 纯录音兜底：如果没转出文字但认真说了 >=10 秒，保底 72 分（3星）
  const rawScore = cleanLen < 10 && audioDurationSec >= 8
    ? Math.min(82, 66 + Math.floor(audioDurationSec / 3))
    : Math.min(100, base.score + voiceBonus);

  const [dContent, dStyle, dOrder, dEmotion] = base.dimensions;

  const badges: ExpressionBadge[] = [
    {
      id: 'confidence',
      icon: '🎤',
      label: '自信开麦',
      earned: audioDurationSec >= 8 || cleanLen >= 30,
      hint: audioDurationSec >= 8 ? `勇敢开口播报了 ${audioDurationSec} 秒！` : '字数充实，敢说敢表达！',
    },
    {
      id: 'structure',
      icon: '🧩',
      label: '条理清晰',
      earned: (dOrder?.score ?? 0) >= 14 || (dContent?.score ?? 0) >= 20,
      hint: (dOrder?.score ?? 0) >= 14 ? '用上了顺序或因果词，听众一听就懂' : '下次试着用「先…接着…最后…」',
    },
    {
      id: 'vivid',
      icon: '🎨',
      label: '有画面感',
      earned: (dStyle?.score ?? 0) >= 13,
      hint: (dStyle?.score ?? 0) >= 13 ? '描写生动，像在放小电影一样！' : '加一个形容词或「像…一样」更有画面',
    },
    {
      id: 'impact',
      icon: '❤️',
      label: '打动观众',
      earned: (dEmotion?.score ?? 0) >= 12 || audioDurationSec >= 18,
      hint: (dEmotion?.score ?? 0) >= 12 ? '说出了真实感受和想法，台下掌声雷动！' : '结尾加上自己的小感受更打动人',
    },
  ];

  const earnedCount = badges.filter((b) => b.earned).length;
  const audienceCheers: { speaker: string; text: string }[] = [
    {
      speaker: '团团',
      text: audioDurationSec >= 8
        ? `哇！声音好响亮，听了 ${audioDurationSec} 秒意犹未尽～`
        : '太会讲啦，我竖起两只小耳朵全听进去啦！',
    },
    {
      speaker: '蓝蓝',
      text: badges[1].earned
        ? '讲得清清楚楚、有头有尾，给你送一朵小红花！'
        : '勇敢迈出第一步就是最棒的小主播，继续加油！',
    },
    {
      speaker: '星宝导演',
      text: earnedCount >= 3
        ? `全场起立鼓掌！拿下 ${earnedCount} 枚表达徽章，今晚最佳主播就是你！`
        : `收官成功！已点亮 ${earnedCount} 枚表达徽章，下次试试照着 3 张提词卡冲刺 4 枚全满！`,
    },
  ];

  const headline =
    rawScore >= 90
      ? '🏆 金话筒演说家'
      : rawScore >= 80
        ? '🌟 人气小主播'
        : rawScore >= 70
          ? '🎙️ 闪亮新星'
          : '🌱 勇敢开麦奖';

  return {
    base,
    finalScore: rawScore,
    badges,
    audienceCheers,
    headline,
  };
}
