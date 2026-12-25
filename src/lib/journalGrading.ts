/**
 * 小学二年级语文周记自动评判与指导（纯本地规则引擎，无需大模型）
 *
 * 评分维度（满分 100 分）：
 *   1. 内容完整（30分）：时间 / 人物 / 事情经过
 *   2. 好词好句（25分）：形容词、叠词、比喻、感叹/问句
 *   3. 条理标点（25分）：顺序/因果连接词、分句标点
 *   4. 真情实感（20分）：心情感受与有效字数
 */

export interface JournalEvaluation {
  score: number;
  grade: 'S' | 'A' | 'B' | 'C';
  title: string;
  good: string[];
  tips: string[];
  dimensions: {
    label: string;
    score: number;
    max: number;
  }[];
}

const TIME_WORDS = ['今天', '昨天', '前天', '这周', '周末', '星期', '周六', '周日', '早上', '上午', '中午', '下午', '晚上', '放学', '课间'];
const PEOPLE_WORDS = ['我', '妈妈', '爸爸', '爷爷', '奶奶', '外公', '外婆', '老师', '同学', '朋友', '哥哥', '姐姐', '弟弟', '妹妹', '小猫', '团团', '蓝蓝'];
const ACTION_WORDS = ['去', '做', '玩', '学', '看', '写', '画', '吃', '买', '帮', '跑', '跳', '读', '唱', '发现', '制作', '参加', '完成'];

const GOOD_ADJS = ['可爱', '美丽', '漂亮', '开心', '高兴', '快乐', '有趣', '好玩', '香甜', '温暖', '认真', '仔细', '勇敢', '神奇', '奇怪', '特别', '努力', '棒'];
const SIMILE_WORDS = ['像', '好像', '仿佛', '犹如', '一样'];
const CONNECTORS = ['首先', '先', '接着', '然后', '后来', '最后', '终于', '因为', '所以', '虽然', '但是', '不过', '而且', '一边'];
const FEELINGS = ['开心', '高兴', '快乐', '兴奋', '激动', '骄傲', '自豪', '难过', '伤心', '害怕', '紧张', '感动', '喜欢', '希望', '决定', '明白', '学到', '收获'];

export function evaluateJournal(rawText: string): JournalEvaluation {
  const text = rawText.trim();
  const cleanLen = text.replace(/\s/g, '').length;

  const good: string[] = [];
  const tips: string[] = [];

  // 1. 内容完整度（30分）
  const hasTime = TIME_WORDS.some((w) => text.includes(w));
  const peopleHits = PEOPLE_WORDS.filter((w) => text.includes(w));
  const actionHits = ACTION_WORDS.filter((w) => text.includes(w));
  let sContent = 8;
  if (hasTime) sContent += 8;
  if (peopleHits.length >= 1) sContent += 7;
  if (actionHits.length >= 2) sContent += 7;
  else if (actionHits.length === 1) sContent += 4;
  sContent = Math.min(30, sContent);

  if (hasTime && peopleHits.length >= 1) {
    good.push('写清楚了什么时候、谁在做什么，事情交代得很完整');
  } else {
    if (!hasTime) tips.push('开头可以加上时间词（比如「星期六上午」「今天放学后」），画面更清楚');
    if (peopleHits.length === 0) tips.push('写上「我和谁」一起做了这件事，故事会更生动');
  }

  // 2. 好词好句（25分）
  const adjHits = GOOD_ADJS.filter((w) => text.includes(w));
  const hasRedup = /([\u4e00-\u9fa5])\1/.test(text); // 叠词，如 绿油油 / 高高兴兴 / 红红的
  const hasSimile = SIMILE_WORDS.some((w) => text.includes(w));
  const hasExclaimOrQ = /[！？!?]/.test(text);

  let sStyle = 7;
  if (adjHits.length >= 2) sStyle += 7;
  else if (adjHits.length === 1) sStyle += 4;
  if (hasRedup) sStyle += 5;
  if (hasSimile) sStyle += 4;
  if (hasExclaimOrQ) sStyle += 2;
  sStyle = Math.min(25, sStyle);

  if (adjHits.length >= 1) {
    good.push(`用了生动的描写词（如「${adjHits.slice(0, 2).join('」「')}」）`);
  }
  if (hasRedup) {
    good.push('用上了叠词，句子读起来很有节奏感');
  }
  if (hasSimile) {
    good.push('用上了打比方，画面感一下子出来啦');
  }
  if (adjHits.length === 0 && !hasSimile) {
    tips.push('试着用一个「像……一样」或颜色/形状词（比如「圆圆的」「香喷喷的」）');
  }

  // 3. 条理与标点（25分）
  const connHits = CONNECTORS.filter((w) => text.includes(w));
  const punctCount = (text.match(/[，。！？、；：,!?]/g) || []).length;
  let sOrder = 7;
  if (connHits.length >= 2) sOrder += 10;
  else if (connHits.length === 1) sOrder += 6;
  if (punctCount >= 3) sOrder += 8;
  else if (punctCount >= 1) sOrder += 4;
  sOrder = Math.min(25, sOrder);

  if (connHits.length >= 1) {
    good.push(`用上了连接词「${connHits.slice(0, 2).join('」「')}」，条理很清楚`);
  } else {
    tips.push('加上「先……接着……最后……」或「因为……所以……」，段落会更有条理');
  }
  if (punctCount < 2 && cleanLen >= 20) {
    tips.push('记得在停顿的地方加上逗号「，」和句号「。」哦');
  }

  // 4. 真情实感与篇幅（20分）
  const feelingHits = FEELINGS.filter((w) => text.includes(w));
  let sEmotion = 4;
  if (cleanLen >= 60) sEmotion += 8;
  else if (cleanLen >= 30) sEmotion += 6;
  else if (cleanLen >= 15) sEmotion += 3;

  if (feelingHits.length >= 1) sEmotion += 8;
  sEmotion = Math.min(20, sEmotion);

  if (feelingHits.length >= 1) {
    good.push(`写出了自己的真实感受（${feelingHits.slice(0, 2).join('、')}），很打动人`);
  } else {
    tips.push('结尾加一句自己的心情或收获（比如「我真开心，下次还想……」）会更棒');
  }

  if (good.length === 0) {
    good.push('勇敢把想说的话写出来就是最棒的开始！');
  }
  if (tips.length === 0) {
    tips.push('这篇周记已经很棒了，试着大声朗读一遍检查有没有错别字！');
  }

  const score = Math.min(100, sContent + sStyle + sOrder + sEmotion);
  const grade: JournalEvaluation['grade'] =
    score >= 88 ? 'S' : score >= 75 ? 'A' : score >= 60 ? 'B' : 'C';
  const title =
    grade === 'S'
      ? '小小大作家！'
      : grade === 'A'
        ? '写得很棒！'
        : grade === 'B'
          ? '继续加油，越来越好！'
          : '迈出第一步啦！';

  return {
    score,
    grade,
    title,
    good,
    tips,
    dimensions: [
      { label: '内容完整', score: sContent, max: 30 },
      { label: '好词好句', score: sStyle, max: 25 },
      { label: '条理标点', score: sOrder, max: 25 },
      { label: '真情实感', score: sEmotion, max: 20 },
    ],
  };
}
