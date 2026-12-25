import { useEffect, useState } from 'react';
import { MascotSVG } from '@/components/MascotSVG';
import { primeVoices, speakText, stopSpeaking } from '@/lib/speech';
import { Volume2, VolumeX, Sparkles, ChevronRight, RotateCcw } from 'lucide-react';

interface OfflineSocraticTutorProps {
  /** 学科或题型标签，例如 "两步应用" / "逆向" / "逻辑" / "阅读" */
  category?: string;
  /** 题干文本 */
  questionText: string;
  /** 具体提问 */
  askText: string;
  /** 标准解析 why */
  why?: string;
  /** 第一道门（如有）的正确提示，用于精准衔接第一步 */
  gateAnswer?: string;
  /** 孩子是否已经作答 */
  answered: boolean;
  /** 孩子是否答对（仅 answered=true 时有意义） */
  isCorrect?: boolean;
  /** 孩子选的选项（用于针对性纠错） */
  pickedOption?: string | null;
  /** 如果有数字教具可以引导打开 */
  onOpenLab?: () => void;
}

interface SocraticStep {
  title: string;
  prompt: string;
  choices?: string[];
  feedback?: string;
}

function extractNumbers(text: string): string[] {
  return text.match(/\d+(?:\.\d+)?/g) ?? [];
}

function stripFormulaHint(hint: string): string {
  return hint.replace(/[（(][^）)]*[）)]/g, '').trim();
}

function detectSecondStepKind(fullText: string): 'divide' | 'multiply' | 'subtract' | 'add' | 'other' {
  if (/平均分|每人|每组|每条|每排|每份|分给|分成|能买几|需要几|装几|÷/.test(fullText)) {
    return 'divide';
  }
  if (/倍|每.{1,4}(元|块|颗|个|本|只|页)|×/.test(fullText)) {
    return 'multiply';
  }
  if (/还剩|剩下|差多少|多多少|少多少|比.{1,6}(多|少)|拿走|吃掉|用去|剪掉/.test(fullText)) {
    return 'subtract';
  }
  if (/一共|合起来|总共|又拿来|又买来|共有/.test(fullText)) {
    return 'add';
  }
  return 'other';
}

