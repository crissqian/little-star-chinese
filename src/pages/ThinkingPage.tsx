import { useState } from 'react';
import type { AppState } from '@/types';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { MascotSVG } from '@/components/MascotSVG';
import { updateState } from '@/lib/syncEngine';
import { weekLabel } from '@/lib/defaultState';
import {
  weeklyThinkingQuestions,
  thinkingSubmitted,
  weekThinkingStars,
  grantThinkingIdea,
  THINKING_MIN_CHARS,
} from '@/lib/thinking';
import {
  THINKING_PARENT_BONUS,
  THINKING_STAR_REWARD,
  WEEKLY_THINKING_STAR_CAP,
} from '@/lib/economy';
import { Lightbulb, Send, Check, Sparkles } from 'lucide-react';

interface ThinkingPageProps {
  state: AppState;
}

export function ThinkingPage({ state }: ThinkingPageProps) {
  const week = weekLabel();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const questions = weeklyThinkingQuestions(week);
  const earned = weekThinkingStars(state, week);
  const doneCount = questions.filter((q) => thinkingSubmitted(state, q.id, week)).length;

  const countChars = (t: string) => t.replace(/\s/g, '').length;

  const submit = (qid: string) => {
    const text = (drafts[qid] ?? '').trim();
    if (countChars(text) < THINKING_MIN_CHARS) {
      setError(`再多写 ${THINKING_MIN_CHARS - countChars(text)} 个字：说说你怎么想的，哪怕只说「我猜…因为…」`);
      return;
    }
    let got = 0;
    updateState((s) => {
      got = grantThinkingIdea(s, qid, text);
    });
    setError('');
    setToast(got > 0 ? `好想法！+${got}⭐` : '本周「想一想」的星星已经拿满啦');
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title="想一想"
        subtitle="每周两道开放题 · 说出想法就有星"
        theme="amber"
        mood="think"
        icon={<Lightbulb size={15} />}
      />

      <Card className="p-4 bg-[#FFF8E6] border-2 border-[#FFD98A] space-y-1.5">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[#B87300]">
          <Sparkles size={16} /> 本周已赚 {earned} / {WEEKLY_THINKING_STAR_CAP} ⭐
          <span className="text-[11px] font-bold text-[#A16207]">（{doneCount} / {questions.length} 道已交）</span>
        </div>
        <div className="text-xs text-[#92722A] leading-relaxed">
          这里没有标准答案，答错也不扣星。只要说出你自己的一个想法，一道就 {THINKING_STAR_REWARD}⭐；
          爸爸妈妈觉得想得妙，再 +{THINKING_PARENT_BONUS}⭐。每周只有两道，写完就等下周一。
        </div>
      </Card>

      {questions.map((q, i) => {
        const rec = thinkingSubmitted(state, q.id, week);
        const val = drafts[q.id] ?? '';
        return (
          <Card key={q.id} className="p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold text-white bg-[#FF9600] rounded-full px-2 py-0.5">第 {i + 1} 题</span>
              <span className="font-black text-slate-800">{q.title}</span>
              {rec && <Check size={16} className="text-[#3B8C00] ml-auto" />}
            </div>
            <div className="text-sm font-medium text-slate-700 leading-relaxed">{q.prompt}</div>

            {rec ? (
              <div className="space-y-2">
                <div className="text-xs text-slate-500 bg-slate-50 rounded-xl p-2.5 whitespace-pre-wrap">
                  {rec.text}
                </div>
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#3B8C00]">
                  已到账 +{rec.stars}⭐
                  {(rec.bonus ?? 0) > 0 ? (
                    <span className="text-[#B87300]">· 家长说想得妙 +{rec.bonus}⭐</span>
                  ) : (
                    <span className="text-slate-400 font-bold">· 等爸爸妈妈看看</span>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[#B87300]">不知道怎么开头？点一句直接接着写（没有对错，不扣星）：</div>
                  <div className="flex flex-wrap gap-1.5">
                    {['我猜是……因为', '如果是我，我会先', '我觉得最奇怪的是'].map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() =>
                          setDrafts((d) => ({
                            ...d,
                            [q.id]: d[q.id]?.trim() ? `${d[q.id]} ${starter}` : starter,
                          }))
                        }
                        className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#FFF8E6] hover:bg-[#FFEFCC] text-[#92722A] border border-[#FFD98A] transition-colors"
                      >
                        + {starter}
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={val}
                  onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))}
                  placeholder="我猜……因为……（不会的字可以先用拼音）"
                  className="w-full p-3 rounded-2xl border-2 border-slate-200 text-sm focus:border-[#FFB020] focus:outline-none min-h-[90px]"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400">
                    {countChars(val)} / {THINKING_MIN_CHARS} 字
                  </span>
                  <Button onClick={() => submit(q.id)} size="sm">
                    <Send size={14} className="mr-1" /> 交我的想法 (+{THINKING_STAR_REWARD}⭐)
                  </Button>
                </div>
                <div className="text-[11px] text-slate-400 leading-relaxed">大人提示：{q.hint}</div>
              </>
            )}
          </Card>
        );
      })}

      {error && (
        <div className="text-sm font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">{error}</div>
      )}
      {toast && (
        <div className="text-sm font-extrabold text-[#3B8C00] bg-[#E9F9DB] border border-[#B6EC8B] rounded-xl px-3 py-2">{toast}</div>
      )}

      <Card className="p-4 flex items-center gap-3">
        <MascotSVG mood="think" size={56} />
        <div className="text-xs text-slate-500 leading-relaxed">
          想不出来也没关系 —— 说「我不知道，但我猜可能是因为……」也是一个想法。
          这一块不算今天的三格任务，写不写都不影响通关。
        </div>
      </Card>
    </div>
  );
}
