import { useMemo, useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { ScriptLevelBar } from '@/components/ScriptToggle';
import { MascotSVG } from '@/components/MascotSVG';
import { OfflineSocraticTutor } from '@/components/OfflineSocraticTutor';
import { speakText } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { recordAnswer } from '@/lib/useAppState';
import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { useBank } from '@/lib/bank';
import type { BankChar, BankConfuse, BankLogic } from '@/lib/bank';
import { BookOpen, Check, X, RotateCcw, ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { STAR_VALUE_MAIN, STAR_VALUE_REVIEW } from '@/lib/economy';
import { masteryOf, pickByPriority } from '@/lib/itemMemory';
import { getState } from '@/lib/syncEngine';

type Tab = 'chars' | 'confuse' | 'duoyin' | 'logic';

const TABS: { id: Tab; label: string }[] = [
  { id: 'chars', label: '生字' },
  { id: 'confuse', label: '辨字' },
  { id: 'duoyin', label: '多音字' },
  { id: 'logic', label: '逻辑' },
];

export function LiteracyPage({ state }: { state: AppState }) {
  const { data, loading, error } = useBank();
  const [tab, setTab] = useState<Tab>('chars');
  const [, setScore] = useState(0);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-gray-400 text-sm">题库加载中...</div>
      </div>
    );
  }
  if (error || !data) {
    return <div className="text-center py-20 text-rose-500 text-sm">{error || '题库加载失败'}</div>;
  }

  return (
    <div className="space-y-4">
      <PageBanner
        title="识字与逻辑"
        subtitle="生字 · 辨字 · 多音字 · 思维推理"
        theme="sky"
        mood="cheer"
        icon={<BookOpen size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · 今日 +{state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0}
          </div>
        }
      />

      <ScriptLevelBar />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setScore(0); }}
            className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
              tab === t.id
                ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6] active:translate-y-[1px]'
                : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#84D8FF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'chars' && <CharsTab chars={data.CHARS} onLearned={() => setScore((s) => s + 1)} />}
      {tab === 'confuse' && <ConfuseTab items={data.CONFUSE} onScore={(c) => { if (c) setScore((s) => s + 1); }} />}
      {tab === 'duoyin' && <DuoyinTab items={data.DUOYIN} />}
      {tab === 'logic' && <LogicTab items={data.LOGIC} onScore={(c) => { if (c) setScore((s) => s + 1); }} />}
    </div>
  );
}

const PAGE_SIZE = 20;

