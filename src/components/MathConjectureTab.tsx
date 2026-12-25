import { useState, useRef, useEffect } from 'react';
import { Card, Button, StarBadge } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { todayStr, weekLabel } from '@/lib/defaultState';
import { CONJECTURE_PER_WEEK, CONJECTURE_STAR_REWARD } from '@/lib/economy';
import { recordConjecture } from '@/lib/useAppState';
import type { AppState } from '@/types';
import { pickTodayConjecture } from '@/lib/conjectures';
import { speakText } from '@/lib/speech';
import { startListening, isSpeechRecognitionSupported, type ListenHandle } from '@/lib/speechRecognition';
import { playCelebrateSound } from '@/lib/soundFx';
import { Sparkles, Mic, Square, Volume2, Lightbulb, Check } from 'lucide-react';

const MIN_THOUGHT_CHARS = 12;

export function MathConjectureTab({ state }: { state: AppState }) {
  const today = todayStr();
  const item = pickTodayConjecture(today);
  // 记录写在 AppState 里（会同步到云端），换设备、清缓存都领不了第二次星
  const log = state.conjectureLog ?? [];
  const doneEntry = log.find((r) => r.date === today) ?? null;
  const paidThisWeek = log.filter((r) => r.week === weekLabel() && r.stars > 0).length;
  const weekFull = paidThisWeek >= CONJECTURE_PER_WEEK;
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [dictating, setDictating] = useState(false);
  const [interim, setInterim] = useState('');
  const listenRef = useRef<ListenHandle | null>(null);

  useEffect(() => {
    return () => {
      listenRef.current?.cancel();
    };
  }, []);

  const toggleVoice = async () => {
    if (dictating && listenRef.current) {
      const h = listenRef.current;
      listenRef.current = null;
      setDictating(false);
      const res = await h.stop();
      setInterim('');
      if (res.ok && res.transcript) {
        setText((prev) => {
          const base = prev.trim();
          return base ? `${base}，${res.transcript.trim()}` : res.transcript.trim();
        });
      } else if (res.message) {
        setError(res.message);
      }
      return;
    }

    setError('');
    setInterim('');
    const h = startListening({ lang: 'zh-CN', durationMs: 45000 });
    if (!h) {
      setError('当前浏览器不支持语音转文字，可以直接输入你的猜想');
      return;
    }
    h.onInterim = (t) => setInterim(t);
    listenRef.current = h;
    setDictating(true);
  };

  const submitConjecture = () => {
    const cleanLen = text.replace(/\s/g, '').length;
    if (cleanLen < MIN_THOUGHT_CHARS) {
      setError(`再多说几句你的想法吧（至少 ${MIN_THOUGHT_CHARS} 个字，没有标准答案哦！）`);
      return;
    }
    if (doneEntry) return;

    // 星星由「每周前 2 次」决定，题本身每天都能写；
    // 本周星已领满时照样存进笔记本，但如实告诉她这次没有星。
    const res = recordConjecture({
      questionId: item.id,
      title: item.title,
      text: text.trim(),
    });
    if (!res.ok) {
      setError('今天这道题已经交过啦，明天换新题再来');
      return;
    }
    if (res.stars > 0) playCelebrateSound();
    setError('');
    setText('');
  };

  const cleanCount = text.replace(/\s/g, '').length;

  return (
    <div className="space-y-4">
      {/* 说明横幅 */}
      <Card className="p-4 bg-gradient-to-r from-[#FFF5CC] via-white to-[#F3E8FF] border-[#FFE066]">
        <div className="flex items-center gap-3">
          <MascotSVG mood={doneEntry ? 'celebrate' : 'think'} size={62} className="shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#9A5B00] inline-flex items-center gap-1">
                <Sparkles size={13} /> 《一个数学家的叹息》今日猜想
              </span>
              <StarBadge amount={CONJECTURE_STAR_REWARD} size="sm" />
            </div>
            <div className="text-xs font-bold text-slate-600 mt-1 leading-relaxed">
              这道题<b>没有标准答案</b>！数学不是背公式，而是大胆想象和找规律。每天 1 道，认真说出你的猜想就得 <b>{CONJECTURE_STAR_REWARD} 颗星</b>，天天都能拿、每周都不重样。
            </div>
          </div>
        </div>
      </Card>

      {/* 今日猜想卡片 */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#F3E8FF] text-[#6B21A8]">
            {item.tag}
          </span>
          <button
            onClick={() => void speakText(`${item.title}。${item.prompt}`, { lang: 'zh', rate: 0.88 })}
            className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1 rounded-full bg-[#DFF5FF] text-[#0B6FA4] border border-[#9ADCFB]"
          >
            <Volume2 size={13} /> 听星宝读题
          </button>
        </div>

        <div>
          <h3 className="text-lg font-black text-slate-800">{item.title}</h3>
          <p className="text-base text-slate-700 leading-relaxed mt-2">{item.prompt}</p>
        </div>

        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-3 text-xs font-bold text-[#9A5B00] flex items-start gap-2">
          <Lightbulb size={16} className="shrink-0 mt-0.5 text-[#F59E0B]" />
          <span>思维小火花：{item.spark}</span>
        </div>

        {doneEntry ? (
          <div className="space-y-3">
            <div className="bg-[#E9F9DB] border-2 border-[#B6EC8B] rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-[#317800] inline-flex items-center gap-1">
                  <Check size={14} />
                  {doneEntry.stars > 0
                    ? `今日猜想已完成！已奖励 +${doneEntry.stars} ⭐`
                    : '今日猜想已完成！本周星星已领满，这篇已存进笔记本'}
                </span>
                <span className="text-[11px] font-bold text-[#46A302]">明天再来解锁下一道</span>
              </div>
              <div className="text-sm font-bold text-slate-700 bg-white/80 rounded-xl p-3">
                「{doneEntry.text}」
              </div>
              <div className="text-xs font-bold text-[#3B8C00] leading-relaxed pt-1">
                🌟 星宝的延伸思考：{item.afterThought}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {isSpeechRecognitionSupported() && (
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleVoice}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold border-b-4 transition-all active:translate-y-[1px] ${
                    dictating
                      ? 'bg-[#FF4B4B] border-[#D63636] text-white animate-pulse'
                      : 'bg-[#1CB0F6] border-[#118BC6] text-white'
                  }`}
                >
                  {dictating ? <Square size={14} /> : <Mic size={14} />}
                  {dictating ? '停止语音并填入' : '🎙️ 语音说出我的猜想'}
                </button>
                <span className="text-[11px] font-bold text-slate-400">
                  {dictating ? '正在听你的奇思妙想…' : '用说的更轻松！'}
                </span>
              </div>
            )}

            {interim && (
              <div className="text-xs font-medium text-[#0B6FA4] bg-[#DFF5FF] border border-[#9ADCFB] rounded-xl px-3 py-2">
                正在识别：{interim}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[#6B21A8]">不知道怎么开头？点一句直接接着写（没有对错，敢猜就算赢）：</div>
              <div className="flex flex-wrap gap-1.5">
                {['我猜是……因为', '如果是我，我会先', '我觉得有意思的是'].map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => setText((prev) => (prev.trim() ? `${prev} ${starter}` : starter))}
                    className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#F3E8FF] hover:bg-[#E9D5FF] text-[#6B21A8] border border-[#D8B4FE] transition-colors"
                  >
                    + {starter}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`写下或说出你的猜想（至少 ${MIN_THOUGHT_CHARS} 个字，大胆猜，不会扣分！）`}
              className="w-full p-3 rounded-2xl border-2 border-slate-200 text-base focus:border-[#CE82FF] focus:outline-none min-h-[110px]"
            />
            <div className="flex items-center justify-between text-xs">
              <span className={cleanCount >= MIN_THOUGHT_CHARS ? 'text-[#3B8C00] font-bold' : 'text-slate-400'}>
                {cleanCount} / {MIN_THOUGHT_CHARS} 字
              </span>
              <span className="text-slate-400">
                {weekFull ? `本周 ${CONJECTURE_PER_WEEK} 道全领满了` : `每天 1 道 · 每次 ${CONJECTURE_STAR_REWARD}⭐`}
              </span>
            </div>

            {error && (
              <div className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-2">
                {error}
              </div>
            )}

            <Button variant="success" size="lg" className="w-full" onClick={submitConjecture}>
                {weekFull ? '提交我的猜想（本周星星已领满，照样存进笔记本）' : `提交我的数学猜想 (+${CONJECTURE_STAR_REWARD}⭐)`}
            </Button>
          </div>
        )}
      </Card>

      {/* 历史猜想笔记本 */}
      {log.length > 0 && (
        <Card className="p-4 space-y-2.5">
          <div className="text-sm font-extrabold text-slate-700">📓 我的猜想笔记本</div>
          {[...log].reverse().slice(0, 5).map((h) => (
            <div key={`${h.date}-${h.id}`} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-slate-700">{h.title}</span>
                <span className="text-slate-400">{h.date}</span>
              </div>
              <div className="text-xs text-slate-600 leading-relaxed">{h.text}</div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