function buildSteps(
  category: string,
  questionText: string,
  askText: string,
  why: string,
  gateAnswer?: string,
  pickedOption?: string | null,
  hasLab?: boolean,
): SocraticStep[] {
  const cat = category || '';
  const nums = extractNumbers(questionText);
  const fullText = `${questionText} ${askText}`;
  const labChoice = hasLab ? ['用数字教具摆一摆'] : [];

  if (cat.includes('两步')) {
    const step1Action = gateAnswer ? stripFormulaHint(gateAnswer) : '';
    const numHint = nums.length >= 2 ? `（比如先看 ${nums[0]} 和 ${nums[1]}）` : '';
    const secondKind = detectSecondStepKind(`${askText} ${questionText.slice(Math.floor(questionText.length / 2))}`);

    let step2Prompt = `算出中间结果后，再读一遍最后的问题：「${askText}」。想一想这一步要把中间结果怎么处理？`;
    let step2Choices = ['我想清楚第二步怎么算了', ...labChoice];
    let step2Feedback = '方向非常对！把第一步的中间结果代进第二步算完，再检查一遍单位。';

    if (pickedOption) {
      if (secondKind === 'divide') {
        step2Prompt = `你刚刚选了「${pickedOption}」。这道题最后问「${askText}」，是要把第一步算出的总数「平均分」哦！用乘法口诀想一想，几乘份数等于总数？`;
        step2Choices = ['我想清楚怎么平均分了', ...labChoice];
        step2Feedback = '抓到关键啦！平均分就是用除法或乘法口诀反推，摆一摆更直观。';
      } else if (secondKind === 'multiply') {
        step2Prompt = `你刚刚选了「${pickedOption}」。再读最后的问题「${askText}」，看看是不是有「几个几」的关系要用乘法？`;
      } else if (secondKind === 'subtract') {
        step2Prompt = `你刚刚选了「${pickedOption}」。再读最后的问题「${askText}」，第二步是要从中间结果里「拿走一部分」或「比差多少」哦！`;
      } else if (secondKind === 'add') {
        step2Prompt = `你刚刚选了「${pickedOption}」。再读最后的问题「${askText}」，第二步是要把两部分「合起来」哦！`;
      } else {
        step2Prompt = `你刚刚选了「${pickedOption}」。结合最后的问题「${askText}」，检查一下第二步的运算对不对？`;
      }
    } else {
      if (secondKind === 'divide') {
        step2Prompt = `算出中间结果后，再读最后的问题：「${askText}」。这里是要「平均分」哦！想想把第一步的数平均分成几份，用哪句乘法口诀？`;
        step2Choices = ['我想清楚怎么平均分了', ...labChoice];
        step2Feedback = '太棒了！遇到「平均分」，点下面的数字教具摆一摆，一眼就能看清每份有多少！';
      } else if (secondKind === 'multiply') {
        step2Prompt = `算出中间结果后，再读最后的问题：「${askText}」。这里有「每份几个」或「几倍」的关系，试试用乘法算第二步！`;
      } else if (secondKind === 'subtract') {
        step2Prompt = `算出中间结果后，再读最后的问题：「${askText}」。注意题目是要算「还剩」还是「相差多少」，要用减法哦！`;
      } else if (secondKind === 'add') {
        step2Prompt = `算出中间结果后，再读最后的问题：「${askText}」。把第一步的结果和另一部分合起来，用加法算一算！`;
      }
    }

    return [
      {
        title: '第 1 步 · 先算藏起来的中间量',
        prompt: step1Action
          ? `这道两步应用题就像搭积木！第一步先想「${step1Action}」${numHint}，先把这个中间结果算出来。`
          : `这道题不能一步直接算完哦！先看看题目里的数字${numHint}，哪两个条件能先算出一个「中间结果」？`,
        choices: ['我算出第一步结果了', ...labChoice],
        feedback: '太棒了！两步应用题就像搭积木，先算出第一块，再拿它去算第二步。',
      },
      {
        title: '第 2 步 · 接着算最后的问题',
        prompt: step2Prompt,
        choices: step2Choices,
        feedback: step2Feedback,
      },
      {
        title: '第 3 步 · 星宝思路小结',
        prompt: why || '把第一步的结果带进第二步，最后回题目读一遍检验是否合理！',
      },
    ];
  }

  if (cat.includes('逆向')) {
    return [
      {
        title: '第 1 步 · 先画个关系小天平',
        prompt: `看问题：「${askText}」。逆向题最容易把「多」和「少」看反！先分清题目里谁是大数、谁是小数？`,
        choices: ['我分清谁多谁少了', ...labChoice],
        feedback: '记住口诀：求大的数用加法，求小的数用减法；别只看到“多”字就按加号哦！',
      },
      {
        title: '第 2 步 · 倒回去想一想',
        prompt: pickedOption
          ? `如果答案是「${pickedOption}」，把它代回「${questionText.slice(0, 24)}${questionText.length > 24 ? '…' : ''}」里读一遍，前后能对得上吗？`
          : '试试把算出的数放回题目里，顺着检查一遍，看看结果合不合理！',
        choices: ['我代回去检查过了'],
        feedback: '逆向题用「代入检验法」几乎百发百中！',
      },
      {
        title: '第 3 步 · 星宝思路小结',
        prompt: why || '分清谁大谁小再列式，算完代回原题检验一遍！',
      },
    ];
  }

  if (cat.includes('时间') || cat.includes('长度')) {
    const isTime = cat.includes('时间') || /时|分|钟|点/.test(fullText);
    return [
      {
        title: '第 1 步 · 先看单位一不一样',
        prompt: isTime
          ? `看问题：「${askText}」。做时间题记得 1 小时 = 60 分，先在钟表上找到起点时间！`
          : `看问题：「${askText}」。做长度题先当小侦探检查单位：有没有「米和厘米」混在一起（1 米 = 100 厘米）？`,
        choices: [isTime ? '我看清时间了' : '单位我看清楚了', ...labChoice],
        feedback: isTime ? '打开下面的拨钟表教具拨一拨，时针分针怎么走马上一目了然！' : '先把单位统一成一样的，再加减就不会出错啦。',
      },
      {
        title: '第 2 步 · 按顺序一段一段算',
        prompt: isTime
          ? '从开始时间往后推（或用结束时间往前倒推），整小时和分钟分开算更稳妥！'
          : '在脑海里画一条线段，从起点一段一段往后接，或用总长减去剪掉的部分。',
        choices: ['我理顺顺序了'],
        feedback: '画线段和拨表针是最不容易出错的好办法！',
      },
      {
        title: '第 3 步 · 星宝思路小结',
        prompt: why || '统一单位后按顺序加减，就一定能算对！',
      },
    ];
  }

  if (cat.includes('逻辑') || cat.includes('推理')) {
    return [
      {
        title: '第 1 步 · 找一条最确定的线索',
        prompt: `先读「${questionText.slice(0, 26)}${questionText.length > 26 ? '…' : ''}」。题目里哪句话是已经百分百确定的？先把它圈出来！`,
        choices: ['我找到最确定的线索了'],
        feedback: '破案就从最确定的那条线索开始，先把不可能的选项划掉！',
      },
      {
        title: '第 2 步 · 试试假设法',
        prompt: pickedOption
          ? `如果我们先假设「${pickedOption}」是对的，它会不会和题目里的其他条件打架？`
          : '把选项一个一个放进去试一试，看看哪个不会和题目条件矛盾。',
        choices: ['试完我发现矛盾/不矛盾了'],
        feedback: '会用假设和排除法，你已经像小小侦探一样思考啦！',
      },
      {
        title: '第 3 步 · 星宝思路小结',
        prompt: why || '抓住确定条件，一步步排除矛盾选项，就能推出唯一真相。',
      },
    ];
  }

  const hasNumbers = nums.length > 0;
  return [
    {
      title: '第 1 步 · 读懂题目在问什么',
      prompt: `先看最后的问题：「${askText}」。${hasNumbers ? `题目里的数字（${nums.slice(0, 3).join('、')}）哪些有用、要怎么配合？` : '先从原文/题干里找出对应的关键词！'}`,
      choices: ['我圈出关键词了', ...labChoice],
      feedback: '读清问题再回头找条件，准确率会立刻提高很多！',
    },
    {
      title: '第 2 步 · 自己讲一遍思路',
      prompt: pickedOption
        ? `你选了「${pickedOption}」，试着用自己的话讲讲：为什么选它？有没有更稳妥的理由？`
        : '试着像小老师一样，用「因为……所以……」把你的想法讲出来！',
      choices: ['我讲了一遍，有思路了'],
      feedback: '能把思路讲出来，说明你真的想明白了！',
    },
    {
      title: '第 3 步 · 星宝思路小结',
      prompt: why || '读清题意、找准关键信息、再做验证，稳稳拿下这一题！',
    },
  ];
}

