import { useEffect, useState } from 'react';
import { Card, Button, StarBadge } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { MascotSVG } from '@/components/MascotSVG';
import { OfflineSocraticTutor } from '@/components/OfflineSocraticTutor';
import { MathManipulatives } from '@/components/MathManipulatives';
import { MathConjectureTab } from '@/components/MathConjectureTab';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { recordAnswer } from '@/lib/useAppState';
import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { loadBank, peekBank, type BankPlay, type BankReading } from '@/lib/bank';
import { STAR_VALUE_MAIN, STAR_VALUE_REVIEW, FAST_READ_SECONDS } from '@/lib/economy';
import { masteryOf, pickByPriority } from '@/lib/itemMemory';
import { splitClauses, saveReadSeconds, avgReadSeconds } from '@/lib/text';
import { Calculator, RotateCcw, Delete, BookOpenText, Check } from 'lucide-react';

type Level = 'addsub' | 'mul' | 'mixed' | 'challenge';

const LEVELS: { id: Level; label: string; desc: string }[] = [
  { id: 'addsub', label: '加减', desc: '100以内加减法' },
  { id: 'mul', label: '乘法', desc: '表内乘法' },
  { id: 'mixed', label: '混合', desc: '加减乘法混合' },
  { id: 'challenge', label: '挑战', desc: '两步运算+求未知数' },
];

interface MathQ { text: string; answer: number; }

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function genAddSub(): MathQ {
  if (Math.random() < 0.5) {
    const a = randInt(1, 98);
    const b = randInt(1, 100 - a);
    return { text: `${a} + ${b} = ?`, answer: a + b };
  }
  const a = randInt(2, 100);
  const b = randInt(1, a);
  return { text: `${a} − ${b} = ?`, answer: a - b };
}

function genMul(): MathQ {
  const a = randInt(1, 9);
  const b = randInt(1, 9);
  return { text: `${a} × ${b} = ?`, answer: a * b };
}

function genMixed(): MathQ {
  const r = Math.random();
  if (r < 0.5) return genAddSub();
  return genMul();
}

function genChallenge(): MathQ {
  const t = randInt(0, 2);
  if (t === 0) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const c = randInt(1, 20);
    return { text: `${a} × ${b} + ${c} = ?`, answer: a * b + c };
  }
  if (t === 1) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const c = randInt(1, Math.min(a * b - 1, 20));
    return { text: `${a} × ${b} − ${c} = ?`, answer: a * b - c };
  }
  if (Math.random() < 0.5) {
    const b = randInt(5, 50);
    const c = randInt(b + 1, b + 50);
    return { text: `? + ${b} = ${c}`, answer: c - b };
  }
  const b = randInt(2, 9);
  const c = randInt(2, 9);
  return { text: `? × ${b} = ${b * c}`, answer: c };
}

function genQuestion(level: Level): MathQ {
  switch (level) {
    case 'addsub': return genAddSub();
    case 'mul': return genMul();
    case 'mixed': return genMixed();
    case 'challenge': return genChallenge();
  }
}

const CN_NUMS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

function numToCN(n: number): string {
  if (n === 10) return '一十';
  if (n < 10) return CN_NUMS[n];
  if (n < 20) return '十' + (n % 10 > 0 ? CN_NUMS[n % 10] : '');
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return CN_NUMS[tens] + '十' + (ones > 0 ? CN_NUMS[ones] : '');
}

function kouJiu(a: number, b: number): string {
  const p = a * b;
  const aCN = CN_NUMS[a];
  const bCN = CN_NUMS[b];
  if (p < 10) return `${aCN}${bCN}得${CN_NUMS[p]}`;
  return `${aCN}${bCN}${numToCN(p)}`;
}

