// Learning content data for the app

// ============ 识字 — 辨字 (character discrimination) ============
export interface CharacterQuestion {
  id: string;
  character: string;
  options: string[];
  answer: string;
  hint: string;
}

export const characterQuestions: CharacterQuestion[] = [
  { id: 'c1', character: '日', options: ['太阳', '月亮', '星星', '云朵'], answer: '太阳', hint: '天空中亮亮的，白天出现' },
  { id: 'c2', character: '月', options: ['太阳', '月亮', '星星', '云朵'], answer: '月亮', hint: '夜空中弯弯的' },
  { id: 'c3', character: '木', options: ['木头', '水', '火', '土'], answer: '木头', hint: '从树上来的' },
  { id: 'c4', character: '水', options: ['木头', '水', '火', '土'], answer: '水', hint: '喝的，透明的' },
  { id: 'c5', character: '火', options: ['木头', '水', '火', '土'], answer: '火', hint: '热热的，红色的' },
  { id: 'c6', character: '山', options: ['山', '河', '海', '湖'], answer: '山', hint: '高高的，尖尖的' },
  { id: 'c7', character: '口', options: ['嘴巴', '鼻子', '眼睛', '耳朵'], answer: '嘴巴', hint: '用来吃饭说话的' },
  { id: 'c8', character: '手', options: ['手', '脚', '头', '身体'], answer: '手', hint: '用来拿东西的' },
  { id: 'c9', character: '目', options: ['嘴巴', '鼻子', '眼睛', '耳朵'], answer: '眼睛', hint: '用来看东西的' },
  { id: 'c10', character: '耳', options: ['嘴巴', '鼻子', '眼睛', '耳朵'], answer: '耳朵', hint: '用来听声音的' },
  { id: 'c11', character: '田', options: ['田地', '房子', '马路', '花园'], answer: '田地', hint: '种庄稼的地方' },
  { id: 'c12', character: '林', options: ['一片树', '一片水', '一片山', '一片云'], answer: '一片树', hint: '很多树在一起' },
  { id: 'c13', character: '的', options: ['蓝蓝（ ）天空', '快活（ ）飞', '笑（ ）开心', '步子（ ）迈'], answer: '蓝蓝（ ）天空', hint: '白勺「的」后面通常接名词' },
  { id: 'c14', character: '地', options: ['快活（ ）飞', '蓝蓝（ ）天空', '笑（ ）开心', '漂亮（ ）花'], answer: '快活（ ）飞', hint: '土也「地」后面通常接动作' },
  { id: 'c15', character: '得', options: ['笑（ ）露小牙', '蓝蓝（ ）天', '大声（ ）读', '红红（ ）脸'], answer: '笑（ ）露小牙', hint: '双人「得」前面是动作，后面写怎么样' },
  { id: 'c16', character: '己', options: ['自（ ）做', '（ ）经停了', '（ ）蛇年', '（ ）前'], answer: '自（ ）做', hint: '「自己」的「己」开口不封口' },
  { id: 'c17', character: '已', options: ['（ ）经停了', '自（ ）做', '（ ）蛇年', '（ ）外'], answer: '（ ）经停了', hint: '「已经」的「已」竖弯钩出头半封口' },
  { id: 'c18', character: '记', options: ['（ ）在笔记本上', '（ ）经停了', '自（ ）做', '遵（ ）守法'], answer: '（ ）在笔记本上', hint: '言字旁「记」表示记住、记录、笔记' },
  { id: 'c19', character: '在', options: ['留（ ）教室', '（ ）算一遍', '（ ）见', '一（ ）提醒'], answer: '留（ ）教室', hint: '「在」表示在某个地方或正在做某事' },
  { id: 'c20', character: '再', options: ['（ ）算一遍', '留（ ）家里', '现（ ）', '正（ ）看书'], answer: '（ ）算一遍', hint: '「再」表示又一次、第二次' },
  { id: 'c21', character: '做', options: ['（ ）早操', '（ ）业本', '（ ）位卡', '（ ）下'], answer: '（ ）早操', hint: '「做」常用于做动作、做事、做操' },
  { id: 'c22', character: '作', options: ['（ ）业本', '（ ）早操', '（ ）手工', '（ ）饭'], answer: '（ ）业本', hint: '「作」常组成词语，如作业、作文、作品' },
  { id: 'c23', character: '座', options: ['让（ ）位', '请（ ）下', '（ ）早操', '（ ）作业'], answer: '让（ ）位', hint: '广字头的「座」指地方、座位或一座山' },
  { id: 'c24', character: '进', options: ['开（ ）隧道', '很（ ）的路', '最（ ）几天', '亲（ ）'], answer: '开（ ）隧道', hint: '走之旁「进」表示从外面往里去或向前' },
  { id: 'c25', character: '近', options: ['离公园很（ ）', '走（ ）教室', '（ ）入公园', '前（ ）'], answer: '离公园很（ ）', hint: '「近」表示距离不远、时间不久' },
  { id: 'c26', character: '像', options: ['好（ ）绵羊', '气（ ）台', '大（ ）鼻子', '（ ）前走'], answer: '好（ ）绵羊', hint: '单人旁「像」表示好像、肖像' },
  { id: 'c27', character: '象', options: ['气（ ）台', '好（ ）绵羊', '（ ）妈妈一样', '画（ ）'], answer: '气（ ）台', hint: '「象」指大象、气象、景象' },
  { id: 'c28', character: '园', options: ['果（ ）里', '又大又（ ）', '（ ）桌', '（ ）月'], answer: '果（ ）里', hint: '大口框里一个「元」，指花园、果园等地方' },
  { id: 'c29', character: '圆', options: ['又大又（ ）', '果（ ）里', '公（ ）', '花（ ）'], answer: '又大又（ ）', hint: '大口框里一个「员」，指圆圆的形状' },
  { id: 'c30', character: '戴', options: ['（ ）红领巾', '（ ）水壶', '海（ ）', '（ ）着弟弟'], answer: '（ ）红领巾', hint: '把帽子、红领巾、眼镜等加在头脸上用「戴」' },
  { id: 'c31', character: '带', options: ['（ ）小水壶', '（ ）红领巾', '（ ）帽子', '（ ）眼镜'], answer: '（ ）小水壶', hint: '随身拿着或领着人走用「带」' },
  { id: 'c32', character: '颗', options: ['一（ ）鹅卵石', '一（ ）梧桐树', '一（ ）小树苗', '一（ ）大柳树'], answer: '一（ ）鹅卵石', hint: '页字旁「颗」多用于颗粒状、圆圆的小东西' },
];

