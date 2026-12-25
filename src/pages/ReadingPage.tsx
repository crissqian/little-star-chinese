import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { ScriptLevelBar } from '@/components/ScriptToggle';
import { MascotSVG } from '@/components/MascotSVG';
import { ScienceLabTab } from '@/components/ScienceLabTab';
import { OfflineSocraticTutor } from '@/components/OfflineSocraticTutor';
import { speakText } from '@/lib/speech';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { recordAnswer } from '@/lib/useAppState';
import type { AppState } from '@/types';
import { todayStr } from '@/lib/defaultState';
import { useBank } from '@/lib/bank';
import type { BankReading, BankBook } from '@/lib/bank';
import { BookText, Check, X, ArrowLeft, Volume2 } from 'lucide-react';
import { STAR_VALUE_MAIN } from '@/lib/economy';
import { splitClauses, saveReadSeconds } from '@/lib/text';

type Tab = 'reading' | 'book' | 'extra' | 'science';

export function ReadingPage({ state }: { state: AppState }) {
  const { data, loading, error } = useBank();
  const [tab, setTab] = useState<Tab>('reading');
  const [, setEarned] = useState(0);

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
        title="阅读与科普"
        subtitle="逐句精读 · 科学探索 · 课文巩固"
        theme="emerald"
        mood="happy"
        icon={<BookText size={15} />}
        right={
          <div className="text-xs font-extrabold text-[#9A5B00] bg-[#FFF5CC] border-2 border-[#FFE066] rounded-full px-3 py-1">
            ⭐ {state.stars} · 今日 +{state.answerRecords.find((r) => r.date === todayStr())?.starsEarned ?? 0}
          </div>
        }
      />

      <ScriptLevelBar />

      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => { setTab('reading'); setEarned(0); }}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'reading'
              ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#B6EC8B]'
          }`}
        >短文</button>
        <button
          onClick={() => { setTab('book'); setEarned(0); }}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'book'
              ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#B6EC8B]'
          }`}
        >课文</button>
        <button
          onClick={() => { setTab('extra'); setEarned(0); }}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'extra'
              ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#B6EC8B]'
          }`}
        >拓展阅读</button>
        <button
          onClick={() => { setTab('science'); setEarned(0); }}
          className={`px-4 py-2 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
            tab === 'science'
              ? 'bg-[#58CC02] text-white border-b-4 border-[#46A302]'
              : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#B6EC8B]'
          }`}
        >科学实验</button>
      </div>

      {tab === 'reading' && <ReadingTab items={data.READING} onEarn={(n) => setEarned((e) => e + n)} />}
      {tab === 'book' && <BookTab items={data.BOOK} onEarn={(n) => setEarned((e) => e + n)} />}
      {tab === 'extra' && <ReadingTab items={[
        ...(data.ENCY ?? []).filter((r) => r.t !== '飞机为什么能飞').map((r, i) => ({ id: `ency-${i}`, t: r.t, lv: `科普 · ${r.cat}`, text: r.text, qs: r.qs })),
        ...(data.CLASSIC ?? []).map((r, i) => ({ id: `classic-${i}`, t: r.t, lv: `经典 · ${r.cat}`, text: r.text, qs: r.qs })),
        ...(data.WEEKLY ?? []).flatMap((group, gi) => group.a.map((r, i) => ({ id: `weekly-${gi}-${i}`, t: r.t, lv: `主题阅读 · ${group.tag}`, text: r.text, qs: r.qs }))),
      ]} onEarn={(n) => setEarned((e) => e + n)} />}
      {tab === 'science' && <ScienceLabTab />}
    </div>
  );
}

export function ReadingTab({ items, onEarn }: { items: BankReading[]; onEarn: (n: number) => void }) {
  const [current, setCurrent] = useState<BankReading | null>(null);

  if (current) {
    return <ReadingView item={current} onBack={() => setCurrent(null)} onEarn={onEarn} />;
  }

  return (
    <div className="space-y-3">
      {items.map((r) => (
        <Card key={r.id} onClick={() => setCurrent(r)} className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="font-bold text-gray-800">{r.t}</div>
              <div className="text-xs text-gray-400 mt-1">{r.lv} · {r.qs.length}题</div>
            </div>
            <ArrowLeft size={16} className="text-gray-300 rotate-180" />
          </div>
        </Card>
      ))}
    </div>
  );
}

function ReadingView({ item, onBack, onEarn }: { item: BankReading; onBack: () => void; onEarn: (n: number) => void }) {
  const [phase, setPhase] = useState<'reading' | 'quiz' | 'done'>('reading');
  const [qIdx, setQIdx] = useState(0);
  /** 逐句读文闸门：不点全每一句，就不给「开始答题」 */
  const [chips, setChips] = useState<number[]>([]);
  const [readAt] = useState(Date.now());
  const clauses = splitClauses(item.text);
  const tapClause = (i: number) => {
    if (chips.includes(i)) return;
    const nx = [...chips, i];
    setChips(nx);
    if (nx.length >= clauses.length) {
      saveReadSeconds(item.id, Math.max(1, Math.round((Date.now() - readAt) / 1000)));
      const got = recordAnswer(true, 1, 'reading', { itemId: `read:r:${item.id}` });
      onEarn(got);
    }
  };
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  if (phase === 'reading') {
    return (
      <div className="space-y-4">
        <button onClick={onBack} className="text-emerald-500 font-medium text-sm flex items-center gap-1">
          <ArrowLeft size={16} /> 返回列表
        </button>
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-lg text-gray-800">{item.t}</h3>
              <div className="text-xs text-gray-400">{item.lv}</div>
            </div>
            <button
              onClick={() => void speakText(item.text, { lang: 'zh', rate: 0.85 })}
              className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-full bg-[#E9F9DB] text-[#3B8C00] border border-[#B6EC8B] shrink-0"
            >
              <Volume2 size={14} /> 听星宝读
            </button>
          </div>
          {chips.length < clauses.length ? (
            <>
              <div className="text-xs text-gray-500">一句一句读，读完一块点一块；点全了才能开始答题</div>
              <div className="flex flex-wrap gap-2">
                {clauses.map((c, i) => {
                  const done = chips.includes(i);
                  return (
                    <button
                      key={`${c}-${i}`}
                      onClick={() => tapClause(i)}
                      className={`px-3 py-2 rounded-xl border text-sm font-medium transition-all active:scale-95 text-left ${
                        done ? 'bg-emerald-50 border-emerald-300 text-emerald-700 line-through decoration-emerald-300' : 'bg-white border-gray-200 text-gray-700'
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
              <p className="text-base leading-relaxed text-gray-700 whitespace-pre-line">{item.text}</p>
              <div className="text-xs text-emerald-600">全文已读完 · 读文 {Math.max(1, Math.round((Date.now() - readAt) / 1000))} 秒</div>
            </>
          )}
        </Card>
        {chips.length >= clauses.length && (
          <Button className="w-full" onClick={() => setPhase('quiz')}>开始答题 →</Button>
        )}
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <Card className="p-8 text-center space-y-2">
        <MascotSVG mood="celebrate" size={104} className="animate-mascot-float mx-auto mb-1" />
        <div className="font-black text-xl text-slate-800">阅读完成！</div>
        <div className="text-gray-500">答对 {correctCount} / {item.qs.length} 题</div>
        <Button className="mt-4" onClick={onBack}>返回列表</Button>
      </Card>
    );
  }

  const q = item.qs[qIdx];
  const handleSelect = (opt: string) => {
    if (showResult) return;
    setSelected(opt);
    setShowResult(true);
    const correct = opt === q.a;
    if (correct) {
      playCorrectSound();
      setCorrectCount((c) => c + 1);
      const got = recordAnswer(true, STAR_VALUE_MAIN, 'reading', { itemId: `r:${item.id}:${qIdx}` });
      onEarn(got);
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'reading', { itemId: `r:${item.id}:${qIdx}` });
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-emerald-500 font-medium text-sm flex items-center gap-1">
        <ArrowLeft size={16} /> 返回
      </button>
      <Card className="p-5">
        <div className="text-xs text-gray-400 mb-2">问题 {qIdx + 1} / {item.qs.length}</div>
        <div className="text-lg font-medium text-gray-800 mb-4">{q.q}</div>
        <div className="space-y-2">
          {q.o.map((opt) => {
            const isCorrect = opt === q.a;
            const isSelected = opt === selected;
            let style = 'bg-gray-50 hover:bg-emerald-50 border-gray-100';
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
        <OfflineSocraticTutor
          key={`${item.id}-${qIdx}`}
          category={item.lv}
          questionText={item.text}
          askText={q.q}
          why={q.why}
          answered={showResult}
          isCorrect={selected === q.a}
          pickedOption={selected}
        />
        {showResult && (
          <Button className="mt-4 w-full" onClick={() => {
            if (qIdx + 1 < item.qs.length) { setQIdx(qIdx + 1); setSelected(null); setShowResult(false); }
            else setPhase('done');
          }}>
            {qIdx + 1 < item.qs.length ? '下一题' : '完成'}
          </Button>
        )}
      </Card>
    </div>
  );
}

function BookTab({ items, onEarn }: { items: BankBook[]; onEarn: (n: number) => void }) {
  const [current, setCurrent] = useState<BankBook | null>(null);

  if (current) {
    return <BookView item={current} onBack={() => setCurrent(null)} onEarn={onEarn} />;
  }

  return (
    <div className="space-y-3">
      {items.map((b) => (
        <Card key={b.n} onClick={() => setCurrent(b)} className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-sm font-bold text-emerald-600">
                {b.n}
              </div>
              <div>
                <div className="font-bold text-gray-800">{b.t}</div>
                <div className="text-xs text-gray-400 mt-0.5">{b.qs.length}题</div>
              </div>
            </div>
            <ArrowLeft size={16} className="text-gray-300 rotate-180" />
          </div>
        </Card>
      ))}
    </div>
  );
}

function BookView({ item, onBack, onEarn }: { item: BankBook; onBack: () => void; onEarn: (n: number) => void }) {
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <Card className="p-8 text-center space-y-2">
        <MascotSVG mood="celebrate" size={104} className="animate-mascot-float mx-auto mb-1" />
        <div className="font-black text-xl text-slate-800">课文练习完成！</div>
        <div className="text-gray-500">答对 {correctCount} / {item.qs.length} 题</div>
        <Button className="mt-4" onClick={onBack}>返回列表</Button>
      </Card>
    );
  }

  const q = item.qs[qIdx];
  const handleSelect = (opt: string) => {
    if (showResult) return;
    setSelected(opt);
    setShowResult(true);
    const correct = opt === q.a;
    if (correct) {
      playCorrectSound();
      setCorrectCount((c) => c + 1);
      const got = recordAnswer(true, STAR_VALUE_MAIN, 'reading', { itemId: `bk:${item.n}:${qIdx}` });
      onEarn(got);
    } else {
      playWrongSound();
      recordAnswer(false, 0, 'reading', { itemId: `bk:${item.n}:${qIdx}` });
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-emerald-500 font-medium text-sm flex items-center gap-1">
        <ArrowLeft size={16} /> 返回列表
      </button>
      <Card className="p-4 bg-emerald-50 border-emerald-200">
        <div className="text-center text-sm text-emerald-600">
          <span className="font-bold">第{item.n}课 · {item.t}</span><br />
          先回想课本内容，再回答下面的问题
        </div>
      </Card>
      <Card className="p-5">
        <div className="text-xs text-gray-400 mb-2">问题 {qIdx + 1} / {item.qs.length}</div>
        <div className="text-lg font-medium text-gray-800 mb-4">{q.q}</div>
        <div className="space-y-2">
          {q.o.map((opt) => {
            const isCorrect = opt === q.a;
            const isSelected = opt === selected;
            let style = 'bg-gray-50 hover:bg-emerald-50 border-gray-100';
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
        {showResult && q.why && (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700">
            <span className="font-bold">解析：</span>{q.why}
          </div>
        )}
        {showResult && (
          <Button className="mt-4 w-full" onClick={() => {
            if (qIdx + 1 < item.qs.length) { setQIdx(qIdx + 1); setSelected(null); setShowResult(false); }
            else setDone(true);
          }}>
            {qIdx + 1 < item.qs.length ? '下一题' : '完成'}
          </Button>
        )}
      </Card>
    </div>
  );
}