export function MathPage({ state }: { state: AppState }) {
  const [tab, setTab] = useState<'word' | 'quiz' | 'table' | 'lab' | 'conjecture'>('word');

  return (
    <div className="space-y-4">
      <PageBanner
        title="数学闯关"
        subtitle="读懂题意 · 教具验证 · 每日猜想"
        theme="violet"
        mood="think"
        icon={<Calculator size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · 今日 +{state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0}
          </div>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setTab('word')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'word'
              ? 'bg-[#CE82FF] text-white border-b-4 border-[#A855F7]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#D8B4FE]'
          }`}
        >应用题</button>
        <button
          onClick={() => setTab('lab')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'lab'
              ? 'bg-[#CE82FF] text-white border-b-4 border-[#A855F7]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#D8B4FE]'
          }`}
        >数字教具</button>
        <button
          onClick={() => setTab('conjecture')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'conjecture'
              ? 'bg-[#CE82FF] text-white border-b-4 border-[#A855F7]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#D8B4FE]'
          }`}
        >每日猜想 +10⭐</button>
        <button
          onClick={() => setTab('quiz')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'quiz'
              ? 'bg-[#CE82FF] text-white border-b-4 border-[#A855F7]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#D8B4FE]'
          }`}
        >口算热身</button>
        <button
          onClick={() => setTab('table')}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'table'
              ? 'bg-[#CE82FF] text-white border-b-4 border-[#A855F7]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#D8B4FE]'
          }`}
        >口诀表</button>
      </div>

      {tab === 'word'
        ? <WordTab state={state} />
        : tab === 'lab'
          ? <MathManipulatives />
          : tab === 'conjecture'
            ? <MathConjectureTab state={state} />
            : tab === 'quiz'
              ? <QuizTab />
              : <TableTab />}
    </div>
  );
}

/**
 * 应用题：先读题、再想用哪一步，最后才动笔算。
 * 二年级的难点从来不是算得快，而是「有没有读懂、知不知道先做什么」。
 * 所以这里只给选择题，不给孩子键盘——键盘会把她推回「见数就算」。
 * 每道题答完都讲一句 why，答错也知道错在哪。
 */
const WORD_CATS = ['两步应用', '逆向', '搭配', '时间与长度', '数感'];
const WORD_ROUND = 5;

function pickRound(pool: BankReading[], cats: string[] = WORD_CATS, roundSize = WORD_ROUND): BankReading[] {
  // 每一类各取一题：一轮里换着角度想，不让她连着做五道同型。
  // 类内部不再随机抽，而是挑「最该做的那道」——没做过 > 做错过 > 还没掌握。
  const byCat: Record<string, BankReading[]> = {};
  for (const q of pool) {
    const cat = q.lv || cats[0] || '两步应用';
    (byCat[cat] ?? (byCat[cat] = [])).push(q);
  }
  const picked: BankReading[] = [];
  for (const cat of cats) {
    const list = byCat[cat];
    if (list?.length) picked.push(pickByPriority(list, (q) => q.id, 1)[0]);
  }
  const rest = pool.filter((q) => !picked.includes(q));
  if (picked.length < roundSize) {
    picked.push(...pickByPriority(rest, (q) => q.id, roundSize - picked.length));
  }
  return picked.filter(Boolean).slice(0, roundSize);
}

/**
 * 搭配类的卡片互动：真的用手配一遍，而不是选一个数字。
 * 二上「数学广角·搭配」真正难的是「不重不漏」——这个背不出来，得自己配着数。
 * 配满全部组合算通关；配重复、或同一张卡重复用，当场提示，不扣分。
 */
function PlayBoard({ def, onComplete }: { def: BankPlay; onComplete: () => void }) {
  const total = def.total ?? def.left.length * def.right.length;
  const [pickL, setPickL] = useState<number | null>(null);
  const [pairs, setPairs] = useState<{ l: number; r: number }[]>([]);
  const [tip, setTip] = useState('');

  const label = (p: { l: number; r: number }) =>
    def.concat ? `${def.left[p.l]}${def.right[p.r]}` : `${def.left[p.l]} + ${def.right[p.r]}`;

  const tapL = (i: number) => { setPickL(i); setTip(''); };
  const tapR = (j: number) => {
    if (pickL === null) { setTip('先点左边的一张'); return; }
    if (def.noSame && pickL === j) { setTip('同一张卡片只能用一次，换一张'); return; }
    if (def.mustMatch && pickL !== j) { setTip('这两只不是同一双，再找找'); return; }
    if (pairs.some((p) => p.l === pickL && p.r === j)) { setTip('这条配过了，换一条'); return; }
    const np = [...pairs, { l: pickL, r: j }];
    setPairs(np);
    setPickL(null);
    setTip('');
    if (np.length >= total) onComplete();
  };

  return (
    <div className="space-y-3">
      <Card className="p-4 space-y-3">
        {def.prompt && <div className="text-sm text-gray-600 leading-relaxed">{def.prompt}</div>}
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400">已配 {pairs.length} / {total}</span>
          {pairs.length >= total && <span className="text-xs font-bold text-emerald-600">全部配完</span>}
        </div>
        <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
          <div className="h-full bg-blue-400 transition-all" style={{ width: `${Math.min(100, (pairs.length / total) * 100)}%` }} />
        </div>

        <div>
          <div className="text-[11px] text-gray-400 mb-1.5">{def.leftLabel ?? '左边'}</div>
          <div className="flex flex-wrap gap-2">
            {def.left.map((t, i) => {
              const used = pairs.filter((p) => p.l === i).length;
              return (
                <button
                  key={`${t}-${i}`}
                  onClick={() => tapL(i)}
                  className={`px-3 py-2 rounded-xl border text-sm font-medium transition-all active:scale-95 ${
                    pickL === i ? 'bg-blue-500 border-blue-500 text-white' : 'bg-white border-gray-200 text-gray-700'
                  }`}
                >
                  {t}
                  {used > 0 && <span className="ml-1 text-[10px] opacity-60">×{used}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-[11px] text-gray-400 mb-1.5">{def.rightLabel ?? '右边'}</div>
          <div className="flex flex-wrap gap-2">
            {def.right.map((t, j) => (
              <button
                key={`${t}-${j}`}
                onClick={() => tapR(j)}
                className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 transition-all active:scale-95"
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {tip && <div className="text-xs text-amber-600">{tip}</div>}

        {pairs.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {pairs.map((p, i) => (
              <span key={i} className="text-[11px] px-2 py-1 rounded-full bg-emerald-50 text-emerald-700">
                {label(p)}
              </span>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export interface WordTabProps {
  state: AppState;
  itemsOverride?: BankReading[];
  cats?: string[];
  roundSize?: number;
  title?: string;
  subtitle?: string;
  footerNote?: string;
}

export function WordTab({
  state,
  itemsOverride,
  cats = WORD_CATS,
  roundSize = WORD_ROUND,
  title = '应用题闯关',
  subtitle = '先逐句读题、再说清先算哪一步，最后才出选项',
  footerNote = '每轮 5 题，五个角度各一题；搭配类是用卡片自己配，不是选答案',
}: WordTabProps) {
  const [pool, setPool] = useState<BankReading[] | null>(() => itemsOverride ?? null);
  /** 每道题这一轮值几星：已经掌握的题只给复习价 */
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [round, setRound] = useState<BankReading[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [earned, setEarned] = useState(0);
  const [finished, setFinished] = useState(false);
  const [started, setStarted] = useState(false);
  /** 每题三段：read 逐句点 → gate 先算哪步 → answer 选答案 */
  const [phase, setPhase] = useState<'read' | 'gate' | 'answer'>('read');
  const [chips, setChips] = useState<number[]>([]);
  const [gatePick, setGatePick] = useState<string | null>(null);
  const [readAt, setReadAt] = useState(0);
  const [readTimes, setReadTimes] = useState<number[]>([]);
  /** 本题是不是「点得太快」——不到 3 秒点完，本题不计星（但还可以答） */
  const [fastRead, setFastRead] = useState(false);
  const [showLabDrawer, setShowLabDrawer] = useState(false);

  const begin = (p: BankReading[]) => {
    const picked = pickRound(p, cats, roundSize);
    const priceMap: Record<string, number> = {};
    picked.forEach((q) => {
      priceMap[q.id] = masteryOf(state, `m:${q.id}`) === 'mastered' ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN;
    });
    setPrices(priceMap);
    setPool(p);
    setRound(picked);
    setIdx(0);
    setPicked(null);
    setCorrectCount(0);
    setEarned(0);
    setFinished(false);
    setPhase('read');
    setChips([]);
    setGatePick(null);
    setFastRead(false);
    setReadAt(Date.now());
    setReadTimes([]);
    setStarted(true);
  };

  useEffect(() => {
    if (itemsOverride) {
      setPool(itemsOverride);
      return;
    }
    let alive = true;
    const cached = peekBank();
    if (cached?.MATH?.length) setPool(cached.MATH);
    loadBank()
      .then((d) => { if (alive && d.MATH?.length) setPool(d.MATH); })
      .catch(() => { /* 离线时用缓存，缓存也没有就提示联网 */ });
    return () => { alive = false; };
  }, [itemsOverride]);

  if (finished) {
    const acc = Math.round((correctCount / Math.max(1, round.length)) * 100);
    return (
      <Card className="p-8 text-center space-y-3">
        <MascotSVG mood={acc >= 80 ? 'celebrate' : 'cheer'} size={104} className="animate-mascot-float mx-auto" />
        <div className="font-black text-xl text-slate-800">应用题完成！</div>
        <div className="text-gray-500">答对 {correctCount} / {round.length} 题，正确率 {acc}%</div>
        {readTimes.length > 0 && (
          <div className="text-sm text-gray-500">
            读题平均 {Math.round(readTimes.reduce((a, b) => a + b, 0) / readTimes.length)} 秒
            <span className="text-gray-400">（最快 {Math.min(...readTimes)} 秒 · 最慢 {Math.max(...readTimes)} 秒）</span>
          </div>
        )}
        <StarBadge amount={earned} size="lg" />
        <div className="flex gap-2 justify-center pt-2">
          <Button variant="secondary" onClick={() => setStarted(false)}>换一组</Button>
          <Button onClick={() => pool && begin(pool)}><RotateCcw size={16} className="mr-1" />再来一轮</Button>
        </div>
      </Card>
    );
  }

  if (!started) {
    if (!pool) {
      return (
        <Card className="p-8 text-center text-sm text-gray-400">
          题目还在路上，请联网后再打开这一页
        </Card>
      );
    }
    const lastAvg = avgReadSeconds(pool.map((x) => x.id));
    return (
      <div className="space-y-3">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600">
              <BookOpenText size={26} />
            </div>
            <div>
              <div className="font-bold text-gray-800">{title}</div>
              <div className="text-sm text-gray-400">{subtitle}</div>
            </div>
          </div>
        </Card>
        {cats.map((cat) => {
          const n = pool.filter((q) => q.lv === cat).length;
          return (
            <div key={cat} className="flex items-center justify-between bg-white rounded-2xl px-4 py-3 shadow-sm">
              <span className="text-sm font-medium text-gray-700">{cat}</span>
              <span className="text-xs text-gray-400">{n} 题</span>
            </div>
          );
        })}
        <div className="text-xs text-gray-400 text-center">{footerNote}</div>
        {lastAvg !== null && (
          <div className="text-xs text-gray-500 text-center bg-amber-50 rounded-xl py-2">
            上次读题平均 <b>{lastAvg}</b> 秒{lastAvg < 15 ? '（偏快，可能在猜）' : '（读进去了）'}
          </div>
        )}
        <Button className="w-full" onClick={() => begin(pool)}>开始</Button>
      </div>
    );
  }

  const q = round[idx];
  const ask = q.qs[0];
  const isRight = picked !== null && picked === ask.a;
  const clauses = splitClauses(q.text);
  const gate = q.gate;

  const tapClause = (i: number) => {
    if (chips.includes(i)) return;
    const nx = [...chips, i];
    setChips(nx);
    if (nx.length >= clauses.length) {
      const ms = Date.now() - readAt;
      const sec = Math.max(1, Math.round(ms / 1000));
      saveReadSeconds(q.id, sec);
      setReadTimes((t) => [...t, sec]);
      // 一题 5～6 句，3 秒内全点完基本等于没读，只是把「已读」点绿。
      // 这种情况下本题整题不计星（不扣星），答对也只记为「做过」。
      // 只有 3 句以上的长题才判「太快」；一两句的短题 3 秒读完是正常的
      const tooFast = clauses.length >= 3 && ms < FAST_READ_SECONDS * 1000;
      setFastRead(tooFast);
      if (!tooFast && !q.play) {
        const got = recordAnswer(true, 1, 'math', { itemId: `read:m:${q.id}` });
        setEarned((e) => e + got);
      }
      setPhase(gate && !q.play ? 'gate' : 'answer');
    }
  };

  const pickGate = (opt: string) => {
    if (!gate || gatePick) return;
    setGatePick(opt);
    if (opt === gate.a) setPhase('answer');
  };

  const choose = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    // 「点得太快」判定的题：整题 0 星，答错也不倒扣
    const price = fastRead ? 0 : prices[q.id] ?? STAR_VALUE_MAIN;
    if (opt === ask.a) {
      playCorrectSound();
      setCorrectCount((c) => c + 1);
      const got = recordAnswer(true, price, 'math', { itemId: `m:${q.id}` });
      setEarned((e) => e + got);
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'math', { itemId: `m:${q.id}`, noPenalty: fastRead });
    }
  };

  const next = () => {
    setPhase('read');
    setChips([]);
    setGatePick(null);
    setShowLabDrawer(false);
    setFastRead(false);
    setReadAt(Date.now());
    if (idx + 1 < round.length) {
      setIdx(idx + 1);
      setPicked(null);
    } else {
      setFinished(true);
    }
  };

  const completePlay = () => {
    if (picked) return;
    setPicked(ask.a);
    setCorrectCount((c) => c + 1);
    const price = fastRead ? 0 : prices[q.id] ?? STAR_VALUE_MAIN;
    const got = recordAnswer(true, price, 'math', { itemId: `m:${q.id}` });
    setEarned((e) => e + got);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setStarted(false)} className="text-blue-500 font-medium text-sm">← 返回</button>
        <span className="text-sm text-gray-400">第 {idx + 1} / {round.length} 题</span>
      </div>

      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-blue-600 bg-blue-50 rounded-full px-2 py-0.5">{q.lv}</span>
          {prices[q.id] === STAR_VALUE_REVIEW && (
            <span className="text-[11px] font-medium text-amber-600 bg-amber-50 rounded-full px-2 py-0.5">复习 · 1⭐</span>
          )}
          <span className="text-[11px] text-gray-400">{q.t}</span>
        </div>
        {phase === 'read' ? (
          <>
            <div className="text-xs text-gray-500">一句一句读，读完一块点一块；点全了才出选项</div>
            <div className="flex flex-wrap gap-2">
              {clauses.map((c, i) => {
                const done = chips.includes(i);
                return (
                  <button
                    key={`${c}-${i}`}
                    onClick={() => tapClause(i)}
                    className={`px-3 py-2 rounded-xl border text-sm font-medium transition-all active:scale-95 ${
                      done ? 'bg-blue-50 border-blue-300 text-blue-700 line-through decoration-blue-300' : 'bg-white border-gray-200 text-gray-700'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
            <div className="text-xs text-gray-400">已读 {chips.length} / {clauses.length} 句</div>
          </>
        ) : (
          <>
            <div className="text-base leading-relaxed text-gray-800">{q.text}</div>
            <div className="text-base font-bold text-gray-900">{ask.q}</div>
          </>
        )}
        {fastRead && phase !== 'read' && (
          <div className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            这题点得太快了（不到 {FAST_READ_SECONDS} 秒），本题没有星星 —— 但可以继续答，读懂题比拿星重要。
          </div>
        )}
      </Card>

      {q.play ? (
        <PlayBoard key={q.id} def={q.play} onComplete={completePlay} />
      ) : phase === 'gate' && gate ? (
        <Card className="p-4 space-y-2">
          <div className="text-sm font-bold text-blue-700">{gate.q}</div>
          {gate.o.map((opt) => {
            const chosen = gatePick === opt;
            const good = opt === gate.a;
            const style = gatePick === null
              ? 'bg-white border-gray-200 text-gray-700'
              : chosen && good
                ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
                : chosen
                  ? 'bg-rose-50 border-rose-300 text-rose-600'
                  : 'bg-white border-gray-200 text-gray-400';
            return (
              <button
                key={opt}
                onClick={() => pickGate(opt)}
                className={`w-full text-left px-4 py-3 rounded-2xl border text-sm font-medium transition-all active:scale-[0.99] ${style}`}
              >
                {opt}
              </button>
            );
          })}
          {gatePick !== null && gatePick !== gate.a && (
            <div className="text-xs text-amber-600">回到题干里找一找：这一步要用哪几个数？</div>
          )}
        </Card>
      ) : phase !== 'answer' ? null : (
      <div className="space-y-2">
        {ask.o.map((opt) => {
          const chosen = picked === opt;
          const good = opt === ask.a;
          const style = picked === null
            ? 'bg-white border-gray-200 text-gray-700'
            : good
              ? 'bg-emerald-50 border-emerald-400 text-emerald-700'
              : chosen
                ? 'bg-rose-50 border-rose-300 text-rose-600'
                : 'bg-white border-gray-200 text-gray-400';
          return (
            <button
              key={opt}
              onClick={() => choose(opt)}
              className={`w-full text-left px-4 py-3 rounded-2xl border text-sm font-medium transition-all active:scale-[0.99] ${style}`}
            >
              <span className="inline-flex items-center gap-2">
                {picked !== null && good && <Check size={15} />}
                {opt}
              </span>
            </button>
          );
        })}
      </div>
      )}

      {phase === 'answer' && !q.play && (
        <OfflineSocraticTutor
          key={q.id}
          category={q.lv}
          questionText={q.text}
          askText={ask.q}
          why={ask.why}
          gateAnswer={gate?.a}
          answered={picked !== null}
          isCorrect={isRight}
          pickedOption={picked}
          onOpenLab={() => setShowLabDrawer((v) => !v)}
        />
      )}

      {showLabDrawer && phase === 'answer' && (
        <MathManipulatives
          key={`lab-${q.id}`}
          initialTool={q.lv.includes('时间') ? 'clock' : 'blocks'}
          initialMode="free"
          problemContext={{
            title: q.t,
            category: q.lv,
            questionText: q.text,
            askText: ask.q,
          }}
        />
      )}

      {picked !== null && (
        <>
          <Button className="w-full" onClick={next}>
            {idx + 1 < round.length ? '下一题' : '看结果'}
          </Button>
        </>
      )}
    </div>
  );
}