// ============ 多音字 (multi-pronunciation characters) ============
export interface PolyphoneQuestion {
  id: string;
  character: string;
  pronunciations: { pinyin: string; context: string }[];
  question: string;
  options: string[];
  answer: string;
}

export const polyphoneQuestions: PolyphoneQuestion[] = [
  {
    id: 'p1',
    character: '长',
    pronunciations: [
      { pinyin: 'cháng', context: '很长' },
      { pinyin: 'zhǎng', context: '长大' },
    ],
    question: '"长高了"的"长"读什么？',
    options: ['cháng', 'zhǎng', 'chǎng', 'zhàng'],
    answer: 'zhǎng',
  },
  {
    id: 'p2',
    character: '行',
    pronunciations: [
      { pinyin: 'xíng', context: '行走' },
      { pinyin: 'háng', context: '银行' },
    ],
    question: '"银行"的"行"读什么？',
    options: ['xíng', 'háng', 'hàng', 'xìng'],
    answer: 'háng',
  },
  {
    id: 'p3',
    character: '好',
    pronunciations: [
      { pinyin: 'hǎo', context: '好人' },
      { pinyin: 'hào', context: '爱好' },
    ],
    question: '"爱好"的"好"读什么？',
    options: ['hǎo', 'hào', 'hǎng', 'hāo'],
    answer: 'hào',
  },
  {
    id: 'p4',
    character: '乐',
    pronunciations: [
      { pinyin: 'lè', context: '快乐' },
      { pinyin: 'yuè', context: '音乐' },
    ],
    question: '"音乐"的"乐"读什么？',
    options: ['lè', 'yuè', 'lě', 'yuě'],
    answer: 'yuè',
  },
  {
    id: 'p5',
    character: '重',
    pronunciations: [
      { pinyin: 'zhòng', context: '很重' },
      { pinyin: 'chóng', context: '重新' },
    ],
    question: '"重新"的"重"读什么？',
    options: ['zhòng', 'chóng', 'zòng', 'chòng'],
    answer: 'chóng',
  },
  {
    id: 'p6',
    character: '少',
    pronunciations: [
      { pinyin: 'shǎo', context: '多少' },
      { pinyin: 'shào', context: '少年' },
    ],
    question: '"少年"的"少"读什么？',
    options: ['shǎo', 'shào', 'shǎng', 'shāo'],
    answer: 'shào',
  },
  {
    id: 'p7',
    character: '还',
    pronunciations: [
      { pinyin: 'hái', context: '还有' },
      { pinyin: 'huán', context: '还书' },
    ],
    question: '"还书"的"还"读什么？',
    options: ['hái', 'huán', 'hǎi', 'huàn'],
    answer: 'huán',
  },
  {
    id: 'p8',
    character: '发',
    pronunciations: [
      { pinyin: 'fā', context: '发现' },
      { pinyin: 'fà', context: '头发' },
    ],
    question: '"头发"的"发"读什么？',
    options: ['fā', 'fà', 'fǎ', 'fá'],
    answer: 'fà',
  },
];

