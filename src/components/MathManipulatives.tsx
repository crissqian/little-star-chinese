import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { playCorrectSound, playWrongSound, playCelebrateSound } from '@/lib/soundFx';
import { RotateCcw, Plus, Minus, Scale, Clock, Grid, Footprints, Check, X, ShieldCheck, Target } from 'lucide-react';

type ToolId = 'blocks' | 'scale' | 'clock' | 'jumper';
type ModeId = 'task' | 'verify' | 'free';

interface VerifyQuestion {
  q: string;
  o: string[];
  a: string;
  why: string;
}

const VERIFY_KEY = 'xxs_math_lab_verified_v1';

function loadVerified(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(VERIFY_KEY) || '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}

function saveVerified(tool: ToolId) {
  try {
    const cur = loadVerified();
    cur[tool] = true;
    localStorage.setItem(VERIFY_KEY, JSON.stringify(cur));
  } catch {
    /* ignore */
  }
}

export interface ProblemLabContext {
  title?: string;
  category?: string;
  questionText: string;
  askText: string;
}

/**
 * 可交互数字教具（4 个模型 × 6 道闯关任务 + 3 道理解验证测试 = 36 题）
 */
export function MathManipulatives({
  initialTool = 'blocks',
  initialMode,
  problemContext,
}: {
  initialTool?: ToolId;
  initialMode?: ModeId;
  problemContext?: ProblemLabContext;
}) {
  const [tool, setTool] = useState<ToolId>(initialTool);
  const [mode, setMode] = useState<ModeId>(initialMode ?? (problemContext ? 'free' : 'task'));
  const [verifiedMap, setVerifiedMap] = useState<Record<string, boolean>>(() => loadVerified());

  const markVerified = (t: ToolId) => {
    saveVerified(t);
    setVerifiedMap((prev) => ({ ...prev, [t]: true }));
  };

  const tools: { id: ToolId; label: string; icon: typeof Grid; activeCls: string }[] = [
    { id: 'blocks', label: '位值积木', icon: Grid, activeCls: 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]' },
    { id: 'scale', label: '等量天平', icon: Scale, activeCls: 'bg-[#58CC02] text-white border-b-4 border-[#46A302]' },
    { id: 'clock', label: '拨钟表', icon: Clock, activeCls: 'bg-[#FF9600] text-white border-b-4 border-[#D97E00]' },
    { id: 'jumper', label: '数轴跳格', icon: Footprints, activeCls: 'bg-[#CE82FF] text-white border-b-4 border-[#A855F7]' },
  ];

  return (
    <div className="space-y-3">
      {problemContext && <ProblemContextLab context={problemContext} />}

      {/* 4 个教具模型切换 */}
      <div className="grid grid-cols-4 gap-1.5">
        {tools.map((t) => {
          const Icon = t.icon;
          const active = tool === t.id;
          const verified = Boolean(verifiedMap[t.id]);
          return (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-2xl text-[11px] font-extrabold transition-all ${
                active ? t.activeCls : 'bg-white text-slate-600 border-2 border-slate-200'
              }`}
            >
              <Icon size={15} />
              <span>{t.label}</span>
              {verified && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#58CC02] text-white text-[9px] flex items-center justify-center border border-white">
                  ✓
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 模式切换：闯关任务 / 理解验证 / 自由摆弄 */}
      <div className="flex gap-1.5 bg-slate-100 p-1 rounded-2xl">
        <button
          onClick={() => setMode('task')}
          className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-all ${
            mode === 'task' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
          }`}
        >
          <Target size={13} /> 闯关任务 (6题)
        </button>
        <button
          onClick={() => setMode('verify')}
          className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1 transition-all ${
            mode === 'verify' ? 'bg-white text-[#317800] shadow-sm' : 'text-slate-500'
          }`}
        >
          <ShieldCheck size={13} /> 理解验证 (3题)
        </button>
        <button
          onClick={() => setMode('free')}
          className={`flex-1 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
            mode === 'free' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'
          }`}
        >
          自由摆弄
        </button>
      </div>

      {tool === 'blocks' && (
        <PlaceValueTool mode={mode} onVerified={() => markVerified('blocks')} />
      )}
      {tool === 'scale' && (
        <BalanceScaleTool mode={mode} onVerified={() => markVerified('scale')} />
      )}
      {tool === 'clock' && (
        <ClockTool mode={mode} onVerified={() => markVerified('clock')} />
      )}
      {tool === 'jumper' && (
        <NumberLineTool mode={mode} onVerified={() => markVerified('jumper')} />
      )}
    </div>
  );
}

/* -------------------- 通用：理解验证测试组件 -------------------- */
function VerifyQuiz({
  title,
  questions,
  onPassAll,
}: {
  title: string;
  questions: VerifyQuestion[];
  onPassAll: () => void;
}) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [rightCount, setRightCount] = useState(0);
  const [done, setDone] = useState(false);

  if (done) {
    const passed = rightCount === questions.length;
    return (
      <Card className="p-6 text-center space-y-3">
        <div className="text-4xl">{passed ? '🏅' : '💡'}</div>
        <div className="font-black text-lg text-slate-800">
          {passed ? `恭喜吃透「${title}」原理！` : `答对 ${rightCount} / ${questions.length} 题`}
        </div>
        <div className="text-xs font-bold text-slate-500">
          {passed ? '已点亮本教具「原理已吃透」绿色对勾！' : '全对才算真正理解原理哦，再试一次吧！'}
        </div>
        <Button
          variant={passed ? 'success' : 'primary'}
          onClick={() => { setIdx(0); setPicked(null); setRightCount(0); setDone(false); }}
        >
          再测一遍
        </Button>
      </Card>
    );
  }

  const q = questions[idx];
  const choose = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    if (opt === q.a) {
      playCorrectSound();
      setRightCount((c) => c + 1);
    } else {
      playWrongSound();
    }
  };

  const next = () => {
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      setPicked(null);
    } else {
      if (rightCount === questions.length) {
        playCelebrateSound();
        onPassAll();
      }
      setDone(true);
    }
  };

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-[#317800] bg-[#E9F9DB] px-2.5 py-1 rounded-full">
          🧪 理解验证 · {title}
        </span>
        <span className="text-xs font-bold text-slate-400">{idx + 1} / {questions.length}</span>
      </div>
      <div className="text-base font-extrabold text-slate-800 leading-relaxed">{q.q}</div>
      <div className="space-y-2">
        {q.o.map((opt) => {
          const good = opt === q.a;
          const chosen = picked === opt;
          let cls = 'bg-white border-slate-200 text-slate-700 hover:border-[#1CB0F6]';
          if (picked && good) cls = 'bg-[#E9F9DB] border-[#58CC02] text-[#317800]';
          else if (picked && chosen && !good) cls = 'bg-[#FFE5E5] border-[#FF4B4B] text-[#B91C1C]';
          return (
            <button
              key={opt}
              onClick={() => choose(opt)}
              className={`w-full text-left px-3.5 py-2.5 rounded-2xl border-2 text-sm font-bold flex items-center justify-between transition-all ${cls}`}
            >
              <span>{opt}</span>
              {picked && good && <Check size={16} />}
              {picked && chosen && !good && <X size={16} />}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-600 bg-[#FFF8EB] border border-[#FFD07F] rounded-xl p-3">
            💡 原理揭秘：{q.why}
          </div>
          <Button variant="success" className="w-full" onClick={next}>
            {idx + 1 < questions.length ? '下一题 →' : '看验证结果'}
          </Button>
        </div>
      )}
    </Card>
  );
}

/* -------------------- 1. 位值积木与满十进一 -------------------- */
const BLOCK_TASKS = [
  { prompt: '任务 1：摆出数字「30」，看看 0 站在哪里！', initT: 1, initO: 0, target: 30 },
  { prompt: '任务 2：摆出「45」（4 个十和 5 个一）', initT: 2, initO: 2, target: 45 },
  { prompt: '任务 3：现在是 28，请用「+1」加 5 次变成 33，观察满十进一！', initT: 2, initO: 8, target: 33 },
  { prompt: '任务 4：现在是 42，请减掉 6 变成 36，观察退一当十！', initT: 4, initO: 2, target: 36 },
  { prompt: '任务 5：摆出最大的两位数「99」', initT: 8, initO: 5, target: 99 },
  { prompt: '任务 6：摆出「50」加上「17」的结果（67）', initT: 5, initO: 0, target: 67 },
];

const BLOCK_VERIFY: VerifyQuestion[] = [
  {
    q: '在数字「30」里，十位区有 3 根十，个位区有 0 块。如果把 0 删掉会怎么样？',
    o: ['3 会滑到个位，变成 3 而不是 30', '大小不变，还是 30', '会变成 300'],
    a: '3 会滑到个位，变成 3 而不是 30',
    why: '0 占住个位的位置，就像帮 3 占着「十位」的座位，没有它就分不清 3 和 30！',
  },
  {
    q: '个位区已经有 9 个小方块，再点一次「+1」会发生什么？',
    o: ['10 个一合体变成 1 根十，个位变成 0', '个位变成 10 颗散块不进位', '十位减少 1'],
    a: '10 个一合体变成 1 根十，个位变成 0',
    why: '这就是「满十进一」：10 个一 = 1 个十！',
  },
  {
    q: '如果现在是 40，想用「-1」减掉 1，应该怎么做？',
    o: ['把 1 根十拆成 10 个一，拿走 1 个还剩 39', '个位是 0 所以减不了', '直接把 4 变成 3，个位还是 0'],
    a: '把 1 根十拆成 10 个一，拿走 1 个还剩 39',
    why: '这就是退位减法「退一当十」的秘密！',
  },
];

function PlaceValueTool({ mode, onVerified }: { mode: ModeId; onVerified: () => void }) {
  const [taskIdx, setTaskIdx] = useState(0);
  const [tens, setTens] = useState(BLOCK_TASKS[0].initT);
  const [ones, setOnes] = useState(BLOCK_TASKS[0].initO);
  const [feedback, setFeedback] = useState<'ok' | 'no' | null>(null);

  if (mode === 'verify') {
    return <VerifyQuiz title="位值积木" questions={BLOCK_VERIFY} onPassAll={onVerified} />;
  }

  const task = BLOCK_TASKS[taskIdx];
  const total = tens * 10 + ones;

  const loadTask = (i: number) => {
    setTaskIdx(i);
    setTens(BLOCK_TASKS[i].initT);
    setOnes(BLOCK_TASKS[i].initO);
    setFeedback(null);
  };

  const addOne = () => {
    setFeedback(null);
    if (ones + 1 >= 10) {
      if (tens < 9) {
        setTens((t) => t + 1);
        setOnes(0);
      }
    } else {
      setOnes((o) => o + 1);
    }
  };

  const subOne = () => {
    setFeedback(null);
    if (ones > 0) {
      setOnes((o) => o - 1);
    } else if (tens > 0) {
      setTens((t) => t - 1);
      setOnes(9);
    }
  };

  const checkTask = () => {
    if (total === task.target) {
      playCorrectSound();
      setFeedback('ok');
    } else {
      playWrongSound();
      setFeedback('no');
    }
  };

  return (
    <Card className="p-4 space-y-3">
      {mode === 'task' ? (
        <div className="bg-[#DFF5FF] border border-[#9ADCFB] rounded-2xl p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-black text-[#0B6FA4]">第 {taskIdx + 1} / {BLOCK_TASKS.length} 关</div>
            <div className="text-xs font-extrabold text-slate-800 mt-0.5">{task.prompt}</div>
          </div>
          <button
            onClick={() => loadTask(taskIdx)}
            className="text-xs font-bold text-[#0B6FA4] shrink-0"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div>
            <div className="font-extrabold text-slate-800 text-sm">十格积木 · 自由探索</div>
            <div className="text-xs text-slate-400">试着加到 10 个「一」，看它自动变成 1 根「十」！</div>
          </div>
          <button onClick={() => { setTens(3); setOnes(0); }} className="text-xs font-bold text-slate-400">
            <RotateCcw size={13} />
          </button>
        </div>
      )}

      {/* 大数字展示 */}
      <div className="flex items-center justify-center gap-4 bg-[#F0FAFF] border-2 border-[#9ADCFB] rounded-2xl py-3">
        <div className="text-center">
          <div className="text-3xl font-black text-[#118BC6]">{tens}</div>
          <div className="text-[11px] font-bold text-slate-500">十位（{tens}个十）</div>
        </div>
        <div className="text-2xl font-black text-slate-300">+</div>
        <div className="text-center">
          <div className="text-3xl font-black text-[#FF9600]">{ones}</div>
          <div className="text-[11px] font-bold text-slate-500">个位（{ones}个一）</div>
        </div>
        <div className="text-2xl font-black text-slate-300">=</div>
        <div className="text-center bg-white rounded-2xl px-4 py-1.5 border-2 border-[#84D8FF]">
          <div className="text-3xl font-black text-slate-800">{total}</div>
          <div className="text-[11px] font-bold text-[#3B8C00]">
            {ones === 0 && tens > 0 ? '0 占住个位！' : '总数'}
          </div>
        </div>
      </div>

      {/* 积木画布 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 min-h-[100px]">
          <div className="text-[11px] font-extrabold text-[#118BC6] mb-2">十位区（1根 = 10）</div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: tens }).map((_, i) => (
              <div key={i} className="w-3.5 h-14 rounded-md bg-[#1CB0F6] border border-[#118BC6]" />
            ))}
            {tens === 0 && <span className="text-xs text-slate-300">空</span>}
          </div>
        </div>
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 min-h-[100px]">
          <div className="text-[11px] font-extrabold text-[#D97706] mb-2">个位区（1块 = 1）</div>
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: ones }).map((_, i) => (
              <div key={i} className="w-5 h-5 rounded-md bg-[#FFC800] border border-[#E5A400]" />
            ))}
            {ones === 0 && <span className="col-span-5 text-xs text-slate-400 font-bold">0（无零散块）</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Button size="sm" variant="secondary" onClick={() => { setFeedback(null); setTens((t) => Math.max(0, t - 1)); }}>
          <Minus size={14} className="mr-0.5" /> 10
        </Button>
        <Button size="sm" variant="primary" onClick={() => { setFeedback(null); setTens((t) => Math.min(9, t + 1)); }}>
          <Plus size={14} className="mr-0.5" /> 10
        </Button>
        <Button size="sm" variant="secondary" onClick={subOne}>
          <Minus size={14} className="mr-0.5" /> 1
        </Button>
        <Button size="sm" variant="success" onClick={addOne}>
          <Plus size={14} className="mr-0.5" /> 1
        </Button>
      </div>

      {mode === 'task' && (
        <div className="space-y-2 pt-1">
          {feedback === 'ok' ? (
            <div className="flex items-center justify-between bg-[#E9F9DB] border border-[#B6EC8B] rounded-2xl px-3 py-2">
              <span className="text-xs font-extrabold text-[#3B8C00]">🎉 摆对啦！就是 {task.target}！</span>
              <Button size="sm" variant="success" onClick={() => loadTask((taskIdx + 1) % BLOCK_TASKS.length)}>
                下一关 →
              </Button>
            </div>
          ) : (
            <>
              {feedback === 'no' && (
                <div className="text-xs font-bold text-[#B91C1C] text-center">
                  现在摆出的是 {total}，目标是 {task.target}，再调一调！
                </div>
              )}
              <Button variant="primary" className="w-full" onClick={checkTask}>检查我的摆法</Button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

/* -------------------- 2. 等量代换天平 -------------------- */
const FRUITS = [
  { id: 'apple', icon: '🍎', name: '苹果', weight: 6 },
  { id: 'orange', icon: '🍊', name: '橘子', weight: 3 },
  { id: 'strawberry', icon: '🍓', name: '草莓', weight: 1 },
] as const;

const SCALE_TASKS = [
  { prompt: '任务 1：左边放 1 个 🍎，右边只能放 🍓，怎么让天平平衡？', leftInit: ['apple'], rightInit: [] as string[], forbidRight: ['apple', 'orange'] },
  { prompt: '任务 2：左边放 1 个 🍎 + 1 个 🍊，右边放 3 个 🍊，还差多少？配平它！', leftInit: ['apple', 'orange'], rightInit: ['orange'], forbidRight: ['apple'] },
  { prompt: '任务 3：左边放 3 个 🍊，右边只放了 1 个 🍎，右边还差什么才配平？', leftInit: ['orange', 'orange', 'orange'], rightInit: ['apple'], forbidRight: [] },
  { prompt: '任务 4：左边 1 个 🍎 + 2 个 🍓，右边 2 个 🍊 + 1 个 🍓，再放什么就平了？', leftInit: ['apple', 'strawberry', 'strawberry'], rightInit: ['orange', 'orange', 'strawberry'], forbidRight: [] },
  { prompt: '任务 5：左边有 2 个 🍎，右边只有 🍓 和 🍊，用 3 个 🍊 + 几个 🍓 能配平？', leftInit: ['apple', 'apple'], rightInit: ['orange', 'orange', 'orange'], forbidRight: ['apple'] },
  { prompt: '任务 6：左边 1 个 🍎 + 1 个 🍊，右边 2 个 🍎，左边再放点什么才配平？', leftInit: ['apple', 'orange'], rightInit: ['apple', 'apple'], forbidRight: [] },
];

const SCALE_VERIFY: VerifyQuestion[] = [
  {
    q: '已知 1 个苹果 = 2 个橘子，1 个橘子 = 3 颗草莓。那么 1 个苹果和几颗草莓一样重？',
    o: ['5 颗', '6 颗', '8 颗'],
    a: '6 颗',
    why: '每个橘子换成 3 颗草莓，2 个橘子就是 3 + 3 = 6 颗草莓！',
  },
  {
    q: '天平两边本来完全平衡。如果同时从左盘和右盘拿走 1 颗草莓，天平会？',
    o: ['左边变重', '右边变重', '依然保持平衡'],
    a: '依然保持平衡',
    why: '两边同时拿走同样重的东西，天平两边还是一样重！',
  },
  {
    q: '左盘放 1 个苹果 + 1 颗草莓，右盘放 2 个橘子。哪边更重？',
    o: ['左盘更重', '右盘更重', '一样重'],
    a: '左盘更重',
    why: '1 个苹果已经和 2 个橘子一样重了，左盘还多了 1 颗草莓，当然更重！',
  },
];

function BalanceScaleTool({ mode, onVerified }: { mode: ModeId; onVerified: () => void }) {
  const [taskIdx, setTaskIdx] = useState(0);
  const [left, setLeft] = useState<string[]>(SCALE_TASKS[0].leftInit);
  const [right, setRight] = useState<string[]>(SCALE_TASKS[0].rightInit);

  if (mode === 'verify') {
    return <VerifyQuiz title="等量天平" questions={SCALE_VERIFY} onPassAll={onVerified} />;
  }

  const task = SCALE_TASKS[taskIdx];
  const weightOf = (ids: string[]) =>
    ids.reduce((sum, id) => sum + (FRUITS.find((f) => f.id === id)?.weight ?? 0), 0);

  const lw = weightOf(left);
  const rw = weightOf(right);
  const angle = Math.max(-14, Math.min(14, (rw - lw) * 2.2));
  const balanced = lw === rw && lw > 0;

  const loadTask = (i: number) => {
    setTaskIdx(i);
    setLeft([...SCALE_TASKS[i].leftInit]);
    setRight([...SCALE_TASKS[i].rightInit]);
  };

  return (
    <Card className="p-4 space-y-3">
      {mode === 'task' ? (
        <div className="bg-[#E9F9DB] border border-[#B6EC8B] rounded-2xl p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-black text-[#3B8C00]">第 {taskIdx + 1} / {SCALE_TASKS.length} 关（1🍎=2🍊, 1🍊=3🍓）</div>
            <div className="text-xs font-extrabold text-slate-800 mt-0.5">{task.prompt}</div>
          </div>
          <button onClick={() => loadTask(taskIdx)} className="text-xs font-bold text-[#3B8C00] shrink-0">
            <RotateCcw size={14} />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div>
            <div className="font-extrabold text-slate-800 text-sm">魔法天平 · 自由配平</div>
            <div className="text-xs text-slate-400">已知：1 🍎 = 2 🍊，1 🍊 = 3 🍓</div>
          </div>
          <button onClick={() => { setLeft([]); setRight([]); }} className="text-xs font-bold text-slate-400">
            <RotateCcw size={13} />
          </button>
        </div>
      )}

      {/* SVG 互动天平 */}
      <div className="bg-[#F4FDE8] border-2 border-[#B6EC8B] rounded-2xl p-3">
        <svg viewBox="0 0 300 120" className="w-full h-28 select-none">
          <polygon points="135,112 165,112 150,65" fill="#8B5CF6" />
          <rect x="115" y="110" width="70" height="8" rx="4" fill="#6D28D9" />
          <g transform={`rotate(${angle} 150 65)`} className="transition-transform duration-300">
            <rect x="45" y="61" width="210" height="7" rx="3.5" fill="#F59E0B" />
            <circle cx="150" cy="65" r="7" fill="#D97706" />
            <line x1="60" y1="67" x2="45" y2="93" stroke="#94A3B8" strokeWidth="2" />
            <line x1="60" y1="67" x2="75" y2="93" stroke="#94A3B8" strokeWidth="2" />
            <path d="M 32 93 Q 60 107 88 93 Z" fill="#1CB0F6" />
            <line x1="240" y1="67" x2="225" y2="93" stroke="#94A3B8" strokeWidth="2" />
            <line x1="240" y1="67" x2="255" y2="93" stroke="#94A3B8" strokeWidth="2" />
            <path d="M 212 93 Q 240 107 268 93 Z" fill="#FF8FB1" />
          </g>
        </svg>
        <div className={`text-center text-xs font-black ${balanced ? 'text-[#3B8C00]' : 'text-slate-600'}`}>
          {balanced
            ? `🎉 两边完全平衡啦！（左 ${lw} 份 = 右 ${rw} 份）`
            : lw === 0 && rw === 0
              ? '点下面的按钮往左右托盘放水果吧'
              : lw > rw
                ? `左边更重（左 ${lw} > 右 ${rw}）`
                : `右边更重（左 ${lw} < 右 ${rw}）`}
        </div>
      </div>

      {/* 左右托盘操作 */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-200 space-y-2">
          <div className="text-xs font-extrabold text-[#118BC6]">左盘（点击拿走）</div>
          <div className="min-h-[30px] flex flex-wrap gap-1">
            {left.map((id, i) => (
              <button key={i} onClick={() => setLeft((arr) => arr.filter((_, idx) => idx !== i))} className="text-lg">
                {FRUITS.find((f) => f.id === id)?.icon}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            {FRUITS.map((f) => (
              <button
                key={f.id}
                onClick={() => left.length < 10 && setLeft((arr) => [...arr, f.id])}
                className="flex-1 py-1 rounded-xl bg-white border border-slate-200 text-xs font-bold hover:border-[#1CB0F6]"
              >
                +{f.icon}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-200 space-y-2">
          <div className="text-xs font-extrabold text-[#DB2777]">右盘（点击拿走）</div>
          <div className="min-h-[30px] flex flex-wrap gap-1">
            {right.map((id, i) => (
              <button key={i} onClick={() => setRight((arr) => arr.filter((_, idx) => idx !== i))} className="text-lg">
                {FRUITS.find((f) => f.id === id)?.icon}
              </button>
            ))}
          </div>
          <div className="flex gap-1">
            {FRUITS.map((f) => {
              const disabled = mode === 'task' && task.forbidRight.includes(f.id as never);
              return (
                <button
                  key={f.id}
                  disabled={disabled}
                  onClick={() => right.length < 10 && setRight((arr) => [...arr, f.id])}
                  className={`flex-1 py-1 rounded-xl border text-xs font-bold ${
                    disabled ? 'bg-slate-100 border-slate-100 opacity-30' : 'bg-white border-slate-200 hover:border-[#FF8FB1]'
                  }`}
                >
                  +{f.icon}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {mode === 'task' && balanced && (
        <Button variant="success" className="w-full" onClick={() => { playCorrectSound(); loadTask((taskIdx + 1) % SCALE_TASKS.length); }}>
          🎉 平衡成功！进入下一关 →
        </Button>
      )}
    </Card>
  );
}

/* -------------------- 3. 互动拨钟表 -------------------- */
const CLOCK_TASKS = [
  { prompt: '任务 1：请从 8:20 往后拨 40 分钟，看看变成几点？', start: 8 * 60 + 20, target: 9 * 60 },
  { prompt: '任务 2：现在 7:10 放动画片，要放 25 分钟，拨到结束时间！', start: 7 * 60 + 10, target: 7 * 60 + 35 },
  { prompt: '任务 3：4:10 开始练琴 25 分钟，再休息 10 分钟，拨到休息结束！', start: 4 * 60 + 10, target: 4 * 60 + 45 },
  { prompt: '任务 4：一节课 40 分钟，3:00 上课，拨到下课时间！', start: 3 * 60, target: 3 * 60 + 40 },
  { prompt: '任务 5：现在是 10:15，倒退 25 分钟前是几点？', start: 10 * 60 + 15, target: 9 * 60 + 50 },
  { prompt: '任务 6：11:30 吃午饭，再过 50 分钟午休结束，拨到结束时间！', start: 11 * 60 + 30, target: 12 * 60 + 20 },
];

const CLOCK_VERIFY: VerifyQuestion[] = [
  {
    q: '分针从数字 12 顺时针走一圈回到 12，时针走了多少？',
    o: ['1 大格（1 小时）', '1 小格（1 分钟）', '也走了一整圈'],
    a: '1 大格（1 小时）',
    why: '分针走一圈是 60 分钟 = 1 小时，所以时针刚好走 1 个大数字格！',
  },
  {
    q: '从 8 时 20 分再过 40 分钟，为什么变成了 9 时整，而不是 8 时 60 分？',
    o: ['因为 60 分钟 = 1 小时，满 60 要向「时」进 1', '因为钟表只有 50 分钟', '因为时针跑得比分针快'],
    a: '因为 60 分钟 = 1 小时，满 60 要向「时」进 1',
    why: '时间是「六十进制」，满 60 分就进位成 1 小时！',
  },
  {
    q: '下午 3 时 15 分到 3 时 50 分，经过了多少分钟？',
    o: ['25 分钟', '35 分钟', '45 分钟'],
    a: '35 分钟',
    why: '都在 3 时这一小时内，直接用 50 − 15 = 35 分钟！',
  },
];

function ClockTool({ mode, onVerified }: { mode: ModeId; onVerified: () => void }) {
  const [taskIdx, setTaskIdx] = useState(0);
  const [totalMins, setTotalMins] = useState(CLOCK_TASKS[0].start);
  const [startMins, setStartMins] = useState(CLOCK_TASKS[0].start);
  const [feedback, setFeedback] = useState<'ok' | 'no' | null>(null);

  if (mode === 'verify') {
    return <VerifyQuiz title="互动钟表" questions={CLOCK_VERIFY} onPassAll={onVerified} />;
  }

  const task = CLOCK_TASKS[taskIdx];
  const normMins = ((totalMins % 720) + 720) % 720;
  const hour = Math.floor(normMins / 60) || 12;
  const minute = normMins % 60;
  const minAngle = minute * 6;
  const hourAngle = (normMins / 60) * 30;
  const diff = totalMins - startMins;

  const loadTask = (i: number) => {
    setTaskIdx(i);
    setTotalMins(CLOCK_TASKS[i].start);
    setStartMins(CLOCK_TASKS[i].start);
    setFeedback(null);
  };

  const checkClock = () => {
    const targetNorm = ((task.target % 720) + 720) % 720;
    if (normMins === targetNorm) {
      playCorrectSound();
      setFeedback('ok');
    } else {
      playWrongSound();
      setFeedback('no');
    }
  };

  return (
    <Card className="p-4 space-y-3">
      {mode === 'task' ? (
        <div className="bg-[#FFF1D6] border border-[#FFD07F] rounded-2xl p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-black text-[#B85D00]">第 {taskIdx + 1} / {CLOCK_TASKS.length} 关</div>
            <div className="text-xs font-extrabold text-slate-800 mt-0.5">{task.prompt}</div>
          </div>
          <button onClick={() => loadTask(taskIdx)} className="text-xs font-bold text-[#B85D00] shrink-0">
            <RotateCcw size={14} />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div>
            <div className="font-extrabold text-slate-800 text-sm">互动小钟表 · 自由拨针</div>
            <div className="text-xs text-slate-400">随时点「设为起点」算经过时间</div>
          </div>
          <button onClick={() => setStartMins(totalMins)} className="text-xs font-extrabold text-[#118BC6] bg-[#DFF5FF] px-2.5 py-1 rounded-full">
            设为起点
          </button>
        </div>
      )}

      <div className="flex items-center justify-around gap-3 bg-[#FFF8EB] border-2 border-[#FFD07F] rounded-2xl p-3">
        <svg viewBox="0 0 140 140" className="w-28 h-28 shrink-0 select-none">
          <circle cx="70" cy="70" r="62" fill="white" stroke="#FF9600" strokeWidth="4" />
          {Array.from({ length: 12 }).map((_, i) => {
            const num = i + 1;
            const ang = ((num * 30 - 90) * Math.PI) / 180;
            return (
              <text key={num} x={70 + 47 * Math.cos(ang)} y={70 + 47 * Math.sin(ang)} textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="bold" fill="#475569">
                {num}
              </text>
            );
          })}
          <line
            x1="70" y1="70"
            x2={70 + 30 * Math.sin((hourAngle * Math.PI) / 180)}
            y2={70 - 30 * Math.cos((hourAngle * Math.PI) / 180)}
            stroke="#1E293B" strokeWidth="4.5" strokeLinecap="round"
          />
          <line
            x1="70" y1="70"
            x2={70 + 46 * Math.sin((minAngle * Math.PI) / 180)}
            y2={70 - 46 * Math.cos((minAngle * Math.PI) / 180)}
            stroke="#1CB0F6" strokeWidth="3" strokeLinecap="round"
          />
          <circle cx="70" cy="70" r="4" fill="#FF9600" />
        </svg>

        <div className="space-y-1.5 text-center">
          <div className="text-3xl font-black text-slate-800 tabular-nums">
            {hour}:{String(minute).padStart(2, '0')}
          </div>
          <div className="text-xs font-bold text-[#B85D00]">{hour} 时 {minute === 0 ? '整' : `${minute} 分`}</div>
          <div className="text-xs font-extrabold text-[#118BC6] bg-white rounded-xl px-2.5 py-1 border border-[#9ADCFB]">
            距起点：{diff >= 0 ? `+${diff}` : diff} 分钟
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        <Button size="sm" variant="secondary" onClick={() => { setFeedback(null); setTotalMins((m) => m - 10); }}>-10分</Button>
        <Button size="sm" variant="secondary" onClick={() => { setFeedback(null); setTotalMins((m) => m - 5); }}>-5分</Button>
        <Button size="sm" variant="primary" onClick={() => { setFeedback(null); setTotalMins((m) => m + 5); }}>+5分</Button>
        <Button size="sm" variant="success" onClick={() => { setFeedback(null); setTotalMins((m) => m + 10); }}>+10分</Button>
      </div>

      {mode === 'task' && (
        <div className="space-y-2 pt-1">
          {feedback === 'ok' ? (
            <div className="flex items-center justify-between bg-[#E9F9DB] border border-[#B6EC8B] rounded-2xl px-3 py-2">
              <span className="text-xs font-extrabold text-[#3B8C00]">🎉 拨准啦！就是 {hour}:{String(minute).padStart(2, '0')}！</span>
              <Button size="sm" variant="success" onClick={() => loadTask((taskIdx + 1) % CLOCK_TASKS.length)}>下一关 →</Button>
            </div>
          ) : (
            <>
              {feedback === 'no' && <div className="text-xs font-bold text-[#B91C1C] text-center">还差一点哦，再看起点和经过时间拨一拨！</div>}
              <Button variant="primary" className="w-full" onClick={checkClock}>检查时间</Button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

/* -------------------- 4. 第四个教具：数轴蛙跳器 -------------------- */
const JUMPER_TASKS = [
  { prompt: '任务 1：青蛙在 8，想先凑成 10 再加 5（一共 +7），跳到 15！', start: 8, target: 15 },
  { prompt: '任务 2：青蛙从 4 出发，每次跳 +3 格，连跳 4 次（4×3），会落到哪里？', start: 0, target: 12 },
  { prompt: '任务 3：青蛙在 25，往回跳 8 格（先跳回 20，再往回跳 3），落到哪里？', start: 25, target: 17 },
  { prompt: '任务 4：从 6 出发，每次跳 +5 格，跳 4 次到达目标点！', start: 6, target: 26 },
  { prompt: '任务 5：青蛙在 14，先往右跳 +10，再往左跳 -3，最终停在哪里？', start: 14, target: 21 },
  { prompt: '任务 6：从 0 出发，用最少的跳数正好落到 28！', start: 0, target: 28 },
];

const JUMPER_VERIFY: VerifyQuestion[] = [
  {
    q: '算 8 + 7 时，先从 8 跳 2 格到 10，接下来还要再跳几格？',
    o: ['5 格（因为 7 拆成了 2 和 5）', '7 格', '2 格'],
    a: '5 格（因为 7 拆成了 2 和 5）',
    why: '「凑十法」把 7 拆成 2 + 5，先跳 2 到整十 10，再跳剩下的 5 到 15！',
  },
  {
    q: '青蛙每次跳 4 格、跳 3 次，和每次跳 3 格、跳 4 次，最后落点一样吗？',
    o: ['一样，都落到 12', '不一样，跳 4 次的更远', '不一样，取决于先跳几'],
    a: '一样，都落到 12',
    why: '3 × 4 = 4 × 3 = 12，交换乘数顺序，总路程不变！',
  },
  {
    q: '在数轴上往右边跳，数字会变得怎么样？',
    o: ['越来越大', '越来越小', '忽大忽小'],
    a: '越来越大',
    why: '数轴上越往右越大（加法），越往左越小（减法）。',
  },
];

function NumberLineTool({ mode, onVerified }: { mode: ModeId; onVerified: () => void }) {
  const [taskIdx, setTaskIdx] = useState(0);
  const [pos, setPos] = useState(JUMPER_TASKS[0].start);
  const [hops, setHops] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<'ok' | 'no' | null>(null);

  if (mode === 'verify') {
    return <VerifyQuiz title="数轴跳格" questions={JUMPER_VERIFY} onPassAll={onVerified} />;
  }

  const task = JUMPER_TASKS[taskIdx];
  const loadTask = (i: number) => {
    setTaskIdx(i);
    setPos(JUMPER_TASKS[i].start);
    setHops([]);
    setFeedback(null);
  };

  const jump = (delta: number) => {
    const next = Math.max(0, Math.min(30, pos + delta));
    if (next === pos) return;
    setPos(next);
    setHops((h) => [...h.slice(-6), delta]);
    setFeedback(null);
  };

  const checkPos = () => {
    if (pos === task.target) {
      playCorrectSound();
      setFeedback('ok');
    } else {
      playWrongSound();
      setFeedback('no');
    }
  };

  // 数轴窗口：显示 0..30
  const pct = (pos / 30) * 100;
  const targetPct = mode === 'task' ? (task.target / 30) * 100 : null;

  return (
    <Card className="p-4 space-y-3">
      {mode === 'task' ? (
        <div className="bg-[#F3E8FF] border border-[#D8B4FE] rounded-2xl p-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-black text-[#6B21A8]">第 {taskIdx + 1} / {JUMPER_TASKS.length} 关</div>
            <div className="text-xs font-extrabold text-slate-800 mt-0.5">{task.prompt}</div>
          </div>
          <button onClick={() => loadTask(taskIdx)} className="text-xs font-bold text-[#6B21A8] shrink-0">
            <RotateCcw size={14} />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <div>
            <div className="font-extrabold text-slate-800 text-sm">数轴蛙跳器 · 自由跳跃</div>
            <div className="text-xs text-slate-400">体会凑十、连加乘法与退位减法</div>
          </div>
          <button onClick={() => { setPos(0); setHops([]); }} className="text-xs font-bold text-slate-400">
            <RotateCcw size={13} />
          </button>
        </div>
      )}

      {/* 当前落点与路径 */}
      <div className="bg-[#FAF5FF] border-2 border-[#D8B4FE] rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-slate-500">
            跳跃记录：{hops.length ? hops.map((h) => (h > 0 ? `+${h}` : h)).join(' → ') : '还没起跳'}
          </div>
          <div className="text-lg font-black text-[#6B21A8]">当前：{pos}</div>
        </div>

        {/* 可视化数轴 0..30 */}
        <div className="relative pt-7 pb-4 px-2">
          {/* 青蛙当前位置 */}
          <div
            className="absolute top-0 -translate-x-1/2 text-xl transition-all duration-300"
            style={{ left: `calc(${pct}% * 0.92 + 4%)` }}
          >
            🐸
          </div>
          {/* 目标小红旗 */}
          {targetPct !== null && (
            <div
              className="absolute top-1 -translate-x-1/2 text-sm"
              style={{ left: `calc(${targetPct}% * 0.92 + 4%)` }}
            >
              🚩
            </div>
          )}
          <div className="h-2 bg-[#E9D5FF] rounded-full relative">
            <div
              className="h-full bg-[#A855F7] rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-bold text-slate-400 mt-1.5">
            <span>0</span>
            <span>5</span>
            <span>10</span>
            <span>15</span>
            <span>20</span>
            <span>25</span>
            <span>30</span>
          </div>
        </div>
      </div>

      {/* 跳跃步长按钮 */}
      <div className="grid grid-cols-6 gap-1.5">
        {[-5, -3, -1, 1, 3, 5].map((step) => (
          <button
            key={step}
            onClick={() => jump(step)}
            className={`py-2 rounded-xl border-2 text-xs font-black transition-all active:translate-y-[1px] ${
              step > 0
                ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#317800]'
                : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            {step > 0 ? `+${step}` : step}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="secondary" onClick={() => jump(-10)}>往左大跳 -10</Button>
        <Button size="sm" variant="primary" onClick={() => jump(10)}>往右大跳 +10</Button>
      </div>

      {mode === 'task' && (
        <div className="space-y-2 pt-1">
          {feedback === 'ok' ? (
            <div className="flex items-center justify-between bg-[#E9F9DB] border border-[#B6EC8B] rounded-2xl px-3 py-2">
              <span className="text-xs font-extrabold text-[#3B8C00]">🎉 跳到 {task.target} 啦！</span>
              <Button size="sm" variant="success" onClick={() => loadTask((taskIdx + 1) % JUMPER_TASKS.length)}>下一关 →</Button>
            </div>
          ) : (
            <>
              {feedback === 'no' && <div className="text-xs font-bold text-[#B91C1C] text-center">青蛙现在在 {pos}，小红旗在 {task.target}，再跳跳看！</div>}
              <Button variant="primary" className="w-full" onClick={checkPos}>检查落点</Button>
            </>
          )}
        </div>
      )}
    </Card>
  );
}

/* -------------------- 应用题专属联动摆一摆 -------------------- */

interface ParsedShareProblem {
  firstNum: number;
  secondNum?: number;
  step1Op?: '+' | '-';
  groups: number;
}

function parseShareProblem(questionText: string, askText: string): ParsedShareProblem | null {
  const full = `${questionText} ${askText}`;
  if (!/平均分|分给|分成|每组|每人|每条|每份/.test(full)) return null;
  const nums = (questionText.match(/\d+/g) ?? []).map((n) => Number(n)).filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length === 2) {
    const [total, groups] = nums;
    if (groups >= 2 && groups <= 12 && total >= groups) {
      return { firstNum: total, groups };
    }
  }
  if (nums.length >= 3) {
    const a = nums[0];
    const b = nums[1];
    const groups = nums[nums.length - 1];
    const isSub = /留出|拿走|吃掉|用去|卖掉|送给|剪掉|少|飞走|下车/.test(questionText);
    const step1Op: '+' | '-' = isSub ? '-' : '+';
    const intermediate = step1Op === '+' ? a + b : a - b;
    if (groups >= 2 && groups <= 12 && intermediate >= groups) {
      return { firstNum: a, secondNum: b, step1Op, groups };
    }
  }
  return null;
}

function ProblemContextLab({ context }: { context: ProblemLabContext }) {
  const share = parseShareProblem(context.questionText, context.askText);
  const nums = context.questionText.match(/\d+(?:\.\d+)?/g) ?? [];
  const [step1Done, setStep1Done] = useState(() => !share?.secondNum);
  const [perGroup, setPerGroup] = useState(0);

  if (!share) {
    return (
      <Card className="p-3.5 bg-[#F0FAFF] border-2 border-[#9ADCFB] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#0B6FA4]">🧩 对照当前题目摆一摆</span>
          {context.category && (
            <span className="text-[11px] font-bold text-[#118BC6] bg-white px-2 py-0.5 rounded-full border border-[#9ADCFB]">
              {context.category}
            </span>
          )}
        </div>
        <div className="text-xs text-slate-700 leading-relaxed">
          {context.questionText} <span className="font-bold text-slate-900">{context.askText}</span>
        </div>
        {nums.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
            <span className="text-[11px] font-bold text-slate-500">题目数字：</span>
            {nums.map((n, i) => (
              <span key={`${n}-${i}`} className="text-xs font-black px-2 py-0.5 rounded-lg bg-white text-[#118BC6] border border-[#9ADCFB]">
                {n}
              </span>
            ))}
            <span className="text-[11px] text-slate-500">可在下方自由摆弄教具验证</span>
          </div>
        )}
      </Card>
    );
  }

  const totalAfterStep1 = share.secondNum !== undefined
    ? (share.step1Op === '-' ? share.firstNum - share.secondNum : share.firstNum + share.secondNum)
    : share.firstNum;
  const remaining = Math.max(0, totalAfterStep1 - perGroup * share.groups);
  const canGiveOneMore = step1Done && remaining >= share.groups;
  const maxPerGroup = Math.floor(totalAfterStep1 / share.groups);

  const resetAll = () => {
    setStep1Done(!share.secondNum);
    setPerGroup(0);
  };

  return (
    <Card className="p-4 bg-[#FFFDF2] border-2 border-[#FFE066] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#9A5B00]">🍪 本题专属教具 · 一步步摆给它分一分</span>
        <button
          onClick={resetAll}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-700"
        >
          <RotateCcw size={12} /> 重摆
        </button>
      </div>

      <div className="text-xs text-slate-700 bg-white/80 rounded-xl px-3 py-2 border border-[#FFE066]/60 leading-relaxed">
        {context.questionText} <span className="font-bold text-slate-900">{context.askText}</span>
      </div>

      {/* 两步题的第一步可视化 */}
      {share.secondNum !== undefined && (
        <div className="bg-white rounded-2xl p-3 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-700">
              第 1 步：{share.step1Op === '+' ? '先把两部分合起来' : '先减去拿走/留出的部分'}
            </span>
            {!step1Done ? (
              <Button size="sm" variant="primary" onClick={() => setStep1Done(true)}>
                {share.step1Op === '+'
                  ? `合起来 (${share.firstNum} + ${share.secondNum})`
                  : `减去 (${share.firstNum} − ${share.secondNum})`}
              </Button>
            ) : (
              <span className="text-xs font-black text-[#3B8C00] bg-[#E9F9DB] px-2.5 py-1 rounded-full">
                {share.firstNum} {share.step1Op} {share.secondNum} = {totalAfterStep1}
              </span>
            )}
          </div>
          {!step1Done && (
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span className="px-2.5 py-1 rounded-lg bg-[#DFF5FF] text-[#0B6FA4]">原来：{share.firstNum}</span>
              <span>{share.step1Op}</span>
              <span className="px-2.5 py-1 rounded-lg bg-[#FFE8CC] text-[#9A5B00]">
                {share.step1Op === '+' ? '又拿来' : '拿走/留出'}：{share.secondNum}
              </span>
            </div>
          )}
        </div>
      )}

      {/* 第二步：平均分给 N 份 */}
      <div className={`bg-white rounded-2xl p-3 border border-slate-200 space-y-2.5 ${!step1Done ? 'opacity-50 pointer-events-none' : ''}`}>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-extrabold text-slate-700">
            {share.secondNum !== undefined ? '第 2 步：' : ''}把 {totalAfterStep1} 平均分给 {share.groups} 份（还剩 {remaining}）
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              disabled={!canGiveOneMore}
              onClick={() => setPerGroup((p) => p + 1)}
            >
              每份发 1 个
            </Button>
            <Button
              size="sm"
              variant="success"
              disabled={!canGiveOneMore}
              onClick={() => setPerGroup(maxPerGroup)}
            >
              一键平均分
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Array.from({ length: share.groups }, (_, idx) => (
            <div key={idx} className="rounded-xl border-2 border-[#9ADCFB] bg-[#F0FAFF] p-2 text-center space-y-1">
              <div className="text-[11px] font-bold text-[#0B6FA4]">第 {idx + 1} 份</div>
              <div className="flex flex-wrap justify-center gap-0.5 min-h-[20px]">
                {Array.from({ length: Math.min(perGroup, 16) }, (_, k) => (
                  <span key={k} className="inline-block w-2 h-2 rounded-full bg-[#FF9600]" />
                ))}
                {perGroup > 16 && <span className="text-[10px] font-bold text-[#FF9600]">…</span>}
              </div>
              <div className="text-xs font-black text-slate-800">{perGroup} 个</div>
            </div>
          ))}
        </div>

        {step1Done && remaining === 0 && (
          <div className="text-xs font-extrabold text-[#3B8C00] bg-[#E9F9DB] border border-[#B6EC8B] rounded-xl px-3 py-2 text-center">
            🎉 刚好分完！{totalAfterStep1} ÷ {share.groups} = {perGroup}，每份分到 {perGroup} 个！
          </div>
        )}
      </div>
    </Card>
  );
}