function QuizTab() {
  const [level, setLevel] = useState<Level | null>(null);
  const [questions, setQuestions] = useState<MathQ[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [input, setInput] = useState('');
  const [showResult, setShowResult] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [earned, setEarned] = useState(0);
  const [lastGain, setLastGain] = useState(0);

  const startRound = (lv: Level) => {
    const qs = Array.from({ length: 10 }, () => genQuestion(lv));
    setQuestions(qs);
    setLevel(lv);
    setQIdx(0);
    setInput('');
    setShowResult(false);
    setCorrectCount(0);
    setFinished(false);
    setEarned(0);
    setLastGain(0);
  };

  if (!level || finished) {
    if (finished) {
      const accuracy = Math.round((correctCount / 10) * 100);
      return (
        <Card className="p-8 text-center space-y-3">
          <MascotSVG mood={accuracy >= 80 ? 'celebrate' : 'cheer'} size={104} className="animate-mascot-float mx-auto" />
          <div className="font-black text-xl text-slate-800">闯关完成！</div>
          <div className="text-gray-500">答对 {correctCount} / 10 题，正确率 {accuracy}%</div>
          <StarBadge amount={earned} size="lg" />
          <div className="flex gap-2 justify-center pt-2">
            <Button variant="secondary" onClick={() => setLevel(null)}>选其他关卡</Button>
            <Button onClick={() => level && startRound(level)}><RotateCcw size={16} className="mr-1" />再来一轮</Button>
          </div>
        </Card>
      );
    }
    return (
      <div className="space-y-3">
        {LEVELS.map((lv) => (
          <Card key={lv.id} onClick={() => startRound(lv.id)} className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-2xl font-bold text-blue-600">
                {lv.label[0]}
              </div>
              <div>
                <div className="font-bold text-gray-800">{lv.label}</div>
                <div className="text-sm text-gray-400">{lv.desc}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  }

  const q = questions[qIdx];
  const isCorrect = parseInt(input, 10) === q.answer;

  const handleSubmit = () => {
    if (showResult || input === '') return;
    setShowResult(true);
    if (isCorrect) {
      playCorrectSound();
      setCorrectCount((c) => c + 1);
      const got = recordAnswer(true, 1, 'math', { quick: true });
      setLastGain(got);
      setEarned((e) => e + got);
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'math');
    }
  };

  const handleNext = () => {
    if (qIdx + 1 < 10) {
      setQIdx(qIdx + 1);
      setInput('');
      setShowResult(false);
    } else {
      setFinished(true);
    }
  };

  const pressKey = (k: string) => {
    if (showResult) return;
    if (k === 'back') {
      setInput((s) => s.slice(0, -1));
    } else if (k === 'ok') {
      handleSubmit();
    } else {
      setInput((s) => (s.length < 4 ? s + k : s));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setLevel(null)} className="text-blue-500 font-medium text-sm">← 选关卡</button>
        <span className="text-sm text-gray-400">第 {qIdx + 1} / 10 题</span>
      </div>

      <Card className="p-8 text-center">
        <div className="text-3xl font-bold text-gray-800 mb-6">{q.text}</div>
        <div className={`text-5xl font-bold mb-4 min-h-[3rem] flex items-center justify-center ${showResult ? (isCorrect ? 'text-emerald-500' : 'text-rose-500') : 'text-gray-800'}`}>
          {input || '?'}
        </div>
        {showResult && (
          <div className={`text-sm font-medium ${isCorrect ? 'text-emerald-600' : 'text-rose-600'}`}>
            {isCorrect ? (lastGain > 0 ? `答对了！+${lastGain}⭐` : '答对了！今天的口算额度用完了，接着练不给星') : `答案是 ${q.answer}`}
          </div>
        )}
      </Card>

      {!showResult && (
        <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button key={n} onClick={() => pressKey(n)} className="py-4 rounded-xl bg-gray-50 hover:bg-blue-50 text-2xl font-bold text-gray-700 border border-gray-100 active:scale-95 transition-all">{n}</button>
          ))}
          <button onClick={() => pressKey('back')} className="py-4 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-100 active:scale-95 transition-all flex items-center justify-center"><Delete size={22} className="text-gray-500" /></button>
          <button onClick={() => pressKey('0')} className="py-4 rounded-xl bg-gray-50 hover:bg-blue-50 text-2xl font-bold text-gray-700 border border-gray-100 active:scale-95 transition-all">0</button>
          <button onClick={() => pressKey('ok')} className="py-4 rounded-xl bg-blue-500 hover:bg-blue-600 text-white text-lg font-bold border border-blue-500 active:scale-95 transition-all">确认</button>
        </div>
      )}

      {showResult && (
        <Button className="w-full" onClick={handleNext}>
          {qIdx + 1 < 10 ? '下一题' : '查看结果'}
        </Button>
      )}
    </div>
  );
}

function TableTab() {
  const [selected, setSelected] = useState<{ a: number; b: number; text: string } | null>(null);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="w-10 h-10 text-xs text-gray-400 border border-gray-100"></th>
                {Array.from({ length: 9 }, (_, i) => (
                  <th key={i} className="w-10 h-10 text-sm font-bold text-blue-600 border border-gray-100 bg-blue-50">{i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 9 }, (_, i) => (
                <tr key={i}>
                  <td className="w-10 h-10 text-sm font-bold text-blue-600 border border-gray-100 bg-blue-50 text-center">{i + 1}</td>
                  {Array.from({ length: 9 }, (_, j) => {
                    const a = i + 1;
                    const b = j + 1;
                    return (
                      <td key={j} className="border border-gray-100 p-0">
                        <button
                          onClick={() => setSelected({ a, b, text: kouJiu(a, b) })}
                          className="w-10 h-10 flex items-center justify-center text-sm font-medium text-gray-700 hover:bg-blue-50 active:bg-blue-100 rounded-none transition-colors"
                        >
                          {a * b}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 text-sm text-gray-400 text-center">点击任意格子查看口诀</div>
      </Card>

      {selected && (
        <Card className="p-6 text-center">
          <div className="text-3xl font-bold text-blue-600 mb-2">{selected.text}</div>
          <div className="text-lg text-gray-500">{selected.a} × {selected.b} = {selected.a * selected.b}</div>
          <Button className="mt-4" variant="secondary" onClick={() => setSelected(null)}>关闭</Button>
        </Card>
      )}
    </div>
  );
}