/**
 * 离线版「苏格拉底讲题员 · 星宝」
 * 根据题目分类、题干、问题与作答状态，
 * 提供 3 步贴合当前题目的阶梯式启发追问 + 语音朗读，先不剧透答案，引导孩子自己想明白。
 */
export function OfflineSocraticTutor({
  category = '',
  questionText,
  askText,
  why = '',
  gateAnswer,
  answered,
  isCorrect,
  pickedOption,
  onOpenLab,
}: OfflineSocraticTutorProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [stepReply, setStepReply] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [speakHint, setSpeakHint] = useState<string | null>(null);

  useEffect(() => {
    void primeVoices();
    return () => {
      stopSpeaking();
    };
  }, []);

  const steps = buildSteps(
    category,
    questionText,
    askText,
    why,
    gateAnswer,
    pickedOption,
    Boolean(onOpenLab),
  );
  // 未作答时，第 3 步不剧透完整 why，只给前两步启发；已作答后可完整看第 3 步
  const maxStep = answered ? steps.length - 1 : Math.max(0, steps.length - 2);
  const current = steps[Math.min(step, maxStep)];

  const speakCurrent = (text: string) => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeakHint(null);
    setSpeaking(true);
    void speakText(text, { lang: 'zh', rate: 0.9 }).then((res) => {
      setSpeaking(false);
      if (!res.ok) {
        setSpeakHint('当前设备暂未开启中文语音包，可直接看下方文字讲解哦～');
      }
    });
  };

  if (!answered && !open) {
    return (
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          onClick={() => { setOpen(true); setStep(0); setStepReply(null); setSpeakHint(null); }}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3.5 py-2 rounded-2xl bg-[#FFF5CC] text-[#9A5B00] border-2 border-[#FFE066] border-b-4 border-b-[#E5A400] active:translate-y-[1px] transition-all"
        >
          <Sparkles size={14} /> 卡住了？问问星宝（不直接给答案）
        </button>
        {onOpenLab && (
          <button
            onClick={onOpenLab}
            className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-2 rounded-2xl bg-[#DFF5FF] text-[#0B6FA4] border-2 border-[#9ADCFB] hover:bg-[#CDEEFF] transition-all"
          >
            🧮 用数字教具摆一摆
          </button>
        )}
      </div>
    );
  }

  const textToSpeak =
    answered && step === maxStep && why
      ? `${current.title}。${why}`
      : `${current.title}。${current.prompt}`;

  return (
    <div className={`rounded-3xl border-2 p-4 space-y-3 ${
      answered
        ? isCorrect
          ? 'bg-[#E9F9DB]/80 border-[#B6EC8B]'
          : 'bg-[#FFF5CC]/80 border-[#FFE066]'
        : 'bg-[#F0FAFF] border-[#9ADCFB]'
    }`}>
      <div className="flex items-start gap-3">
        <MascotSVG
          mood={answered ? (isCorrect ? 'celebrate' : 'think') : 'cheer'}
          size={58}
          className="shrink-0"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-700">
              {answered
                ? isCorrect
                  ? '星宝点评：思路超赞！'
                  : '星宝苏格拉底小课堂'
                : '星宝启发引导（不剧透）'}
            </span>
            <button
              onClick={() => speakCurrent(textToSpeak)}
              className={`inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full border transition-all ${
                speaking
                  ? 'bg-[#1CB0F6] text-white border-[#118BC6]'
                  : 'bg-white/90 text-[#0B6FA4] border-[#9ADCFB]'
              }`}
            >
              {speaking ? <VolumeX size={12} /> : <Volume2 size={12} />}
              {speaking ? '正在讲（点此停）' : '听星宝讲'}
            </button>
          </div>

          <div className="text-xs font-extrabold text-[#118BC6] mt-1">{current.title}</div>
          <div className="text-sm font-medium text-slate-700 leading-relaxed mt-1">
            {current.prompt}
          </div>
          {speakHint && (
            <div className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 mt-2">
              {speakHint}
            </div>
          )}
        </div>
      </div>

      {/* 互动选择按钮（阶梯推进） */}
      {current.choices && !stepReply && (
        <div className="flex flex-wrap gap-2">
          {current.choices.map((c) => (
            <button
              key={c}
              onClick={() => {
                if (c.includes('教具') && onOpenLab) {
                  onOpenLab();
                }
                setStepReply(current.feedback || '很好，我们继续下一步！');
              }}
              className="text-xs font-extrabold px-3 py-2 rounded-xl bg-white border-2 border-slate-200 hover:border-[#1CB0F6] text-slate-700 transition-all"
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {stepReply && (
        <div className="text-xs font-bold text-[#3B8C00] bg-white/90 rounded-2xl px-3 py-2 border border-[#B6EC8B]">
          🌟 {stepReply}
        </div>
      )}

      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5">
          {steps.slice(0, maxStep + 1).map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${
                i === step ? 'w-5 bg-[#1CB0F6]' : i < step ? 'w-2 bg-[#58CC02]' : 'w-2 bg-slate-200'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          {!answered && (
            <button
              onClick={() => { stopSpeaking(); setSpeaking(false); setOpen(false); }}
              className="text-xs font-bold text-slate-400 hover:text-slate-600"
            >
              收起
            </button>
          )}
          {step < maxStep ? (
            <button
              onClick={() => { stopSpeaking(); setSpeaking(false); setStep((s) => s + 1); setStepReply(null); setSpeakHint(null); }}
              className="inline-flex items-center gap-0.5 text-xs font-extrabold px-3 py-1.5 rounded-xl bg-[#1CB0F6] text-white border-b-2 border-[#118BC6]"
            >
              下一步 <ChevronRight size={14} />
            </button>
          ) : step > 0 ? (
            <button
              onClick={() => { stopSpeaking(); setSpeaking(false); setStep(0); setStepReply(null); setSpeakHint(null); }}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500"
            >
              <RotateCcw size={12} /> 重听一遍
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