// ============ 阅读课文 ============
export interface ReadingLesson {
  id: string;
  category: 'textbook' | 'extracurricular' | 'logic';
  title: string;
  content: string;
  questions: { q: string; options: string[]; answer: string }[];
  starsReward: number;
}

export const readingLessons: ReadingLesson[] = [
  {
    id: 'r1',
    category: 'textbook',
    title: '春天来了',
    content: '春天来了，冰雪融化了。小草从地里钻出来，绿绿的。桃花开了，粉粉的。小燕子从南方飞回来了，在天上飞来飞去。小朋友们脱掉厚厚的冬衣，在草地上跑来跑去，开心极了。',
    questions: [
      { q: '小草是什么颜色的？', options: ['红色', '绿色', '黄色', '白色'], answer: '绿色' },
      { q: '谁从南方飞回来了？', options: ['小麻雀', '小燕子', '大雁', '蝴蝶'], answer: '小燕子' },
      { q: '桃花是什么颜色的？', options: ['红色', '粉色', '白色', '黄色'], answer: '粉色' },
    ],
    starsReward: 5,
  },
  {
    id: 'r2',
    category: 'textbook',
    title: '小蝌蚪找妈妈',
    content: '小蝌蚪大大的脑袋，黑灰色的身子，甩着长长的尾巴，在水里游来游去。他们看见鲤鱼妈妈在教小鲤鱼捕食，就迎上去问："鲤鱼阿姨，我们的妈妈在哪里？"鲤鱼妈妈说："你们的妈妈有四条腿，宽宽的嘴巴。"',
    questions: [
      { q: '小蝌蚪的脑袋是什么样的？', options: ['小小的', '大大的', '圆圆的', '尖尖的'], answer: '大大的' },
      { q: '小蝌蚪找谁问路了？', options: ['青蛙妈妈', '鲤鱼妈妈', '乌龟妈妈', '鱼爸爸'], answer: '鲤鱼妈妈' },
      { q: '妈妈有什么特征？', options: ['两条腿', '四条腿', '没有腿', '三条腿'], answer: '四条腿' },
    ],
    starsReward: 5,
  },
  {
    id: 'r3',
    category: 'extracurricular',
    title: '小王子和玫瑰花',
    content: '小王子的星球上有一朵玫瑰花。她非常美丽，但她很骄傲。她要小王子每天给她浇水，用玻璃罩保护她。小王子很爱她，但有时候不知道怎么照顾她。有一天小王子离开了星球，去别的星球旅行。',
    questions: [
      { q: '小王子的星球上有什么花？', options: ['向日葵', '玫瑰花', '百合花', '菊花'], answer: '玫瑰花' },
      { q: '玫瑰花是什么性格？', options: ['谦虚', '骄傲', '害羞', '温柔'], answer: '骄傲' },
      { q: '小王子最后做了什么？', options: ['留下来了', '离开了星球', '睡着了', '哭了'], answer: '离开了星球' },
    ],
    starsReward: 6,
  },
  {
    id: 'r4',
    category: 'logic',
    title: '谁在说谎',
    content: '小明、小红、小刚三个人中有一人打破了花瓶。小明说："不是我打破的。" 小红说："是小刚打破的。" 小刚说："小红在说谎。" 如果只有一个人说了真话，谁打破了花瓶？',
    questions: [
      { q: '谁说了真话？', options: ['小明', '小红', '小刚', '没人'], answer: '小刚' },
      { q: '谁打破了花瓶？', options: ['小明', '小红', '小刚', '没人'], answer: '小明' },
      { q: '如果小红说真话，小刚也应该怎样？', options: ['也说真话', '说谎', '沉默', '跑了'], answer: '说谎' },
    ],
    starsReward: 8,
  },
  {
    id: 'r5',
    category: 'logic',
    title: '排队问题',
    content: '小红排在队伍里，她前面有3个人，后面有2个人。请问这条队伍一共有多少人？',
    questions: [
      { q: '小红前面有几个人？', options: ['2个', '3个', '4个', '5个'], answer: '3个' },
      { q: '队伍一共有几人？', options: ['5人', '6人', '7人', '4人'], answer: '6人' },
      { q: '小红排第几？', options: ['第3', '第4', '第5', '第2'], answer: '第4' },
    ],
    starsReward: 7,
  },
  {
    id: 'r6',
    category: 'extracurricular',
    title: '乌鸦喝水',
    content: '一只乌鸦口渴了，到处找水喝。乌鸦看见一个瓶子，瓶子里有水。但是瓶子很高，瓶口很小，乌鸦喝不着水。怎么办呢？乌鸦看见旁边有许多小石子，它想出办法来了。乌鸦把小石子一个一个地衔起来，放到瓶子里。瓶子里的水渐渐升高，乌鸦就喝着水了。',
    questions: [
      { q: '乌鸦为什么喝不到水？', options: ['水太少了', '瓶子太高瓶口太小', '水太脏了', '瓶子太重'], answer: '瓶子太高瓶口太小' },
      { q: '乌鸦用了什么办法？', options: ['推倒瓶子', '放石子进去', '找别的瓶子', '用吸管'], answer: '放石子进去' },
      { q: '这个故事告诉我们什么？', options: ['要喝水', '要动脑筋', '要捡石头', '要飞高'], answer: '要动脑筋' },
    ],
    starsReward: 6,
  },
  {
    id: 'r7',
    category: 'extracurricular',
    title: '第一次烤饼干',
    content: '星期六上午，乐乐和妈妈在厨房里一起烤黄油饼干。乐乐先帮妈妈把面粉倒进大碗里，再加入软软的黄油和白糖，用刮刀拌成光滑的面团。接着，她拿出小星星形状和小熊形状的模具，在面饼上用力一压，烤盘里立刻排满了可爱的小饼干。妈妈把烤盘放进烤箱，定时十五分钟。没过多久，屋子里就飘出了香甜的味道。饼干出炉晾凉后，乐乐用小纸袋装了六块，端到对门送给王奶奶尝鲜。',
    questions: [
      { q: '乐乐和妈妈在什么时候烤饼干？', options: ['星期六上午', '星期天下午', '星期五晚上', '星期三中午'], answer: '星期六上午' },
      { q: '乐乐用了哪两种形状的模具压饼干？', options: ['小星星和小熊', '小花和小兔', '圆形和正方形', '月亮和小猫'], answer: '小星星和小熊' },
      { q: '饼干烤好后，乐乐装了几块送给对门的王奶奶？', options: ['四块', '六块', '十五块', '八块'], answer: '六块' },
    ],
    starsReward: 6,
  },
  {
    id: 'r8',
    category: 'extracurricular',
    title: '小水滴的旅行',
    content: '湖面上有一颗透明的小水滴，它每天都想出门去旅行。中午，暖暖的太阳公公照在湖面上，把水晒热了。小水滴的身体变得越来越轻，慢慢变成了看不见的水蒸气，悄悄飞上了高高的天空。到了高空，冷风吹过来，水蒸气变凉了，又聚成一群群微小的小水滴，抱在一起变成了一朵白白的云。云越飘越厚，里面的小水滴越聚越重，最后“噼里啪啦”变成雨点落下来，重新流进了小河和大湖里。',
    questions: [
      { q: '小水滴被太阳晒热后，变成了什么飞上天空？', options: ['看不见的水蒸气', '白白的雪花', '透明的小冰块', '大大的水泡'], answer: '看不见的水蒸气' },
      { q: '水蒸气到了高空遇到什么才又聚成小水滴？', options: ['太阳公公', '冷风', '大树', '闪电'], answer: '冷风' },
      { q: '云里的小水滴越聚越重后，最后变成了什么落下来？', options: ['雨点', '石头', '星星', '露珠'], answer: '雨点' },
    ],
    starsReward: 6,
  },
  {
    id: 'r9',
    category: 'extracurricular',
    title: '狮子和报恩的小老鼠',
    content: '炎热的下午，一头大狮子在树荫下呼呼大睡。一只调皮的小老鼠不小心跑过狮子的鼻子，把狮子吵醒了。狮子生气地一把按住小老鼠，张大嘴巴想吃掉它。小老鼠吓得发抖，连忙求饶说：“大王，求您放了我吧！说不定以后我也能帮上您的大忙呢。”狮子哈哈大笑，觉得小老鼠太渺小了，但还是松开爪子放它走了。几天后，狮子掉进了猎人设下的粗绳大网里，怎么挣扎也出不来。小老鼠听见吼声跑过来，用尖尖的牙齿一点一点咬断绳子，终于救出了大狮子。',
    questions: [
      { q: '小老鼠是怎么把正在睡觉的狮子吵醒的？', options: ['大声唱歌', '跑过狮子的鼻子', '往狮子身上扔石子', '拉狮子的尾巴'], answer: '跑过狮子的鼻子' },
      { q: '几天后，大狮子遇到了什么危险？', options: ['掉进了猎人的粗绳大网里', '迷路找不到家了', '踩到了尖尖的木刺', '掉进了深水坑'], answer: '掉进了猎人的粗绳大网里' },
      { q: '小老鼠是用什么方法救出大狮子的？', options: ['叫来森林里的猴子帮忙', '用尖尖的牙齿咬断绳子', '搬来大石头砸开网', '用树枝撬开网'], answer: '用尖尖的牙齿咬断绳子' },
    ],
    starsReward: 6,
  },
  {
    id: 'r10',
    category: 'extracurricular',
    title: '蚂蚁的小“奶牛”',
    content: '夏天在花园的嫩枝上，常常能看见许多小蚂蚁爬来爬去。它们可不是在晒太阳，而是在照顾自己的小“奶牛”。原来，树枝上住着一群绿色的蚜虫，蚜虫特别喜欢吸食植物的汁液。当蚂蚁饿了的时候，就会用头上的触角轻轻拍拍蚜虫的背。蚜虫感到痒痒的，就会分泌出甜甜的蜜露，蚂蚁马上大口喝起来。为了保护这些会产“甜牛奶”的小帮手，蚂蚁还会勇敢地把爱吃蚜虫的瓢虫赶走，帮蚜虫搬到更嫩的新树枝上去。',
    questions: [
      { q: '蚂蚁照顾的小“奶牛”其实是什么昆虫？', options: ['瓢虫', '蚜虫', '蜜蜂', '蝴蝶'], answer: '蚜虫' },
      { q: '蚂蚁用身体的哪个部位轻轻拍拍蚜虫，就能喝到甜蜜露？', options: ['后腿', '翅膀', '头上的触角', '前爪'], answer: '头上的触角' },
      { q: '为了保护蚜虫，蚂蚁会赶走谁？', options: ['爱吃蚜虫的瓢虫', '路过的蝴蝶', '天上的小鸟', '池塘里的青蛙'], answer: '爱吃蚜虫的瓢虫' },
    ],
    starsReward: 6,
  },
  {
    id: 'r11',
    category: 'extracurricular',
    title: '会“喝水”的纸巾',
    content: '周日下午，小禾在桌上摆了两个透明水杯。左边的杯子装满蓝色的水，右边的杯子是空的。她把一张厨房纸巾拧成细细的长条，一头浸在蓝水里，另一头搭进空杯子里。过了十分钟，神奇的事发生了：蓝色的水顺着纸巾一路往上爬，跨过杯口，一滴滴流进了空杯子里。妈妈笑着说，纸巾里藏着无数极细的小缝隙，就像一捆看不见的微小吸管，能把水拉着往前走。大树把土里的水送到高高的树梢，也是靠类似的小管道帮忙呢！',
    questions: [
      { q: '实验刚开始时，右边那个杯子里装着什么？', options: ['蓝色的水', '清水', '什么也没有（空的）', '小石子'], answer: '什么也没有（空的）' },
      { q: '纸巾能把蓝色的水拉到另一个杯子里，是因为纸巾里有？', options: ['很多极细的小缝隙', '藏着小电池', '涂了一层胶水', '外面包了塑料膜'], answer: '很多极细的小缝隙' },
      { q: '如果把纸巾换成一条光滑的塑料条，水还能爬过去吗？', options: ['能，而且爬得更快', '不能，因为塑料里没有吸水的小缝隙', '能，但会变成红色', '只有晚上才能爬过去'], answer: '不能，因为塑料里没有吸水的小缝隙' },
    ],
    starsReward: 7,
  },
  {
    id: 'r12',
    category: 'logic',
    title: '影子为什么变短了',
    content: '星期天，小宇在院子里玩“踩影子”游戏。早上八点，太阳刚刚斜斜地挂在东边的低空，小宇站在花坛边，发现自己的影子又细又长，几乎能伸到院门那儿。到了中午十二点，太阳升到了头顶高高的地方，小宇再低头一看，影子缩成短短的一小团，紧紧贴在脚边。傍晚五点，太阳快落到西边楼房后面时，小宇的影子又变长了，而且方向指着东边。小宇高兴地记下规律：太阳越低，影子越长；太阳越高，影子越短，而且影子总在太阳的反方向。',
    questions: [
      { q: '一天中，小宇在什么时候看到自己的影子最短？', options: ['早上八点', '中午十二点', '傍晚五点', '天黑以后'], answer: '中午十二点' },
      { q: '傍晚太阳快落到西边时，小宇的影子指向哪个方向？', options: ['西边', '东边', '脚底正下方', '南边'], answer: '东边' },
      { q: '按小宇发现的规律，如果太阳挂得很低，大树的影子会怎么样？', options: ['变得特别长', '变得特别短', '完全消失', '变成彩色'], answer: '变得特别长' },
    ],
    starsReward: 7,
  },
];

