import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { speakText } from '@/lib/speech';
import { recordAnswer } from '@/lib/useAppState';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import { playCorrectSound, playWrongSound, playCelebrateSound } from '@/lib/soundFx';
import { Volume2, ChevronLeft, Sparkles, Check, X, RotateCcw } from 'lucide-react';

interface PhonicsWord {
  w: string;
  zh: string;
  e: string;
  /** 音素切片，例如 ['c', 'a', 't'] 或 ['c', 'a_e', 'k'] */
  chunks: string[];
  /** 高亮核心规律所在下标 */
  focusIdx: number;
}

interface PhonicsUnit {
  id: string;
  pattern: string;
  ruleTip: string;
  familySuffix?: string;
  familyHeads?: string[];
  words: PhonicsWord[];
}

interface PhonicsStage {
  id: string;
  stageNum: string;
  title: string;
  subtitle: string;
  color: string;
  badgeBg: string;
  units: PhonicsUnit[];
}

export const PHONICS_STAGES: PhonicsStage[] = [
  {
    id: 'cvc',
    stageNum: '第 1 阶',
    title: '短元音 CVC 拼读',
    subtitle: 'a / e / i / o / u 五个短元音基础拼读',
    color: 'border-[#58CC02] bg-[#E9F9DB] text-[#3B8C00]',
    badgeBg: 'bg-[#58CC02]',
    units: [
      {
        id: 'short-a',
        pattern: '短元音 a',
        ruleTip: 'a 在中间通常张大嘴发 /æ/，像「cat · hat · bat」这样一拼就会读！',
        familySuffix: 'at',
        familyHeads: ['c', 'h', 'b', 'm'],
        words: [
          { w: 'cat', zh: '猫', e: '🐱', chunks: ['c', 'a', 't'], focusIdx: 1 },
          { w: 'hat', zh: '帽子', e: '🎩', chunks: ['h', 'a', 't'], focusIdx: 1 },
          { w: 'bat', zh: '蝙蝠', e: '🦇', chunks: ['b', 'a', 't'], focusIdx: 1 },
          { w: 'map', zh: '地图', e: '🗺️', chunks: ['m', 'a', 'p'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-e',
        pattern: '短元音 e',
        ruleTip: 'e 在中间发扁扁的 /e/，试试把声母和 -ed / -en 拼在一起！',
        familySuffix: 'en',
        familyHeads: ['p', 'h', 't', 'm'],
        words: [
          { w: 'bed', zh: '床', e: '🛏️', chunks: ['b', 'e', 'd'], focusIdx: 1 },
          { w: 'red', zh: '红色', e: '🔴', chunks: ['r', 'e', 'd'], focusIdx: 1 },
          { w: 'pen', zh: '钢笔', e: '🖊️', chunks: ['p', 'e', 'n'], focusIdx: 1 },
          { w: 'hen', zh: '母鸡', e: '🐔', chunks: ['h', 'e', 'n'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-i',
        pattern: '短元音 i',
        ruleTip: 'i 在中间发短促的 /ɪ/，像小猪 pig、大大的 big！',
        familySuffix: 'ig',
        familyHeads: ['p', 'b', 'd', 'w'],
        words: [
          { w: 'pig', zh: '小猪', e: '🐷', chunks: ['p', 'i', 'g'], focusIdx: 1 },
          { w: 'big', zh: '大的', e: '🐘', chunks: ['b', 'i', 'g'], focusIdx: 1 },
          { w: 'dig', zh: '挖土', e: '⛏️', chunks: ['d', 'i', 'g'], focusIdx: 1 },
          { w: 'win', zh: '赢了', e: '🏆', chunks: ['w', 'i', 'n'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-o',
        pattern: '短元音 o',
        ruleTip: 'o 在中间发圆圆的 /ɒ/，比如小狗 dog、青蛙 frog！',
        familySuffix: 'og',
        familyHeads: ['d', 'fr', 'l', 'f'],
        words: [
          { w: 'dog', zh: '小狗', e: '🐶', chunks: ['d', 'o', 'g'], focusIdx: 1 },
          { w: 'frog', zh: '青蛙', e: '🐸', chunks: ['fr', 'o', 'g'], focusIdx: 1 },
          { w: 'hot', zh: '热的', e: '🔥', chunks: ['h', 'o', 't'], focusIdx: 1 },
          { w: 'box', zh: '盒子', e: '📦', chunks: ['b', 'o', 'x'], focusIdx: 1 },
        ],
      },
      {
        id: 'short-u',
        pattern: '短元音 u',
        ruleTip: 'u 在中间发 /ʌ/，太阳 sun、跑步 run、小虫子 bug 都用它！',
        familySuffix: 'un',
        familyHeads: ['s', 'r', 'f', 'b'],
        words: [
          { w: 'sun', zh: '太阳', e: '☀️', chunks: ['s', 'u', 'n'], focusIdx: 1 },
          { w: 'run', zh: '跑步', e: '🏃', chunks: ['r', 'u', 'n'], focusIdx: 1 },
          { w: 'bug', zh: '虫子', e: '🐞', chunks: ['b', 'u', 'g'], focusIdx: 1 },
          { w: 'cup', zh: '杯子', e: '🥤', chunks: ['c', 'u', 'p'], focusIdx: 1 },
        ],
      },
    ],
  },
  {
    id: 'digraphs',
    stageNum: '第 2 阶',
    title: '辅音好朋友（Digraphs）',
    subtitle: 'sh / ch / th：两个字母发一个音；bl / cl / sn / st：连起来滑着读',
    color: 'border-[#1CB0F6] bg-[#DFF5FF] text-[#0B6FA4]',
    badgeBg: 'bg-[#1CB0F6]',
    units: [
      {
        id: 'sh',
        pattern: '字母组合 sh',
        ruleTip: 's 和 h 牵手发 /ʃ/，就像小声「嘘——」，在词头词尾都会出现！',
        words: [
          { w: 'ship', zh: '轮船', e: '🚢', chunks: ['sh', 'i', 'p'], focusIdx: 0 },
          { w: 'shop', zh: '商店', e: '🏪', chunks: ['sh', 'o', 'p'], focusIdx: 0 },
          { w: 'fish', zh: '鱼', e: '🐟', chunks: ['f', 'i', 'sh'], focusIdx: 2 },
          { w: 'dish', zh: '盘子', e: '🍽️', chunks: ['d', 'i', 'sh'], focusIdx: 2 },
        ],
      },
      {
        id: 'ch',
        pattern: '字母组合 ch',
        ruleTip: 'c 和 h 牵手发 /tʃ/，像小火车「切切切」的声音！',
        words: [
          { w: 'chin', zh: '下巴', e: '🙂', chunks: ['ch', 'i', 'n'], focusIdx: 0 },
          { w: 'chip', zh: '薯片', e: '🍟', chunks: ['ch', 'i', 'p'], focusIdx: 0 },
          { w: 'chat', zh: '聊天', e: '💬', chunks: ['ch', 'a', 't'], focusIdx: 0 },
          { w: 'lunch', zh: '午餐', e: '🍱', chunks: ['l', 'u', 'n', 'ch'], focusIdx: 3 },
        ],
      },
      {
        id: 'th',
        pattern: '字母组合 th',
        ruleTip: 't 和 h 牵手时，要记得轻轻咬住一点舌尖再吹气哦！',
        words: [
          { w: 'this', zh: '这个', e: '👇', chunks: ['th', 'i', 's'], focusIdx: 0 },
          { w: 'that', zh: '那个', e: '👉', chunks: ['th', 'a', 't'], focusIdx: 0 },
          { w: 'bath', zh: '洗澡', e: '🛁', chunks: ['b', 'a', 'th'], focusIdx: 2 },
          { w: 'math', zh: '数学', e: '🧮', chunks: ['m', 'a', 'th'], focusIdx: 2 },
        ],
      },
      {
        id: 'blends',
        pattern: '连缀辅音 bl / sn / st',
        ruleTip: '两个辅音连在一起滑过去读，不要在中间多加元音！',
        words: [
          { w: 'blue', zh: '蓝色', e: '🔵', chunks: ['bl', 'ue'], focusIdx: 0 },
          { w: 'clap', zh: '拍手', e: '👏', chunks: ['cl', 'a', 'p'], focusIdx: 0 },
          { w: 'snail', zh: '蜗牛', e: '🐌', chunks: ['sn', 'ai', 'l'], focusIdx: 0 },
          { w: 'star', zh: '星星', e: '⭐', chunks: ['st', 'ar'], focusIdx: 0 },
        ],
      },
    ],
  },
  {
    id: 'magic-e',
    stageNum: '第 3 阶',
    title: '魔法 E 长元音（Magic-E）',
    subtitle: '末尾不发音的 e 会把前面元音变成字母本音！',
    color: 'border-[#CE82FF] bg-[#F3E8FF] text-[#6B21A8]',
    badgeBg: 'bg-[#CE82FF]',
    units: [
      {
        id: 'a-e',
        pattern: '魔法组合 a_e',
        ruleTip: '末尾的 e 施魔法后自己不发音，让前面的 a 读自己的字母名 /eɪ/！',
        familySuffix: 'ake',
        familyHeads: ['c', 'm', 'l', 'b'],
        words: [
          { w: 'cake', zh: '蛋糕', e: '🎂', chunks: ['c', 'a_e', 'k'], focusIdx: 1 },
          { w: 'make', zh: '制作', e: '🛠️', chunks: ['m', 'a_e', 'k'], focusIdx: 1 },
          { w: 'lake', zh: '湖泊', e: '🏞️', chunks: ['l', 'a_e', 'k'], focusIdx: 1 },
          { w: 'gate', zh: '大门', e: '🚪', chunks: ['g', 'a_e', 't'], focusIdx: 1 },
        ],
      },
      {
        id: 'i-e',
        pattern: '魔法组合 i_e',
        ruleTip: '末尾的 e 让前面的 i 读字母名 /aɪ/，像骑车 bike、放风筝 kite！',
        familySuffix: 'ike',
        familyHeads: ['b', 'l', 'h', 'p'],
        words: [
          { w: 'bike', zh: '自行车', e: '🚲', chunks: ['b', 'i_e', 'k'], focusIdx: 1 },
          { w: 'like', zh: '喜欢', e: '❤️', chunks: ['l', 'i_e', 'k'], focusIdx: 1 },
          { w: 'kite', zh: '风筝', e: '🪁', chunks: ['k', 'i_e', 't'], focusIdx: 1 },
          { w: 'five', zh: '五', e: '5️⃣', chunks: ['f', 'i_e', 'v'], focusIdx: 1 },
        ],
      },
      {
        id: 'o-e',
        pattern: '魔法组合 o_e',
        ruleTip: '末尾的 e 让前面的 o 读字母名 /əʊ/，比如回家 home、鼻子 nose！',
        words: [
          { w: 'home', zh: '家', e: '🏠', chunks: ['h', 'o_e', 'm'], focusIdx: 1 },
          { w: 'nose', zh: '鼻子', e: '👃', chunks: ['n', 'o_e', 's'], focusIdx: 1 },
          { w: 'bone', zh: '骨头', e: '🦴', chunks: ['b', 'o_e', 'n'], focusIdx: 1 },
          { w: 'rose', zh: '玫瑰', e: '🌹', chunks: ['r', 'o_e', 's'], focusIdx: 1 },
        ],
      },
      {
        id: 'u-e',
        pattern: '魔法组合 u_e',
        ruleTip: '末尾的 e 让 u 读 /juː/ 或 /uː/，像可爱的 cute、正方体 cube！',
        words: [
          { w: 'cute', zh: '可爱的', e: '🥰', chunks: ['c', 'u_e', 't'], focusIdx: 1 },
          { w: 'cube', zh: '正方体', e: '🧊', chunks: ['c', 'u_e', 'b'], focusIdx: 1 },
          { w: 'tube', zh: '管子', e: '🧪', chunks: ['t', 'u_e', 'b'], focusIdx: 1 },
          { w: 'mule', zh: '骡子', e: '🫏', chunks: ['m', 'u_e', 'l'], focusIdx: 1 },
        ],
      },
    ],
  },
  {
    id: 'teams',
    stageNum: '第 4 阶',
    title: '元音好朋友（Vowel Teams）',
    subtitle: '两个元音走在一起常常读第一个字母的本音（oo 是例外，要看单词）',
    color: 'border-[#FF9600] bg-[#FFF1D6] text-[#B85D00]',
    badgeBg: 'bg-[#FF9600]',
    units: [
      {
        id: 'ai-ay',
        pattern: 'ai / ay 发音 /eɪ/',
        ruleTip: 'ai 常站在词中间（rain/snail），ay 喜欢站在词尾巴（play/day），都读 /eɪ/！',
        words: [
          { w: 'rain', zh: '下雨', e: '🌧️', chunks: ['r', 'ai', 'n'], focusIdx: 1 },
          { w: 'train', zh: '火车', e: '🚂', chunks: ['tr', 'ai', 'n'], focusIdx: 1 },
          { w: 'play', zh: '玩耍', e: '⚽', chunks: ['pl', 'ay'], focusIdx: 1 },
          { w: 'day', zh: '白天', e: '🌞', chunks: ['d', 'ay'], focusIdx: 1 },
        ],
      },
      {
        id: 'ee-ea',
        pattern: 'ee / ea 发音 /iː/',
        ruleTip: '两个好朋友 ee 和 ea 在一起，通常像微笑一样发长音 /iː/！',
        words: [
          { w: 'bee', zh: '蜜蜂', e: '🐝', chunks: ['b', 'ee'], focusIdx: 1 },
          { w: 'tree', zh: '大树', e: '🌳', chunks: ['tr', 'ee'], focusIdx: 1 },
          { w: 'leaf', zh: '树叶', e: '🍃', chunks: ['l', 'ea', 'f'], focusIdx: 1 },
          { w: 'read', zh: '阅读', e: '📖', chunks: ['r', 'ea', 'd'], focusIdx: 1 },
        ],
      },
      {
        id: 'oa-ow',
        pattern: 'oa / ow 发音 /əʊ/',
        ruleTip: 'oa 常在中间（boat/coat），ow 常在结尾（snow），读起来像字母 O！',
        words: [
          { w: 'boat', zh: '小船', e: '⛵', chunks: ['b', 'oa', 't'], focusIdx: 1 },
          { w: 'coat', zh: '外套', e: '🧥', chunks: ['c', 'oa', 't'], focusIdx: 1 },
          { w: 'goat', zh: '山羊', e: '🐐', chunks: ['g', 'oa', 't'], focusIdx: 1 },
          { w: 'snow', zh: '雪', e: '❄️', chunks: ['sn', 'ow'], focusIdx: 1 },
        ],
      },
      {
        id: 'oo',
        pattern: '双 o 组合 oo',
        ruleTip: 'oo 有时候发长音（moon 月亮），有时候发短音（book 书本），多读几遍记住它！',
        words: [
          { w: 'moon', zh: '月亮', e: '🌙', chunks: ['m', 'oo', 'n'], focusIdx: 1 },
          { w: 'spoon', zh: '勺子', e: '🥄', chunks: ['sp', 'oo', 'n'], focusIdx: 1 },
          { w: 'book', zh: '书本', e: '📚', chunks: ['b', 'oo', 'k'], focusIdx: 1 },
          { w: 'foot', zh: '脚', e: '🦶', chunks: ['f', 'oo', 't'], focusIdx: 1 },
        ],
      },
    ],
  },
  {
    id: 'r-dip',
    stageNum: '第 5 阶',
    title: 'R 控制元音与双元音',
    subtitle: 'ar / or / ir / ou / oi 进阶拼读，阅读科学词必备',
    color: 'border-[#FF4B4B] bg-[#FFE5E5] text-[#B91C1C]',
    badgeBg: 'bg-[#FF4B4B]',
    units: [
      {
        id: 'ar-or',
        pattern: 'Bossy R：ar / or',
        ruleTip: '调皮的 r 站在元音后面时，会把元音拉成卷舌音：ar（car）、or（fork）！',
        words: [
          { w: 'car', zh: '汽车', e: '🚗', chunks: ['c', 'ar'], focusIdx: 1 },
          { w: 'park', zh: '公园', e: '🏞️', chunks: ['p', 'ar', 'k'], focusIdx: 1 },
          { w: 'fork', zh: '叉子', e: '🍴', chunks: ['f', 'or', 'k'], focusIdx: 1 },
          { w: 'corn', zh: '玉米', e: '🌽', chunks: ['c', 'or', 'n'], focusIdx: 1 },
        ],
      },
      {
        id: 'ir-ur',
        pattern: 'ir / ur 发音 /ɜː/',
        ruleTip: 'ir 和 ur 常常发同一个卷舌长音，比如小鸟 bird、乌龟 turtle！',
        words: [
          { w: 'bird', zh: '小鸟', e: '🐦', chunks: ['b', 'ir', 'd'], focusIdx: 1 },
          { w: 'girl', zh: '女孩', e: '👧', chunks: ['g', 'ir', 'l'], focusIdx: 1 },
          { w: 'burn', zh: '燃烧', e: '🔥', chunks: ['b', 'ur', 'n'], focusIdx: 1 },
          { w: 'surf', zh: '冲浪', e: '🏄', chunks: ['s', 'ur', 'f'], focusIdx: 1 },
        ],
      },
      {
        id: 'ou-oi',
        pattern: '双元音 ou / oi',
        ruleTip: 'ou 常发「嗷」的音（cloud 云），oi 常发「奥伊」（coin 硬币、soil 土壤）！',
        words: [
          { w: 'cloud', zh: '云朵', e: '☁️', chunks: ['cl', 'ou', 'd'], focusIdx: 1 },
          { w: 'house', zh: '房子', e: '🏡', chunks: ['h', 'ou', 'se'], focusIdx: 1 },
          { w: 'coin', zh: '硬币', e: '🪙', chunks: ['c', 'oi', 'n'], focusIdx: 1 },
          { w: 'soil', zh: '土壤', e: '🪴', chunks: ['s', 'oi', 'l'], focusIdx: 1 },
        ],
      },
    ],
  },
];

const ALL_PHONICS_WORDS: PhonicsWord[] = PHONICS_STAGES.flatMap((s) =>
  s.units.flatMap((u) => u.words),
);

function buildQuizOptions(target: PhonicsWord): PhonicsWord[] {
  const others = ALL_PHONICS_WORDS.filter((x) => x.w !== target.w);
  const shuffled = [...others].sort(() => Math.random() - 0.5).slice(0, 3);
  return [target, ...shuffled].sort(() => Math.random() - 0.5);
}

export function PhonicsTab({ onEarn }: { onEarn: (stars: number) => void }) {
  const [selectedStage, setSelectedStage] = useState<PhonicsStage>(PHONICS_STAGES[0]);
  const [selectedUnit, setSelectedUnit] = useState<PhonicsUnit | null>(null);
  const [wordIdx, setWordIdx] = useState(0);
  const [familyHead, setFamilyHead] = useState<string | null>(null);
  const [quizMode, setQuizMode] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [quizOpts, setQuizOpts] = useState<PhonicsWord[]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  /** 本题实际到账几星（0 = 今天英语星星已满），用于如实提示 */
  const [lastGot, setLastGot] = useState<number | null>(null);

  const speakWord = (text: string, rate = 0.78) => {
    void speakText(text, { lang: 'en', rate });
  };

  /**
   * 点音素积木时的读音。
   * 魔法 e 的 a_e / i_e / o_e / u_e 直接把下划线去掉会读成「ae」两个字母，
   * 所以只念前面那个元音字母 —— 字母名正好就是它施魔法后的长音（a→/eɪ/、i→/aɪ/）。
   */
  const chunkSound = (chunk: string) => chunk.split('_')[0];

  const openUnit = (unit: PhonicsUnit) => {
    setSelectedUnit(unit);
    setWordIdx(0);
    setFamilyHead(unit.familyHeads?.[0] ?? null);
    setQuizMode(false);
    setQuizDone(false);
  };

  const startQuiz = (unit: PhonicsUnit) => {
    setQuizMode(true);
    setQIdx(0);
    setPicked(null);
    setQuizCorrect(0);
    setQuizDone(false);
    const target = unit.words[0];
    setLastGot(null);
    setQuizOpts(buildQuizOptions(target));
    speakWord(target.w, 0.75);
  };

  /* ---------------- 单元学习 + 测验页 ---------------- */
  if (selectedUnit) {
    if (quizMode) {
      if (quizDone) {
        return (
          <Card className="p-7 text-center space-y-3">
            <MascotSVG mood={quizCorrect >= 3 ? 'celebrate' : 'cheer'} size={104} className="animate-mascot-float mx-auto" />
            <div className="text-xl font-black text-slate-800">「{selectedUnit.pattern}」通关！</div>
            <div className="text-sm font-bold text-slate-500">
              听音辨词答对 {quizCorrect} / {selectedUnit.words.length} 题
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="secondary" className="flex-1" onClick={() => setQuizMode(false)}>再拼读一遍</Button>
              <Button variant="success" className="flex-1" onClick={() => setSelectedUnit(null)}>换下一课</Button>
            </div>
          </Card>
        );
      }

      const target = selectedUnit.words[qIdx];
      const handlePick = (w: string) => {
        if (picked) return;
        setPicked(w);
        const ok = w === target.w;
        if (ok) {
          playCorrectSound();
          setQuizCorrect((c) => c + 1);
          const got = recordAnswer(true, STAR_VALUE_MAIN, 'english', { itemId: `ph:${target.w}` });
          setLastGot(got);
          if (got > 0) onEarn(got);
        } else {
          playWrongSound();
          recordAnswer(false, 0, 'english', { itemId: `ph:${target.w}` });
        }
      };

      const nextQ = () => {
        if (qIdx + 1 < selectedUnit.words.length) {
          const nextIdx = qIdx + 1;
          setQIdx(nextIdx);
          setPicked(null);
          setLastGot(null);
          const nextTarget = selectedUnit.words[nextIdx];
          setQuizOpts(buildQuizOptions(nextTarget));
          speakWord(nextTarget.w, 0.75);
        } else {
          playCelebrateSound();
          setQuizDone(true);
        }
      };

      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <button onClick={() => setQuizMode(false)} className="text-[#D97706] font-extrabold text-sm flex items-center gap-1">
              <ChevronLeft size={16} /> 回到拼读卡
            </button>
            <span className="text-xs font-extrabold text-slate-400">听音辨词 {qIdx + 1} / {selectedUnit.words.length}</span>
          </div>

          <Card className="p-5 text-center space-y-4">
            <div className="text-xs font-extrabold text-[#B85D00] bg-[#FFF1D6] inline-block px-3 py-1 rounded-full">
              {selectedUnit.pattern} · 听发音选单词
            </div>
            <div>
              <button
                onClick={() => speakWord(target.w, 0.72)}
                className="w-20 h-20 rounded-full bg-[#FF9600] border-b-4 border-[#D97E00] text-white inline-flex items-center justify-center shadow-md active:translate-y-[2px] active:border-b-2 transition-all"
              >
                <Volume2 size={34} />
              </button>
              <div className="text-xs font-bold text-slate-400 mt-2">点喇叭听单词，选出你听到的那一个</div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {quizOpts.map((opt) => {
                const isRight = opt.w === target.w;
                const isChosen = picked === opt.w;
                let cls = 'bg-white border-slate-200 border-b-4 border-b-slate-300 text-slate-800 hover:border-[#FF9600]';
                if (picked && isRight) cls = 'bg-[#E9F9DB] border-[#58CC02] border-b-4 border-b-[#46A302] text-[#317800]';
                else if (picked && isChosen && !isRight) cls = 'bg-[#FFE5E5] border-[#FF4B4B] border-b-4 border-b-[#D63636] text-[#B91C1C]';

                return (
                  <button
                    key={opt.w}
                    onClick={() => handlePick(opt.w)}
                    className={`p-4 rounded-2xl border-2 font-black text-lg transition-all active:translate-y-[1px] ${cls}`}
                  >
                    <div className="text-2xl mb-1">{opt.e}</div>
                    <div className="flex items-center justify-center gap-1">
                      <span>{opt.w}</span>
                      {picked && isRight && <Check size={16} />}
                      {picked && isChosen && !isRight && <X size={16} />}
                    </div>
                  </button>
                );
              })}
            </div>

            {picked && (
              <div className="space-y-2 pt-1">
                <div className="text-xs font-bold text-slate-600 bg-slate-50 rounded-xl p-2.5">
                  {picked === target.w
                    ? `🎉 选对啦！${target.chunks.join(' + ')} → ${target.w}（${target.zh}）${lastGot === 0 ? '\n今天英语星星已经拿满啦，明天再来练也能记住' : lastGot ? ` · +${lastGot}⭐` : ''}`
                    : `💡 这个读 ${target.w}（${target.zh}）：注意里面的「${target.chunks[target.focusIdx]}」`}
                </div>
                <Button variant="success" className="w-full" onClick={nextQ}>
                  {qIdx + 1 < selectedUnit.words.length ? '下一题 →' : '看结果'}
                </Button>
              </div>
            )}
          </Card>
        </div>
      );
    }

    const curWord = selectedUnit.words[wordIdx];

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <button onClick={() => setSelectedUnit(null)} className="text-[#D97706] font-extrabold text-sm flex items-center gap-1">
            <ChevronLeft size={16} /> 全部拼读课
          </button>
          <span className="text-xs font-extrabold text-slate-400">
            词卡 {wordIdx + 1} / {selectedUnit.words.length}
          </span>
        </div>

        {/* 规律卡 */}
        <Card className="p-3.5 bg-[#FFF8EB] border-[#FFD07F]">
          <div className="flex items-center gap-2.5">
            <MascotSVG mood="cheer" size={48} className="shrink-0" />
            <div>
              <div className="text-xs font-black text-[#B85D00]">{selectedUnit.pattern}</div>
              <div className="text-xs font-bold text-slate-600 leading-relaxed mt-0.5">{selectedUnit.ruleTip}</div>
            </div>
          </div>
        </Card>

        {/* 音素拼装互动卡 */}
        <Card className="p-5 text-center space-y-4">
          <div className="text-5xl">{curWord.e}</div>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {curWord.chunks.map((ch, idx) => {
              const isFocus = idx === curWord.focusIdx;
              return (
                <button
                  key={`${ch}-${idx}`}
                  onClick={() => speakWord(chunkSound(ch), 0.65)}
                  className={`min-w-[54px] px-3.5 py-2.5 rounded-2xl border-2 border-b-4 text-2xl font-black transition-all active:translate-y-[2px] ${
                    isFocus
                      ? 'bg-[#FFF1D6] border-[#FF9600] border-b-[#D97E00] text-[#B85D00]'
                      : 'bg-white border-slate-200 border-b-slate-300 text-slate-700 hover:border-[#1CB0F6]'
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] font-bold text-slate-400">点单个积木听这一块的读音，再点下面按钮把整词拼起来读</div>

          <div className="flex items-center justify-center gap-3">
            <Button variant="primary" onClick={() => speakWord(curWord.w, 0.72)}>
              <Volume2 size={18} className="mr-1.5" /> 拼在一起读：{curWord.w}
            </Button>
          </div>
          <div className="text-sm font-extrabold text-slate-500">中文意思：{curWord.zh}</div>

          <div className="flex items-center justify-between pt-1">
            <Button
              size="sm"
              variant="secondary"
              disabled={wordIdx === 0}
              onClick={() => setWordIdx((i) => Math.max(0, i - 1))}
            >
              上一个
            </Button>
            <div className="flex gap-1.5">
              {selectedUnit.words.map((w, i) => (
                <button
                  key={w.w}
                  onClick={() => setWordIdx(i)}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${i === wordIdx ? 'bg-[#FF9600] w-5' : 'bg-slate-200'}`}
                />
              ))}
            </div>
            <Button
              size="sm"
              variant="secondary"
              disabled={wordIdx >= selectedUnit.words.length - 1}
              onClick={() => setWordIdx((i) => Math.min(selectedUnit.words.length - 1, i + 1))}
            >
              下一个
            </Button>
          </div>
        </Card>

        {/* 词族换头魔法（如果有） */}
        {selectedUnit.familySuffix && selectedUnit.familyHeads && (
          <Card className="p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#0B6FA4] inline-flex items-center gap-1">
                <Sparkles size={13} /> 词族换头魔法（-{selectedUnit.familySuffix}）
              </span>
              <span className="text-[11px] font-bold text-slate-400">点首字母变出新词并朗读</span>
            </div>
            <div className="flex items-center justify-center gap-2 py-2 bg-[#F0FAFF] rounded-2xl border border-[#9ADCFB]">
              <span className="text-3xl font-black text-[#118BC6]">{familyHead ?? selectedUnit.familyHeads[0]}</span>
              <span className="text-3xl font-black text-[#FF9600]">+ {selectedUnit.familySuffix}</span>
              <span className="text-2xl font-black text-slate-300">=</span>
              <button
                onClick={() => speakWord(`${familyHead ?? selectedUnit.familyHeads![0]}${selectedUnit.familySuffix}`, 0.72)}
                className="px-4 py-1.5 rounded-2xl bg-white border-2 border-[#84D8FF] text-2xl font-black text-slate-800 inline-flex items-center gap-1.5"
              >
                {`${familyHead ?? selectedUnit.familyHeads[0]}${selectedUnit.familySuffix}`}
                <Volume2 size={16} className="text-[#1CB0F6]" />
              </button>
            </div>
            <div className="flex gap-2 justify-center">
              {selectedUnit.familyHeads.map((h) => (
                <button
                  key={h}
                  onClick={() => {
                    setFamilyHead(h);
                    speakWord(`${h}${selectedUnit.familySuffix}`, 0.72);
                  }}
                  className={`px-4 py-2 rounded-xl border-2 text-base font-black transition-all ${
                    familyHead === h
                      ? 'bg-[#1CB0F6] border-[#118BC6] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-[#1CB0F6]'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </Card>
        )}

        <Button variant="success" size="lg" className="w-full" onClick={() => startQuiz(selectedUnit)}>
          <RotateCcw size={16} className="mr-1.5" /> 练会了！开始听音辨词挑战（+⭐）
        </Button>
      </div>
    );
  }

  /* ---------------- 5 阶总览与选课页 ---------------- */
  return (
    <div className="space-y-3">
      <Card className="p-3.5 bg-gradient-to-r from-[#FFF1D6] via-white to-[#DFF5FF] border-[#FFD07F]">
        <div className="flex items-center gap-3">
          <MascotSVG mood="welcome" size={56} className="shrink-0" />
          <div>
            <div className="text-sm font-black text-slate-800">5 阶完整自然拼读课程（Phonics）</div>
            <div className="text-xs font-bold text-slate-500 mt-0.5">
              从短元音到魔法 E、元音组合与 R 控制音，学会见词能读！
            </div>
          </div>
        </div>
      </Card>

      {/* 阶段切换条 */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {PHONICS_STAGES.map((st) => {
          const active = selectedStage.id === st.id;
          return (
            <button
              key={st.id}
              onClick={() => setSelectedStage(st)}
              className={`px-3 py-2 rounded-2xl text-xs font-extrabold whitespace-nowrap transition-all ${
                active
                  ? `${st.badgeBg} text-white border-b-4 border-black/20`
                  : 'bg-white text-slate-600 border-2 border-slate-200'
              }`}
            >
              {st.stageNum}
            </button>
          );
        })}
      </div>

      {/* 当前阶段说明 */}
      <div className={`rounded-2xl border-2 px-4 py-3 ${selectedStage.color}`}>
        <div className="text-sm font-black">{selectedStage.stageNum} · {selectedStage.title}</div>
        <div className="text-xs font-bold opacity-85 mt-0.5">{selectedStage.subtitle}</div>
      </div>

      {/* 课程单元列表 */}
      <div className="space-y-2.5">
        {selectedStage.units.map((u, idx) => (
          <button
            key={u.id}
            onClick={() => openUnit(u)}
            className="w-full text-left p-4 rounded-2xl border-2 border-slate-200 border-b-4 border-b-slate-300 bg-white hover:border-[#FF9600] hover:bg-[#FFF8EB] transition-all active:translate-y-[2px] active:border-b-2"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className={`shrink-0 w-9 h-9 rounded-2xl ${selectedStage.badgeBg} text-white text-sm font-black flex items-center justify-center`}>
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="font-extrabold text-slate-800 text-sm">{u.pattern}</div>
                  <div className="text-xs font-bold text-slate-400 mt-0.5 truncate">
                    例词：{u.words.map((w) => `${w.e} ${w.w}`).join(' · ')}
                  </div>
                </div>
              </div>
              <span className="shrink-0 text-xs font-extrabold text-[#B85D00] bg-[#FFF1D6] px-2.5 py-1 rounded-full">
                去拼读 →
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
