/**
 * 英语拼写 / 默写练习
 *
 * 三种难度：
 *   easy   看词拼写（单词明示）
 *   normal 首字母提示
 *   hard   纯默写（听音 + 看中文）
 *
 * 流程：选难度 → 一题一题做 → 结算页，错词自动进「错词袋」，下次优先出。
 */

import { useState, useEffect, useRef, useMemo } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import type { BankWord } from '@/lib/bank';
import { speakText } from '@/lib/speech';
import {
  SPELL_MODES, getMode, buildQuestions, checkSpelling,
  addWrongWord, easeWrongWord, pickWrongWords, wrongBagSize,
  type SpellMode, type SpellQuestion, type SpellCheck,
} from '@/lib/spelling';
import { recordAnswer } from '@/lib/useAppState';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { Volume2, RotateCcw, ChevronLeft, Check, X, Star, Delete, Keyboard, Puzzle } from 'lucide-react';

const QUESTIONS_PER_ROUND = 10;

interface Props {
  words: BankWord[];
  familyCode: string;
  onEarn: (stars: number) => void;
}

type Phase = 'pick' | 'quiz' | 'result';

export function SpellingTab({ words, familyCode, onEarn }: Props) {
  const [phase, setPhase] = useState<Phase>('pick');
  const [mode, setMode] = useState<SpellMode>('normal');
  const [questions, setQuestions] = useState<SpellQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [input, setInput] = useState('');
  const [checked, setChecked] = useState<SpellCheck | null>(null);
  const [results, setResults] = useState<{ word: string; ok: boolean; score: number }[]>([]);
  const [starsEarned, setStarsEarned] = useState(0);
  const [bagSize, setBagSize] = useState(0);
  // 去打字化：默认开启「字母砖块拼词」，点选打乱后的字母块完成拼写
  const [tileMode, setTileMode] = useState(true);
  const [pickedTileIndices, setPickedTileIndices] = useState<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBagSize(wrongBagSize(familyCode));
  }, [familyCode, phase]);

  const wrongBag = useMemo(() => pickWrongWords(familyCode, 20), [familyCode, phase]);

  const start = (m: SpellMode) => {
    const qs = buildQuestions(words, QUESTIONS_PER_ROUND, pickWrongWords(familyCode, 20));
    if (qs.length === 0) return;
    setMode(m);
    setQuestions(qs);
    setQIdx(0);
    setInput('');
    setPickedTileIndices([]);
    setChecked(null);
    setResults([]);
    setStarsEarned(0);
    setPhase('quiz');
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const q = questions[qIdx];
  const cfg = getMode(mode);

  // 为当前题生成打乱的「目标字母 + 3 个干扰字母」砖块
  const letterTiles = useMemo(() => {
    if (!q) return [];
    const base = q.word.toLowerCase().replace(/[^a-z]/g, '').split('');
    const alphabet = 'eariotnslcudpmhgbfywkvxzjq';
    const extras: string[] = [];
    for (const ch of alphabet) {
      if (extras.length >= 3) break;
      if (!base.includes(ch)) extras.push(ch);
    }
    const all = [...base, ...extras];
    // 确定性伪随机洗牌（同题不变，切题必换）
    for (let i = all.length - 1; i > 0; i--) {
      const j = (qIdx * 17 + i * 31 + q.word.charCodeAt(i % q.word.length)) % (i + 1);
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all;
  }, [q, qIdx]);

  /** 首次显示题目时自动念一遍（hard 模式必须靠听） */
  useEffect(() => {
    if (phase !== 'quiz' || !q) return;
    if (mode === 'hard') {
      void speakText(q.word, { lang: 'en', rate: 0.75 });
    }
    // 只在切题时触发一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, qIdx]);

  const submit = () => {
    if (!q || checked) return;
    const c = checkSpelling(input, q.word);
    setChecked(c);

    // 记录错词：correct/case 视为掌握，near/wrong 进错词袋
    if (c.verdict === 'correct' || c.verdict === 'case') {
      easeWrongWord(familyCode, q.word);
    } else {
      addWrongWord(familyCode, q.word);
    }

    const ok = c.score >= 60;
    if (c.verdict === 'correct' || c.verdict === 'case') {
      playCorrectSound();
    } else {
      playWrongSound();
    }
    // 拼对给 2 星（拼写比认读难，鼓励孩子啃硬骨头），写反/漏字母这类「差一点」的只算掌握、不给星
    const reward = c.verdict === 'correct' || c.verdict === 'case' ? 2 : 0;
    if (reward > 0) {
      const got = recordAnswer(true, reward, 'english', { itemId: `sp:${q.word}` });
      if (got > 0) {
        setStarsEarned((s) => s + got);
        onEarn(got);
      }
    }
    setResults((r) => [...r, { word: q.word, ok, score: c.score }]);
  };

  const next = () => {
    if (qIdx + 1 < questions.length) {
      setQIdx(qIdx + 1);
      setInput('');
      setPickedTileIndices([]);
      setChecked(null);
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setPhase('result');
    }
  };

  const replay = () => {
    if (!q) return;
    void speakText(q.word, { lang: 'en', rate: 0.75 });
  };

  /* ---------------- 难度选择页 ---------------- */
  if (phase === 'pick') {
    return (
      <div className="space-y-3">
        {bagSize > 0 && (
          <Card className="p-4 bg-amber-50 border-amber-200">
            <div className="text-sm font-semibold text-amber-700">
              错词袋里还有 {bagSize} 个词
            </div>
            <div className="text-xs text-amber-600 mt-1">
              每次练习会优先挑出一半的错词复习，拼对了就慢慢移出去。
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {wrongBag.slice(0, 8).map((w) => (
                <span key={w} className="text-xs bg-white text-amber-700 border border-amber-200 rounded-full px-2 py-0.5">{w}</span>
              ))}
              {bagSize > 8 && <span className="text-xs text-amber-500">…</span>}
            </div>
          </Card>
        )}

        <div className="text-sm text-gray-500">选一个难度，每轮 {QUESTIONS_PER_ROUND} 个词：</div>

        <div className="space-y-2">
          {SPELL_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => start(m.id)}
              className="w-full text-left p-4 rounded-2xl border-2 border-slate-200 border-b-4 border-b-slate-300 bg-white hover:border-[#FF9600] hover:bg-[#FFF8EB] transition-all active:translate-y-[2px] active:border-b-2"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-extrabold text-slate-800 text-sm">{m.name}</div>
                  <div className="text-xs font-medium text-slate-400 mt-0.5">{m.desc}</div>
                </div>
                <ChevronLeft size={18} className="text-slate-300 rotate-180" />
              </div>
            </button>
          ))}
        </div>

        <div className="text-[11px] text-gray-400 leading-relaxed">
          提示：拼对了得 2 颗星（每天英语最多 20 颗，也就是拼对 10 题）。写反字母、漏一个字母算「差一点」，
          不给星但会计入掌握；完全不认识会进错词袋，下次优先复习。
        </div>
      </div>
    );
  }

  /* ---------------- 结算页 ---------------- */
  if (phase === 'result') {
    const correctCount = results.filter((r) => r.ok).length;
    const total = results.length || 1;
    const rate = Math.round((correctCount / total) * 100);
    return (
      <div className="space-y-3">
        <Card className="p-6 text-center">
          <MascotSVG mood={rate >= 80 ? 'celebrate' : 'cheer'} size={100} className="animate-mascot-float mx-auto mb-1" />
          <div className="text-xl font-black text-slate-800">
            {correctCount} / {results.length} 个词写对了
          </div>
          <div className="text-sm text-gray-400 mt-1">正确率 {rate}%</div>
          <div className="mt-3 inline-flex items-center gap-1 text-amber-600 font-bold text-lg">
            <Star size={18} className="fill-amber-400 text-amber-400" /> 本轮获得 {starsEarned} 颗星
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-sm font-semibold text-gray-700 mb-2">本轮结果</div>
          <div className="flex flex-wrap gap-1.5">
            {results.map((r, i) => (
              <span
                key={`${r.word}-${i}`}
                className={`text-xs px-2 py-1 rounded-lg border ${
                  r.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-rose-50 border-rose-200 text-rose-600 line-through'
                }`}
              >
                {r.word}
              </span>
            ))}
          </div>
        </Card>

        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => start(mode)}>再练一轮</Button>
          <Button variant="secondary" className="flex-1" onClick={() => setPhase('pick')}>换难度</Button>
        </div>
      </div>
    );
  }

  /* ---------------- 答题页 ---------------- */
  if (!q) return null;

  const isRight = checked ? (checked.verdict === 'correct' || checked.verdict === 'case') : false;
  const showLetters = cfg.lettersVisible;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button onClick={() => setPhase('pick')} className="text-orange-500 font-medium text-sm">← 换难度</button>
        <span className="text-sm text-gray-400">第 {qIdx + 1} / {questions.length} 题</span>
      </div>

      <Card className="p-5">
        {/* 题目区 */}
        <div className="text-center py-3">
          {q.emoji && <div className="text-4xl mb-1">{q.emoji}</div>}
          <div className="text-base font-semibold text-gray-700">{q.zh}</div>

          {showLetters && (
            <div className="mt-2 text-2xl font-bold tracking-[0.2em] text-orange-500">{q.word}</div>
          )}

          {!showLetters && cfg.prefixHint > 0 && (
            <div className="mt-2 text-2xl font-bold tracking-[0.3em] text-gray-700">
              {q.word.slice(0, cfg.prefixHint)}
              <span className="text-gray-300">{'_'.repeat(q.word.length - cfg.prefixHint)}</span>
            </div>
          )}

          <button
            onClick={replay}
            className="mt-3 inline-flex items-center gap-1 text-sm text-orange-500 font-medium"
          >
            <Volume2 size={16} /> 听发音
          </button>
        </div>

        {/* 输入区 */}
        <div className="mt-3">
          {checked ? (
            <div className="text-center">
              <div
                className={`text-2xl font-bold tracking-widest mb-1 ${
                  isRight ? 'text-emerald-600' : checked.verdict === 'near' ? 'text-amber-600' : 'text-rose-500'
                }`}
              >
                {input || '（空）'}
              </div>

              {!isRight && (
                <div className="text-xl font-bold tracking-widest text-emerald-600 mb-2">
                  {q.word}
                </div>
              )}

              <div
                className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full ${
                  isRight
                    ? 'bg-emerald-50 text-emerald-700'
                    : checked.verdict === 'near'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-rose-50 text-rose-600'
                }`}
              >
                {isRight ? <Check size={16} /> : <X size={16} />}
                {checked.hint}
              </div>

              {checked.verdict === 'near' && (
                <div className="text-xs text-amber-600 mt-2">差一点，把 <b>{q.word}</b> 再抄一遍记住它</div>
              )}
            </div>
          ) : (
            <>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value.replace(/[^A-Za-z]/g, ''))}
                onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
                placeholder="在这里拼写"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="w-full text-center text-2xl font-bold tracking-widest py-3 rounded-xl border-2 border-gray-200 focus:border-orange-400 focus:outline-none"
              />
              <div className="text-center text-xs text-gray-400 mt-2">
                共 {q.word.length} 个字母
              </div>
            </>
          )}
        </div>
      </Card>

      {/* 键盘 / 字母砖块（去打字化） */}
      {!checked ? (
        <div className="space-y-2.5">
          <div className="flex justify-center">
            <button
              onClick={() => setTileMode((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-1.5 rounded-full bg-white border-2 border-slate-200 text-slate-600 hover:border-[#FF9600]"
            >
              {tileMode ? <Keyboard size={13} /> : <Puzzle size={13} />}
              {tileMode ? '切换成 26 键全键盘' : '切换成字母砖块拼词（推荐）'}
            </button>
          </div>

          {tileMode ? (
            <div className="space-y-2">
              <div className="flex flex-wrap justify-center gap-2">
                {letterTiles.map((ch, idx) => {
                  const used = pickedTileIndices.includes(idx);
                  return (
                    <button
                      key={`${ch}-${idx}`}
                      disabled={used}
                      onClick={() => {
                        if (used) return;
                        setPickedTileIndices((prev) => [...prev, idx]);
                        setInput((s) => (s.length < 20 ? s + ch : s));
                      }}
                      className={`w-11 h-12 rounded-2xl text-lg font-black uppercase border-2 transition-all ${
                        used
                          ? 'bg-slate-100 border-slate-200 text-slate-300 scale-95'
                          : 'bg-white border-slate-200 border-b-4 border-b-slate-300 text-slate-800 hover:border-[#FF9600] active:translate-y-[2px] active:border-b-2'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  disabled={pickedTileIndices.length === 0}
                  onClick={() => {
                    setPickedTileIndices((prev) => prev.slice(0, -1));
                    setInput((s) => s.slice(0, -1));
                  }}
                >
                  <Delete size={15} className="mr-1" /> 退一格
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  disabled={!input}
                  onClick={() => { setPickedTileIndices([]); setInput(''); }}
                >
                  <RotateCcw size={14} className="mr-1" /> 重拼
                </Button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-7 gap-1.5">
            {'abcdefghijklmnopqrstuvwxyz'.split('').map((ch) => (
              <button
                key={ch}
                onClick={() => setInput((s) => (s.length < 20 ? s + ch : s))}
                className="py-2.5 rounded-xl bg-white hover:bg-[#FFF8EB] text-base font-extrabold text-slate-700 border-2 border-slate-200 border-b-4 border-b-slate-300 active:translate-y-[2px] active:border-b-2 transition-all"
              >
                {ch}
              </button>
            ))}
            <button
              onClick={() => setInput((s) => s.slice(0, -1))}
              className="py-2.5 rounded-lg bg-gray-100 text-gray-600 border border-gray-200 active:scale-95 transition-all flex items-center justify-center col-span-3"
            >
              <Delete size={18} />
            </button>
            <button
              onClick={() => setInput('')}
              className="py-2.5 rounded-lg bg-gray-100 text-gray-600 border border-gray-200 active:scale-95 transition-all flex items-center justify-center"
            >
              <RotateCcw size={16} />
            </button>
          </div>
          )}
          <Button variant="success" className="w-full" onClick={submit} disabled={!input}>确认</Button>
        </div>
      ) : (
        <Button className="w-full" onClick={next}>
          {qIdx + 1 < questions.length ? '下一个词 →' : '看结果'}
        </Button>
      )}
    </div>
  );
}
