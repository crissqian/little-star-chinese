/**
 * 英语键盘指法练习（打字）
 *
 * 目标不是「敲得快」，而是让孩子一开始就用对手指、眼睛看屏幕：
 *   - 左手放 A S D F，右手放 J K L
 *   - 每个键只用固定的一根手指，手不整只移动
 *   - 反规律真随机跳序：彻底杜绝「按键盘顺序背着敲」走捷径
 *   - 默认单字专注模式：一次只聚焦当前目标字母，逼出「眼睛看屏幕」的真盲打习惯
 *
 * 六个关卡由易到难：先单只手的基准键，再双手，再上下两排，最后打真单词。
 * 每关 20 个字符，打完给准确率、速度、星星。
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import type { BankWord } from '@/lib/bank';
import { recordAnswer } from '@/lib/useAppState';
import { speakText } from '@/lib/speech';
import { Keyboard, Hand, ChevronLeft, Star, Check, X, Eye, EyeOff, Volume2, Flame } from 'lucide-react';

type FingerName =
  | '左手小指' | '左手无名指' | '左手中指' | '左手食指'
  | '右手食指' | '右手中指' | '右手无名指' | '右手小指'
  | '双手拇指';

const KEY_INFO: Record<string, { finger: FingerName; hand: 'left' | 'right' }> = {
  // 左手
  q: { finger: '左手小指', hand: 'left' },
  a: { finger: '左手小指', hand: 'left' },
  z: { finger: '左手小指', hand: 'left' },
  w: { finger: '左手无名指', hand: 'left' },
  s: { finger: '左手无名指', hand: 'left' },
  x: { finger: '左手无名指', hand: 'left' },
  e: { finger: '左手中指', hand: 'left' },
  d: { finger: '左手中指', hand: 'left' },
  c: { finger: '左手中指', hand: 'left' },
  r: { finger: '左手食指', hand: 'left' },
  f: { finger: '左手食指', hand: 'left' },
  v: { finger: '左手食指', hand: 'left' },
  t: { finger: '左手食指', hand: 'left' },
  g: { finger: '左手食指', hand: 'left' },
  b: { finger: '左手食指', hand: 'left' },
  // 右手
  y: { finger: '右手食指', hand: 'right' },
  h: { finger: '右手食指', hand: 'right' },
  n: { finger: '右手食指', hand: 'right' },
  u: { finger: '右手食指', hand: 'right' },
  j: { finger: '右手食指', hand: 'right' },
  m: { finger: '右手食指', hand: 'right' },
  i: { finger: '右手中指', hand: 'right' },
  k: { finger: '右手中指', hand: 'right' },
  o: { finger: '右手无名指', hand: 'right' },
  l: { finger: '右手无名指', hand: 'right' },
  p: { finger: '右手小指', hand: 'right' },
};

const SPACE_INFO = { finger: '双手拇指' as FingerName, hand: 'right' as const };

const ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

interface Drill {
  id: string;
  index: string;
  name: string;
  desc: string;
  pool: string[];
  isWords?: boolean;
}

const DRILLS: Drill[] = [
  { id: 'home-l', index: '1', name: '左手基准键', desc: 'A S D F 随机乱序出题，看屏幕再动手', pool: ['a', 's', 'd', 'f'] },
  { id: 'home-r', index: '2', name: '右手基准键', desc: 'J K L 随机乱序出题，食指摸到 J 的小凸起回家', pool: ['j', 'k', 'l'] },
  { id: 'home-all', index: '3', name: '双手基准键', desc: '左右手随机交替跳键，彻底练出盲打反应', pool: ['a', 's', 'd', 'f', 'j', 'k', 'l'] },
  { id: 'upper', index: '4', name: '上排键', desc: '从基准键往上伸一格，乱序跳键立刻回原位', pool: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'] },
  { id: 'lower', index: '5', name: '下排键', desc: '手指往下收一格，随机出键不靠背顺序', pool: ['z', 'x', 'c', 'v', 'b', 'n', 'm'] },
  { id: 'words', index: '6', name: '打真单词', desc: '每次随机抽 5 个不同的真单词，空格用大拇指', pool: [], isWords: true },
];

const SEQ_LEN = 20;
const STAR_ACCURACY = 0.85;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 判断三个键是否构成键盘上连续同向顺滑（如 a->s->d 或 l->k->j），
 * 用来打断「低头顺着键盘一排敲」的捷径。
 */