// ============ 英语跟读 ============
export interface EnglishSentence {
  id: string;
  text: string;
  translation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export const englishSentences: EnglishSentence[] = [
  { id: 'e1', text: 'Hello, how are you?', translation: '你好，你怎么样？', difficulty: 'easy' },
  { id: 'e2', text: 'I like apples.', translation: '我喜欢苹果。', difficulty: 'easy' },
  { id: 'e3', text: 'Good morning, teacher!', translation: '老师早上好！', difficulty: 'easy' },
  { id: 'e4', text: 'What is your name?', translation: '你叫什么名字？', difficulty: 'easy' },
  { id: 'e5', text: 'My name is Tom.', translation: '我的名字叫汤姆。', difficulty: 'easy' },
  { id: 'e6', text: 'I have a blue cat.', translation: '我有一只蓝色的猫。', difficulty: 'medium' },
  { id: 'e7', text: 'The sun is shining today.', translation: '今天阳光明媚。', difficulty: 'medium' },
  { id: 'e8', text: 'Can you help me, please?', translation: '你能帮帮我吗？', difficulty: 'medium' },
  { id: 'e9', text: 'She is reading a book in the library.', translation: '她正在图书馆里看书。', difficulty: 'hard' },
  { id: 'e10', text: 'My favorite subject is mathematics.', translation: '我最喜欢的科目是数学。', difficulty: 'hard' },
  { id: 'e11', text: 'I want to be a doctor when I grow up.', translation: '我长大后想当医生。', difficulty: 'hard' },
  { id: 'e12', text: 'The weather is nice today, let us go outside.', translation: '今天天气很好，我们出去玩吧。', difficulty: 'hard' },
  { id: 'e13', text: 'The snail walks on a green leaf.', translation: '蜗牛在一片绿叶上爬行。', difficulty: 'easy' },
  { id: 'e14', text: 'A big whale swims in the deep ocean.', translation: '一只大鲸鱼在深海里游泳。', difficulty: 'easy' },
  { id: 'e15', text: 'We can bake a sweet cake at home.', translation: '我们可以在家里烤一个甜蛋糕。', difficulty: 'easy' },
  { id: 'e16', text: 'Please close the garden gate.', translation: '请关上花园的大门。', difficulty: 'easy' },
  { id: 'e17', text: 'The bright sun makes a long shadow.', translation: '明亮的太阳照出长长的影子。', difficulty: 'easy' },
  { id: 'e18', text: 'Wash your hands with water and soap.', translation: '用清水和肥皂洗手。', difficulty: 'easy' },
  { id: 'e19', text: 'A seed needs soil and water to grow.', translation: '种子需要土壤和水才能生长。', difficulty: 'easy' },
  { id: 'e20', text: 'Look at the stars in the dark sky.', translation: '看夜空里的星星。', difficulty: 'easy' },
  { id: 'e21', text: 'First, read the story carefully.', translation: '首先，认真读一遍故事。', difficulty: 'medium' },
  { id: 'e22', text: 'Next, find the main idea of the text.', translation: '接着，找出短文的中心意思。', difficulty: 'medium' },
  { id: 'e23', text: 'Can you share your idea with the class?', translation: '你能和全班同学分享你的想法吗？', difficulty: 'medium' },
  { id: 'e24', text: 'Let us compare these two pictures.', translation: '让我们比较一下这两张图画。', difficulty: 'medium' },
  { id: 'e25', text: 'I have a good question for you.', translation: '我有一个好问题想问你。', difficulty: 'medium' },
  { id: 'e26', text: 'Think carefully before you answer.', translation: '回答之前先仔细想一想。', difficulty: 'medium' },
  { id: 'e27', text: 'These two books are not the same.', translation: '这两本书不一样。', difficulty: 'medium' },
  { id: 'e28', text: 'We learn new words every single day.', translation: '我们每天都学习新单词。', difficulty: 'medium' },
  { id: 'e29', text: 'Plants need sunlight because light helps them grow.', translation: '植物需要阳光，因为光能帮助它们生长。', difficulty: 'hard' },
  { id: 'e30', text: 'The roots take water from the wet soil.', translation: '植物的根从湿润的土壤里吸收水分。', difficulty: 'hard' },
  { id: 'e31', text: 'A magnet can pull small iron nails.', translation: '磁铁能吸起小铁钉。', difficulty: 'hard' },
  { id: 'e32', text: 'Ice melts into water when it gets warm.', translation: '冰变暖和时就会融化成水。', difficulty: 'hard' },
  { id: 'e33', text: 'The earth moves around the sun every year.', translation: '地球每年围绕太阳转动。', difficulty: 'hard' },
  { id: 'e34', text: 'Every insect has six legs on its body.', translation: '每只昆虫身体上都有六条腿。', difficulty: 'hard' },
  { id: 'e35', text: 'We measure the table with a long ruler.', translation: '我们用长尺子量一量桌子。', difficulty: 'hard' },
  { id: 'e36', text: 'I like science because we can explore nature.', translation: '我喜欢科学，因为我们可以探索大自然。', difficulty: 'hard' },
  { id: 'e37', text: 'Excuse me, where is the science room?', translation: '请问，科学教室在哪里？', difficulty: 'easy' },
  { id: 'e38', text: 'Let us check our answer one more time.', translation: '让我们再检查一遍答案。', difficulty: 'medium' },
  { id: 'e39', text: 'Why does the shadow look shorter at noon?', translation: '为什么中午的影子看起来更短？', difficulty: 'hard' },
  { id: 'e40', text: 'I read every sentence before I choose.', translation: '我先读完每一句话再做选择。', difficulty: 'medium' },
  { id: 'e41', text: 'This red apple is heavier than that grape.', translation: '这个红苹果比那颗葡萄更重。', difficulty: 'medium' },
  { id: 'e42', text: 'We can solve the puzzle step by step.', translation: '我们可以一步一步解开这个谜题。', difficulty: 'hard' },
];

// ============ 天赋雷达测评 ============
export interface TalentQuestion {
  id: string;
  dimension: keyof import('@/types').TalentScore;
  question: string;
  options: { text: string; score: number }[];
}

export const talentQuestions: TalentQuestion[] = [
  {
    id: 't1', dimension: 'language',
    question: '你讲故事时，能用好听的词语吗？',
    options: [{ text: '能讲很长的故事', score: 10 }, { text: '能讲一点', score: 6 }, { text: '不太会', score: 3 }],
  },
  {
    id: 't2', dimension: 'math',
    question: '算数学题时，你觉得有趣吗？',
    options: [{ text: '很有趣，算得很快', score: 10 }, { text: '一般', score: 6 }, { text: '不太喜欢', score: 3 }],
  },
  {
    id: 't3', dimension: 'english',
    question: '学英语时，你能很快记住单词吗？',
    options: [{ text: '很快记住', score: 10 }, { text: '记一点', score: 6 }, { text: '记不住', score: 3 }],
  },
  {
    id: 't4', dimension: 'memory',
    question: '你看过的东西，能记住多少？',
    options: [{ text: '能记住很多细节', score: 10 }, { text: '记住一些', score: 6 }, { text: '容易忘', score: 3 }],
  },
  {
    id: 't5', dimension: 'logic',
    question: '遇到难题时，你善于想办法吗？',
    options: [{ text: '很爱想办法', score: 10 }, { text: '有时候会', score: 6 }, { text: '不太会', score: 3 }],
  },
  {
    id: 't6', dimension: 'creativity',
    question: '你喜欢画画或做手工吗？',
    options: [{ text: '很喜欢，很有创意', score: 10 }, { text: '一般', score: 6 }, { text: '不喜欢', score: 3 }],
  },
  {
    id: 't7', dimension: 'music',
    question: '听到音乐时，你会跟着唱或打拍子吗？',
    options: [{ text: '经常会', score: 10 }, { text: '有时候', score: 6 }, { text: '不会', score: 3 }],
  },
  {
    id: 't8', dimension: 'sports',
    question: '你喜欢运动和跑步吗？',
    options: [{ text: '很喜欢', score: 10 }, { text: '一般', score: 6 }, { text: '不喜欢', score: 3 }],
  },
];

// ============ 商店物品 ============
export const shopItems: import('@/types').ShopItemDef[] = [
  { id: 'food1', name: '猫粮', type: 'food', cost: 8, icon: '🍖', description: '减少饥饿值30', effect: { hunger: -30 } },
  { id: 'food2', name: '小鱼干', type: 'food', cost: 12, icon: '🐟', description: '减少饥饿值40，增加快乐10', effect: { hunger: -40, happiness: 10 } },
  { id: 'drink1', name: '清水', type: 'drink', cost: 4, icon: '💧', description: '减少口渴值30', effect: { thirst: -30 } },
  { id: 'drink2', name: '牛奶', type: 'drink', cost: 9, icon: '🥛', description: '减少口渴值35，增加健康5', effect: { thirst: -35, health: 5 } },
  { id: 'med1', name: '感冒药', type: 'medicine', cost: 22, icon: '💊', description: '治疗生病', effect: { health: 30 } },
  { id: 'med2', name: '维生素', type: 'medicine', cost: 16, icon: '💉', description: '增加健康20', effect: { health: 20 } },
  { id: 'checkup1', name: '体检套餐', type: 'checkup', cost: 14, icon: '🩺', description: '全面体检，预防疾病', effect: { health: 10 } },
  { id: 'toy1', name: '毛线球', type: 'toy', cost: 13, icon: '🧶', description: '增加快乐值25', effect: { happiness: 25 } },
  { id: 'toy2', name: '逗猫棒', type: 'toy', cost: 16, icon: '🎀', description: '增加快乐值30', effect: { happiness: 30 } },
  { id: 'clean1', name: '小刷子', type: 'toy', cost: 4, icon: '🧽', description: '刷毛洗澡，清洁度 +25', effect: { cleanliness: 25 } },
  { id: 'clean2', name: '泡泡浴', type: 'toy', cost: 8, icon: '🛁', description: '洗个澡，清洁度 +50，快乐 +5', effect: { cleanliness: 50, happiness: 5 } },
  { id: 'acc_hat_crown', name: '皇冠', type: 'accessory', cost: 30, icon: '👑', description: '给宠物戴的皇冠', accessorySlot: 'hat' },
  { id: 'acc_hat_cap', name: '棒球帽', type: 'accessory', cost: 15, icon: '🧢', description: '给宠物戴的帽子', accessorySlot: 'hat' },
  { id: 'acc_hat_bow', name: '蝴蝶结', type: 'accessory', cost: 12, icon: '🎀', description: '可爱的蝴蝶结', accessorySlot: 'hat' },
  { id: 'acc_hat_santa', name: '圣诞帽', type: 'accessory', cost: 20, icon: '🎅', description: '节日限定', accessorySlot: 'hat' },
  { id: 'acc_clo_scarf', name: '围巾', type: 'accessory', cost: 18, icon: '🧣', description: '保暖围巾', accessorySlot: 'clothes' },
  { id: 'acc_clo_cape', name: '披风', type: 'accessory', cost: 25, icon: '🦸', description: '超级英雄披风', accessorySlot: 'clothes' },
  { id: 'acc_clo_sweater', name: '毛衣', type: 'accessory', cost: 20, icon: '👕', description: '温暖毛衣', accessorySlot: 'clothes' },
  { id: 'acc_clo_uniform', name: '校服', type: 'accessory', cost: 22, icon: '🎓', description: '小学校服', accessorySlot: 'clothes' },
  { id: 'acc_item_ball', name: '小皮球', type: 'accessory', cost: 10, icon: '⚽', description: '玩的小球', accessorySlot: 'item' },
  { id: 'acc_item_fish', name: '小鱼玩具', type: 'accessory', cost: 8, icon: '🐠', description: '小鱼玩具', accessorySlot: 'item' },
  { id: 'acc_item_star', name: '星星玩具', type: 'accessory', cost: 12, icon: '⭐', description: '闪亮的星星', accessorySlot: 'item' },
  { id: 'acc_item_umbrella', name: '小伞', type: 'accessory', cost: 15, icon: '☂️', description: '可爱的小伞', accessorySlot: 'item' },
];

// Garden seeds
export interface SeedType {
  id: string;
  name: string;
  emoji: string;
  growthDays: number;
  starReward: number;
}

export const seedTypes: SeedType[] = [
  { id: 'sunflower', name: '向日葵', emoji: '🌻', growthDays: 2, starReward: 8 },
  { id: 'rose', name: '玫瑰', emoji: '🌹', growthDays: 3, starReward: 12 },
  { id: 'tulip', name: '郁金香', emoji: '🌷', growthDays: 2, starReward: 7 },
  { id: 'cactus', name: '仙人掌', emoji: '🌵', growthDays: 5, starReward: 20 },
  { id: 'daisy', name: '雏菊', emoji: '🌼', growthDays: 1, starReward: 5 },
];
