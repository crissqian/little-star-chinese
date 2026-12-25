import { useState } from 'react';
import { MascotSVG } from '@/components/MascotSVG';
import { speakText } from '@/lib/speech';
import { Volume2, X, ArrowRight, Sparkles } from 'lucide-react';

export interface OnboardingTourProps {
  childName: string;
  onFinish: (startFirstMission?: boolean) => void;
}

interface TourStep {
  title: string;
  body: string;
  tip: string;
}

export function OnboardingTour({ childName, onFinish }: OnboardingTourProps) {
  const [step, setStep] = useState(0);

  const steps: TourStep[] = [
    {
      title: '1 / 3 · 不用自己找题，点「今日 3 步」就行',
      body: `${childName}你好！我是星宝。每天打开不用去翻题库，我已经按你的水平排好了「热身 → 突破 → 思维/表达」3 个小任务。做错的题我也会记住，过几天自动带你复习！`,
      tip: '💡 小技巧：点击上方绿色任务卡里的第 1 步就能直接开局',
    },
    {
      title: '2 / 3 · 听得懂语音，每天 20 分钟自动护眼',
      body: '不认识字没关系，点击「听星宝安排」我就会念给你听。数学还有可动手操作的数轴和天平教具！每天做满 22 题会自动提醒休息护眼，绝不刷题海。',
      tip: '👀 护眼约定：每天 20 分钟一段，拿满星星就去休息',
    },
    {
      title: '3 / 3 · 拿星星养猫咪，周日领成长长图',
      body: '答对题目赚到的星星，可以去商店买猫粮照顾「蓝蓝」和「团团」、种小花园！爸爸妈妈点「我的 → 家长中心」还能看到 AI 诊断和每周学习长图。',
      tip: '🎁 准备好了吗？现在就点下面按钮开启第 1 个小任务吧！',
    },
  ];

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 bg-slate-900/45 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-white border-2 border-[#58CC02] rounded-3xl shadow-2xl p-4 space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#3B8C00] bg-[#E9F9DB] px-2.5 py-1 rounded-full">
            <Sparkles size={13} /> 30 秒新手引导
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => void speakText(`${current.title}。${current.body}`, { lang: 'zh' })}
              className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 active:scale-95"
              title="语音朗读当前引导"
            >
              <Volume2 size={13} /> 听一听
            </button>
            <button
              onClick={() => onFinish(false)}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              aria-label="跳过引导"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Mascot + Bubble Content */}
        <div className="flex items-start gap-3">
          <MascotSVG mood={isLast ? 'celebrate' : 'cheer'} size={68} className="shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="font-extrabold text-sm text-slate-800 mb-1">{current.title}</div>
            <p className="text-xs text-slate-600 leading-relaxed">{current.body}</p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-3 py-2 text-[11px] font-bold text-amber-800">
          {current.tip}
        </div>

        {/* Progress dots & Actions */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            {steps.map((_, idx) => (
              <span
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === step ? 'w-6 bg-[#58CC02]' : 'w-2 bg-slate-200'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onFinish(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 px-2 py-1.5"
            >
              跳过
            </button>
            {!isLast ? (
              <button
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-2xl bg-[#1CB0F6] border-b-4 border-[#118BC6] text-white text-xs font-extrabold active:translate-y-[1px]"
              >
                下一步 <ArrowRight size={14} />
              </button>
            ) : (
              <button
                onClick={() => onFinish(true)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-2xl bg-[#58CC02] border-b-4 border-[#46A302] text-white text-xs font-extrabold active:translate-y-[1px]"
              >
                立即开始第 1 步 <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