function isKeyboardRun(pool: string[], a: string, b: string, c: string): boolean {
  const ia = pool.indexOf(a);
  const ib = pool.indexOf(b);
  const ic = pool.indexOf(c);
  if (ia < 0 || ib < 0 || ic < 0) return false;
  return (ib - ia === 1 && ic - ib === 1) || (ib - ia === -1 && ic - ib === -1);
}

/** 生成一轮防规律反捷径的目标字符序列 */
function buildSequence(drill: Drill, words: BankWord[]): string[] {
  if (drill.isWords) {
    const eligible = words.filter((w) => /^[a-z]+$/.test(w.w) && w.w.length >= 2 && w.w.length <= 5);
    const picks = shuffle(eligible).slice(0, 5);
    const arr: string[] = [];
    picks.forEach((w, i) => {
      arr.push(...w.w.split(''));
      if (i < picks.length - 1) arr.push(' ');
    });
    return arr.length ? arr : ['c', 'a', 't'];
  }

  // 反规律均衡随机：保证每个字母出场均匀，且杜绝顺排滑动与连续重复超过 2 次
  const pool = drill.pool;
  const bag: string[] = [];
  while (bag.length < SEQ_LEN) {
    bag.push(...shuffle(pool));
  }
  const remaining = bag.slice(0, SEQ_LEN);
  const out: string[] = [];

  while (remaining.length > 0) {
    const prev1 = out[out.length - 1];
    const prev2 = out[out.length - 2];

    // 优先挑一个既不三连同键、也不形成键盘顺排滑动、且尽量换手指/换键的字符
    const candidates: number[] = [];
    for (let i = 0; i < remaining.length; i++) {
      const ch = remaining[i];
      if (prev1 && prev2 && ch === prev1 && ch === prev2) continue;
      if (prev1 && prev2 && isKeyboardRun(pool, prev2, prev1, ch)) continue;
      if (prev1 && pool.length >= 4 && ch === prev1) continue;
      candidates.push(i);
    }

    // 如果严格条件无候选，退回到只避免三连同键
    const fallback = candidates.length > 0
      ? candidates
      : remaining.map((_, i) => i).filter((i) => !(prev1 && prev2 && remaining[i] === prev1 && remaining[i] === prev2));

    const pickIdx = (fallback.length > 0 ? fallback : [0])[
      Math.floor(Math.random() * (fallback.length > 0 ? fallback.length : 1))
    ];
    out.push(remaining[pickIdx]);
    remaining.splice(pickIdx, 1);
  }

  return out;
}

interface Props {
  words: BankWord[];
  onEarn: (stars: number) => void;
}

type Phase = 'pick' | 'typing' | 'result';