function CharsTab({ chars, onLearned }: { chars: BankChar[]; onLearned: () => void }) {
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<BankChar | null>(null);
  const [learnedSet, setLearnedSet] = useState<Set<string>>(new Set());

  const totalPages = Math.ceil(chars.length / PAGE_SIZE);
  const pageChars = chars.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  if (detail) {
    const isLearned = learnedSet.has(detail.z);
    return (
      <Card className="p-8 text-center space-y-4">
        <div className="text-8xl font-bold text-gray-800">{detail.z}</div>
        <div className="text-2xl text-sky-500 font-medium">{detail.p}</div>
        <div className="text-base text-gray-500">{detail.w}</div>
        <div className="flex justify-center">
          <button
            onClick={() => void speakText(`${detail.z}，${detail.w}`, { lang: 'zh', rate: 0.85 })}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-1.5 rounded-full bg-[#DFF5FF] text-[#0B6FA4] border border-[#9ADCFB]"
          >
            <Volume2 size={14} /> 听读音与组词
          </button>
        </div>
        <Button
          variant={isLearned ? 'secondary' : 'primary'}
          disabled={isLearned}
          onClick={() => {
            setLearnedSet((prev) => new Set(prev).add(detail.z));
            recordAnswer(true, STAR_VALUE_MAIN, 'chinese', { itemId: `ch:${detail.z}` });
            onLearned();
          }}
        >
          {isLearned ? <><Check size={16} className="mr-1" />已记住</> : '记住了 +2⭐'}
        </Button>
        <Button variant="ghost" onClick={() => setDetail(null)}>返回列表</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-5 gap-2">
        {pageChars.map((c) => {
          const learned = learnedSet.has(c.z);
          return (
            <button
              key={c.z}
              onClick={() => setDetail(c)}
              className={`aspect-square rounded-xl border-2 flex flex-col items-center justify-center transition-all ${learned ? 'border-emerald-200 bg-emerald-50' : 'border-gray-100 bg-white hover:bg-sky-50'}`}
            >
              <span className="text-2xl font-bold text-gray-800">{c.z}</span>
              {learned && <Check size={12} className="text-emerald-400 mt-0.5" />}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between">
        <button
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page === 0}
          className="p-2 rounded-lg disabled:opacity-30"
        >
          <ChevronLeft size={20} className="text-gray-500" />
        </button>
        <span className="text-sm text-gray-400">{page + 1} / {totalPages}</span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={page >= totalPages - 1}
          className="p-2 rounded-lg disabled:opacity-30"
        >
          <ChevronRight size={20} className="text-gray-500" />
        </button>
      </div>
    </div>
  );
}

const CONFUSE_ROUND = 12;

export function ConfuseTab({
  items,
  onScore,
  roundSize = CONFUSE_ROUND,
}: {
  items: BankConfuse[];
  onScore?: (correct: boolean) => void;
  roundSize?: number;
}) {
  // 一轮只出 12 道：原来一次把整库 80 多道全跑一遍，最后全在重复做会的。
  // 出题按「没做过 > 做错过 > 还没掌握」，已掌握的要等 7 天后的复习轮才回来。
  const [roundKey, setRoundKey] = useState(0);
  const shuffled = useMemo(
    () => pickByPriority(items, (i) => `cf:${i.s}`, Math.min(roundSize, items.length)),
    // roundKey 变了就重新挑一轮
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, roundKey, roundSize],
  );
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [finished, setFinished] = useState(false);

  if (finished || idx >= shuffled.length) {
    return (
      <Card className="p-8 text-center">
        <MascotSVG mood="celebrate" size={104} className="animate-mascot-float mx-auto mb-2" />
        <div className="font-black text-xl text-slate-800">辨字完成！</div>
        <Button className="mt-4" onClick={() => { setRoundKey((k) => k + 1); setIdx(0); setFinished(false); setSelected(null); setShowResult(false); }}>
          <RotateCcw size={16} className="mr-1" /> 再来一轮
        </Button>
      </Card>
    );
  }

  const q = shuffled[idx];
  const displaySentence = q.s.replace(/（\s*）/, '___');

  const handleSelect = (opt: string) => {
    if (showResult) return;
    setSelected(opt);
    setShowResult(true);
    const correct = opt === q.a;
    if (correct) playCorrectSound();
    else playWrongSound();
    const mastered = masteryOf(getState(), `cf:${q.s}`) === 'mastered';
    recordAnswer(correct, mastered ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN, 'chinese', { itemId: `cf:${q.s}` });
    onScore?.(correct);
  };

  return (
    <Card className="p-5">
      <div className="text-xs text-gray-400 mb-3 text-center">
        {idx + 1} / {shuffled.length}
        {masteryOf(getState(), `cf:${q.s}`) === 'mastered' && <span className="ml-2 text-amber-600">复习 · 1⭐</span>}
      </div>
      <div className="text-lg text-gray-800 text-center mb-5 leading-relaxed">{displaySentence}</div>
      <div className="grid grid-cols-2 gap-3">
        {q.o.map((opt) => {
          const isCorrect = opt === q.a;
          const isSelected = opt === selected;
          let style = 'bg-gray-50 hover:bg-sky-50 border-gray-100';
          if (showResult && isCorrect) style = 'bg-emerald-50 border-emerald-300 text-emerald-700';
          else if (showResult && isSelected && !isCorrect) style = 'bg-rose-50 border-rose-300 text-rose-700';
          return (
            <button
              key={opt}
              onClick={() => handleSelect(opt)}
              className={`p-4 rounded-xl border-2 font-medium text-lg transition-all ${style}`}
            >
              <div className="flex items-center justify-center gap-1">
                {opt}
                {showResult && isCorrect && <Check size={18} className="text-emerald-500" />}
                {showResult && isSelected && !isCorrect && <X size={18} className="text-rose-500" />}
              </div>
            </button>
          );
        })}
      </div>
      {showResult && (
        <Button className="mt-4 w-full" onClick={() => {
          if (idx + 1 < shuffled.length) { setIdx(idx + 1); setSelected(null); setShowResult(false); }
          else setFinished(true);
        }}>
          下一题
        </Button>
      )}
    </Card>
  );
}

function DuoyinTab({ items }: { items: { z: string; r: [string, string][] }[] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <Card key={item.z} className="p-4">
          <div className="flex items-start gap-4">
            <div className="text-4xl font-bold text-emerald-600 w-12 text-center shrink-0">{item.z}</div>
            <div className="flex-1 space-y-2">
              {item.r.map(([pinyin, example], i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-700 bg-emerald-50 px-2 py-1 rounded-lg">{pinyin}</span>
                  <span className="text-sm text-gray-500 flex-1">{example}</span>
                  <button
                    onClick={() => void speakText(example, { lang: 'zh', rate: 0.85 })}
                    className="p-1.5 rounded-full bg-[#DFF5FF] text-[#0B6FA4]"
                    aria-label="朗读例词"
                  >
                    <Volume2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function LogicTab({ items, onScore }: { items: BankLogic[]; onScore: (correct: boolean) => void }) {
  const shuffled = useMemo(() => [...items].sort(() => Math.random() - 0.5), [items]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [finished, setFinished] = useState(false);

  if (finished || idx >= shuffled.length) {
    return (
      <Card className="p-8 text-center">
        <MascotSVG mood="celebrate" size={104} className="animate-mascot-float mx-auto mb-2" />
        <div className="font-black text-xl text-slate-800">逻辑题完成！</div>
        <Button className="mt-4" onClick={() => { setIdx(0); setFinished(false); setSelected(null); setShowResult(false); }}>
          <RotateCcw size={16} className="mr-1" /> 再来一轮
        </Button>
      </Card>
    );
  }

  const q = shuffled[idx];

  const handleSelect = (opt: string) => {
    if (showResult) return;
    setSelected(opt);
    setShowResult(true);
    const correct = opt === q.a;
    if (correct) playCorrectSound();
    else playWrongSound();
    recordAnswer(correct, STAR_VALUE_MAIN, 'chinese', { itemId: `lg:${q.q}` });
    onScore(correct);
  };

  return (
    <Card className="p-5">
      <div className="text-xs text-gray-400 mb-3 text-center">{idx + 1} / {shuffled.length}</div>
      <div className="text-base font-medium text-gray-800 text-center mb-5">{q.q}</div>
      <div className="space-y-2">
        {q.o.map((opt) => {
          const isCorrect = opt === q.a;
          const isSelected = opt === selected;
          let style = 'bg-gray-50 hover:bg-sky-50 border-gray-100';
          if (showResult && isCorrect) style = 'bg-emerald-50 border-emerald-300';
          else if (showResult && isSelected && !isCorrect) style = 'bg-rose-50 border-rose-300';
          return (
            <button
              key={opt}
              onClick={() => handleSelect(opt)}
              className={`w-full p-3 rounded-xl border-2 text-left font-medium transition-all ${style}`}
            >
              <div className="flex items-center justify-between">
                <span>{opt}</span>
                {showResult && isCorrect && <Check size={18} className="text-emerald-500" />}
                {showResult && isSelected && !isCorrect && <X size={18} className="text-rose-500" />}
              </div>
            </button>
          );
        })}
      </div>
      <div className="mt-4">
        <OfflineSocraticTutor
          key={`logic-${idx}`}
          category="逻辑推理"
          questionText={q.q}
          askText={q.q}
          why={q.why}
          answered={showResult}
          isCorrect={selected === q.a}
          pickedOption={selected}
        />
      </div>
      {showResult && (
        <Button className="mt-4 w-full" onClick={() => {
          if (idx + 1 < shuffled.length) { setIdx(idx + 1); setSelected(null); setShowResult(false); }
          else setFinished(true);
        }}>
          下一题
        </Button>
      )}
    </Card>
  );
}