export function TypingTab({ words, onEarn }: Props) {
  const [phase, setPhase] = useState<Phase>('pick');
  const [drill, setDrill] = useState<Drill>(DRILLS[0]);
  const [target, setTarget] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [rightKey, setRightKey] = useState<string | null>(null);
  // 默认开启「专注看屏幕」：不一次性摊开后面 20 个字母，防止背完低头敲键盘
  const [focusMode, setFocusMode] = useState(true);
  // 默认先收起屏幕虚拟键盘，防偷看键位；平板用户可一键展开点按
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [voiceCue, setVoiceCue] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [starsEarned, setStarsEarned] = useState(0);
  const startedRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  const begin = useCallback((d: Drill) => {
    const seq = buildSequence(d, words);
    setDrill(d);
    setTarget(seq);
    setIdx(0);
    setCorrect(0);
    setWrong(0);
    setStreak(0);
    setWrongKey(null);
    setRightKey(null);
    setStarsEarned(0);
    setStartedAt(null);
    setElapsed(0);
    startedRef.current = null;
    finishedRef.current = false;
    setPhase('typing');
  }, [words]);

  /** 可选听音播报当前目标字母（进一步把注意力拉离键盘） */
  useEffect(() => {
    if (phase !== 'typing' || !voiceCue) return;
    const ch = target[idx];
    if (!ch) return;
    void speakText(ch === ' ' ? 'space' : ch, { lang: 'en', rate: 0.9 });
  }, [phase, idx, target, voiceCue]);

  /** 一次击键 */
  const press = useCallback((raw: string) => {
    if (phase !== 'typing') return;
    if (finishedRef.current) return;
    const ch = raw.toLowerCase();
    if (ch !== ' ' && !/^[a-z]$/.test(ch)) return;

    if (startedRef.current === null) {
      startedRef.current = Date.now();
      setStartedAt(startedRef.current);
    }

    const expect = target[idx];
    if (!expect) return;

    if (ch === expect) {
      setCorrect((c) => c + 1);
      setStreak((s) => s + 1);
      setWrongKey(null);
      setRightKey(ch);
      window.setTimeout(() => setRightKey((k) => (k === ch ? null : k)), 220);
      const next = idx + 1;
      setIdx(next);
      if (next >= target.length) {
        finishedRef.current = true;
        const ms = Date.now() - (startedRef.current ?? Date.now());
        setElapsed(ms);
        const acc = (correct + 1) / (correct + 1 + wrong);
        if (acc >= STAR_ACCURACY) {
          const got = recordAnswer(true, 1, 'english', { itemId: `ty:${target}` });
          if (got > 0) {
            setStarsEarned(got);
            onEarn(got);
          }
        } else {
          // 盲敲乱按导致准确率低于 85%，扣 1 颗星
          recordAnswer(false, 1, 'english', { itemId: `ty:${target}` });
          setStarsEarned(-1);
          onEarn(-1);
        }
        window.setTimeout(() => setPhase('result'), 300);
      }
    } else {
      setWrong((w) => w + 1);
      setStreak(0);
      setWrongKey(ch);
      window.setTimeout(() => setWrongKey((k) => (k === ch ? null : k)), 500);
    }
  }, [phase, idx, target, correct, wrong, onEarn]);

  /** 物理键盘监听 */
  useEffect(() => {
    if (phase !== 'typing') return;
    const handler = (e: KeyboardEvent) => {
      // 中文输入法组词中不处理
      if (e.isComposing || e.keyCode === 229) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ') {
        e.preventDefault();
        press(' ');
        return;
      }
      if (!/^[a-zA-Z]$/.test(e.key)) return;
      e.preventDefault();
      press(e.key);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [phase, press]);

  /** 计时器 */
  useEffect(() => {
    if (phase !== 'typing' || startedAt === null) return;
    const t = window.setInterval(() => setElapsed(Date.now() - startedAt), 200);
    return () => window.clearInterval(t);
  }, [phase, startedAt]);

  /* ---------------- 选关页 ---------------- */
  if (phase === 'pick') {
    return (
      <div className="space-y-3">
        <Card className="p-4 bg-gradient-to-r from-[#DFF5FF] to-[#F4FDE8] border-[#9ADCFB]">
          <div className="flex items-start gap-3">
            <MascotSVG mood="cheer" size={64} className="animate-mascot-float shrink-0" />
            <div>
              <div className="flex items-center gap-1.5 text-[#0B6FA4] font-extrabold text-sm">
                <Hand size={16} /> 盲打小秘诀：看屏幕，不偷看键盘！
              </div>
              <div className="mt-1.5 text-xs text-slate-600 leading-relaxed font-medium">
                左手放 <b>A S D F</b>，右手放 <b>J K L</b>。现在每关都是<b>随机乱序跳键</b>，没有固定顺序可背啦！眼睛盯住屏幕上的大字母，手指按完立刻回原位。
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] font-bold text-[#0B6FA4]">
                <div className="bg-white/70 rounded-xl px-2 py-1">左手：QAZ / WSX / EDC / RFVTGB</div>
                <div className="bg-white/70 rounded-xl px-2 py-1">右手：YUHNJM / IK / OL / P</div>
              </div>
            </div>
          </div>
        </Card>

        <div className="text-sm font-extrabold text-slate-600">选一关开始乱序盲打挑战：</div>

        <div className="space-y-2.5">
          {DRILLS.map((d) => (
            <button
              key={d.id}
              onClick={() => begin(d)}
              className="w-full text-left p-4 rounded-2xl border-2 border-slate-200 border-b-4 border-b-slate-300 bg-white hover:border-[#1CB0F6] hover:bg-[#F2FAFF] transition-all active:translate-y-[2px] active:border-b-2"
            >
              <div className="flex items-center gap-3">
                <span className="shrink-0 w-9 h-9 rounded-2xl bg-[#1CB0F6] border-b-2 border-[#118BC6] text-white text-sm font-black flex items-center justify-center">
                  {d.index}
                </span>
                <div className="min-w-0">
                  <div className="font-extrabold text-slate-800 text-sm">{d.name}</div>
                  <div className="text-xs font-medium text-slate-400 mt-0.5">{d.desc}</div>
                </div>
                <ChevronLeft size={18} className="ml-auto shrink-0 text-slate-300 rotate-180" />
              </div>
            </button>
          ))}
        </div>

        <div className="text-[11px] text-slate-400 leading-relaxed">
          每关打完 20 个随机字符，准确率到 {Math.round(STAR_ACCURACY * 100)}% 得 1 颗星（每天英语最多 20 颗）。
          接实体/蓝牙键盘练盲打效果最好；平板也可以一键展开虚拟键盘点按。
        </div>
      </div>
    );
  }

  /* ---------------- 结算页 ---------------- */
  if (phase === 'result') {
    const total = correct + wrong;
    const acc = total ? Math.round((correct / total) * 100) : 0;
    const seconds = Math.max(1, Math.round(elapsed / 1000));
    const cpm = Math.round((target.length / seconds) * 60);
    return (
      <div className="space-y-3">
        <Card className="p-6 text-center">
          <MascotSVG mood={acc >= STAR_ACCURACY * 100 ? 'celebrate' : 'cheer'} size={108} className="animate-mascot-float mx-auto mb-1" />
          <div className="text-xl font-black text-slate-800">
            {acc >= 95 ? '盲打小高手！' : acc >= STAR_ACCURACY * 100 ? '打完啦，很稳！' : '加油，再练一轮！'}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="bg-[#E9F9DB] border border-[#B6EC8B] rounded-2xl py-2.5">
              <div className="text-xl font-black text-[#3B8C00]">{acc}%</div>
              <div className="text-[11px] font-bold text-slate-500">准确率</div>
            </div>
            <div className="bg-[#DFF5FF] border border-[#9ADCFB] rounded-2xl py-2.5">
              <div className="text-xl font-black text-[#0B6FA4]">{seconds}s</div>
              <div className="text-[11px] font-bold text-slate-500">用时</div>
            </div>
            <div className="bg-[#F3E8FF] border border-[#D8B4FE] rounded-2xl py-2.5">
              <div className="text-xl font-black text-[#7E22CE]">{cpm}</div>
              <div className="text-[11px] font-bold text-slate-500">字符/分钟</div>
            </div>
          </div>
          <div className="mt-3 text-xs font-bold text-slate-500">打对 {correct} 个，按错 {wrong} 次</div>
          <div className={`mt-2 inline-flex items-center gap-1 border-2 rounded-full px-3.5 py-1 font-extrabold text-sm ${
            starsEarned < 0
              ? 'text-rose-600 bg-rose-50 border-rose-200'
              : 'text-[#B87300] bg-[#FFF5CC] border-[#FFE066]'
          }`}>
            <Star size={16} className={starsEarned < 0 ? 'text-rose-400' : 'fill-[#FFC800] text-[#E5A400]'} />
            {starsEarned < 0 ? `准确率不足 85%，扣除 ${Math.abs(starsEarned)} 颗星` : `本轮获得 ${starsEarned} 颗星`}
          </div>
          {starsEarned <= 0 && (
            <div className="mt-2 text-xs text-slate-400">
              准确率要到 {Math.round(STAR_ACCURACY * 100)}% 才有星，低于 {Math.round(STAR_ACCURACY * 100)}% 会扣 1 颗星；眼睛看屏幕、慢一点打准再来一次！
            </div>
          )}
        </Card>

        <div className="flex gap-2">
          <Button variant="success" className="flex-1" onClick={() => begin(drill)}>再打一轮（新乱序）</Button>
          <Button variant="secondary" className="flex-1" onClick={() => setPhase('pick')}>换关卡</Button>
        </div>
      </div>
    );
  }

  /* ---------------- 练习页 ---------------- */
  const current = target[idx];
  const nextChar = target[idx + 1];
  const info = current === ' ' ? SPACE_INFO : current ? KEY_INFO[current] : null;
  const lines: string[][] = [];
  for (let i = 0; i < target.length; i += 10) lines.push(target.slice(i, i + 10));
  const curLine = Math.floor(idx / 10);
  const activeKey = current === ' ' ? null : current;
  const progressPct = Math.round((idx / Math.max(1, target.length)) * 100);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button onClick={() => setPhase('pick')} className="text-[#118BC6] font-extrabold text-sm">← 换关卡</button>
        <div className="flex items-center gap-2">
          {streak >= 3 && (
            <span className="inline-flex items-center gap-0.5 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#FFF3D6] text-[#D97706] border border-[#FDE68A]">
              <Flame size={12} className="fill-[#FF9600] text-[#FF9600]" /> 连对 {streak}
            </span>
          )}
          <span className="text-xs font-extrabold text-slate-500">{drill.name} · {idx} / {target.length}</span>
        </div>
      </div>

      {/* 顶部进度条 */}
      <div className="w-full h-3 rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
        <div className="h-full bg-[#58CC02] rounded-full transition-all duration-300" style={{ width: `${progressPct}%` }} />
      </div>

      {/* 核心专注大卡：眼睛盯住这里 */}
      <Card className={`p-5 text-center transition-colors ${wrongKey ? 'border-[#FF4B4B] bg-[#FFF5F5]' : rightKey ? 'border-[#58CC02] bg-[#F4FDE8]' : ''}`}>
        <div className="flex items-center justify-center gap-4">
          <MascotSVG
            mood={wrongKey ? 'think' : streak >= 5 ? 'celebrate' : 'cheer'}
            size={76}
            className="shrink-0"
          />
          <div className="text-left">
            <div className="text-xs font-bold text-slate-400">眼睛看屏幕 · 该用这根手指</div>
            <div className={`text-base font-black mt-0.5 ${info?.hand === 'left' ? 'text-[#118BC6]' : 'text-[#DB2777]'}`}>
              {info ? info.finger : '—'}
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-6xl font-black tracking-wider text-slate-800 leading-none">
                {current === ' ' ? '␣' : (current ?? '').toUpperCase()}
              </span>
              {focusMode && nextChar && (
                <span className="text-xs font-bold text-slate-400 bg-slate-100 rounded-xl px-2.5 py-1">
                  下一个：{nextChar === ' ' ? '空格' : nextChar.toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </div>

        {wrongKey && (
          <div className="mt-3 text-xs font-extrabold text-[#D63636] bg-white border-2 border-[#FFB3B3] rounded-xl py-1.5 px-3 inline-block">
            按到 {wrongKey === ' ' ? '空格' : wrongKey.toUpperCase()} 啦！别看键盘，看屏幕找「{current === ' ' ? '空格' : current?.toUpperCase()}」
          </div>
        )}
        {!wrongKey && current === ' ' && (
          <div className="text-xs font-bold text-slate-400 mt-2">空格：大拇指轻轻按一下</div>
        )}
      </Card>

      {/* 工具条：盲打单字开关 / 键盘图开关 / 播报开关 */}
      <div className="flex flex-wrap gap-2 justify-center">
        <button
          onClick={() => setFocusMode((v) => !v)}
          className={`inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-full border-2 transition-all ${
            focusMode
              ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#3B8C00]'
              : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          {focusMode ? <EyeOff size={13} /> : <Eye size={13} />}
          {focusMode ? '防背序单字模式：开' : '整串预览模式'}
        </button>
        <button
          onClick={() => setShowKeyboard((v) => !v)}
          className={`inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-full border-2 transition-all ${
            !showKeyboard
              ? 'bg-[#DFF5FF] border-[#9ADCFB] text-[#0B6FA4]'
              : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          <Keyboard size={13} />
          {showKeyboard ? '藏起键盘图（真盲打）' : '显示指法键盘图'}
        </button>
        <button
          onClick={() => setVoiceCue((v) => !v)}
          className={`inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-full border-2 transition-all ${
            voiceCue
              ? 'bg-[#FFF5CC] border-[#FFE066] text-[#9A5B00]'
              : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          <Volume2 size={13} />
          {voiceCue ? '听音报字：开' : '听音报字：关'}
        </button>
      </div>

      {/* 整串预览（仅关闭防背序模式或打真单词时展示，避免提前背顺排） */}
      {(!focusMode || drill.isWords) && (
        <Card className="p-3.5">
          {lines.map((line, li) => (
            <div key={li} className={`flex justify-center gap-1.5 py-1 ${li === curLine ? 'opacity-100' : 'opacity-40'}`}>
              {line.map((ch, ci) => {
                const gi = li * 10 + ci;
                const done = gi < idx;
                const isCur = gi === idx;
                // 单词关卡允许看清当前词，非单词关卡即使展开也只清晰亮当前与下一个，后面的弱化防抄捷径
                const dimAhead = !drill.isWords && gi > idx + 1;
                return (
                  <span
                    key={`${li}-${ci}`}
                    className={`w-6 h-8 flex items-center justify-center rounded-lg text-base font-extrabold uppercase ${
                      ch === ' ' ? 'w-8 bg-slate-50 text-slate-300' : ''
                    } ${
                      done
                        ? 'bg-[#E9F9DB] text-[#3B8C00]'
                        : isCur
                          ? 'bg-[#FF9600] text-white scale-110 shadow-sm'
                          : dimAhead
                            ? 'bg-slate-50 text-slate-200'
                            : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {ch === ' ' ? '␣' : ch}
                  </span>
                );
              })}
            </div>
          ))}
        </Card>
      )}

      {/* 键盘图（按需展开） */}
      {showKeyboard && (
        <Card className="p-3">
          <div className="space-y-1.5">
            {ROWS.map((row, ri) => (
              <div key={ri} className="flex justify-center gap-1" style={{ paddingLeft: ri === 1 ? 12 : ri === 2 ? 24 : 0 }}>
                {row.map((k) => {
                  const kinfo = KEY_INFO[k];
                  const isTarget = activeKey === k;
                  const isRight = rightKey === k;
                  const isWrong = wrongKey === k;
                  return (
                    <button
                      key={k}
                      onClick={() => press(k)}
                      className={`w-7 h-8 rounded-lg text-[11px] font-extrabold uppercase border-2 transition-all ${
                        isTarget
                          ? 'ring-2 ring-[#FF9600] bg-[#FFF1D6] border-[#FF9600] text-[#B85D00] scale-110'
                          : isRight
                            ? 'bg-[#E9F9DB] border-[#58CC02] text-[#3B8C00]'
                            : isWrong
                              ? 'bg-[#FFE5E5] border-[#FF4B4B] text-[#D63636]'
                              : kinfo?.hand === 'left'
                                ? 'bg-[#EFF9FF] border-[#BAE6FD] text-[#0B6FA4]'
                                : 'bg-[#FFF0F6] border-[#FBCFE8] text-[#BE185D]'
                      }`}
                    >
                      {k}
                    </button>
                  );
                })}
              </div>
            ))}
            {/* 空格 */}
            <div className="flex justify-center">
              <button
                onClick={() => press(' ')}
                className={`w-40 h-8 rounded-lg border-2 text-[11px] font-extrabold ${
                  current === ' '
                    ? 'ring-2 ring-[#FF9600] bg-[#FFF1D6] border-[#FF9600] text-[#B85D00]'
                    : wrongKey === ' '
                      ? 'bg-[#FFE5E5] border-[#FF4B4B] text-[#D63636]'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                }`}
              >
                SPACE
              </button>
            </div>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[11px] font-bold text-slate-400">蓝 = 左手 · 粉 = 右手</span>
            <button onClick={() => setShowKeyboard(false)} className="text-[11px] text-[#118BC6] font-extrabold">
              我会了，藏起键盘 →
            </button>
          </div>
        </Card>
      )}

      {/* 实时反馈 */}
      <div className="flex items-center justify-between px-2 text-sm font-extrabold">
        <span className="text-[#3B8C00] flex items-center gap-1"><Check size={15} />{correct}</span>
        <span className="text-slate-400 text-xs">{Math.round(elapsed / 1000)}s</span>
        <span className="text-[#D63636] flex items-center gap-1"><X size={15} />{wrong}</span>
      </div>
    </div>
  );
}
