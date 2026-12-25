import { useState, useEffect } from 'react';
import type { AppState } from '@/types';
import { Card, StarBadge, ProgressBar, StatusTag, getPetStatusTags } from '@/components/ui';
import { PetSVG, getMoodLabel } from '@/components/PetSVG';
import { MascotSVG } from '@/components/MascotSVG';
import { todayStr } from '@/lib/defaultState';
import { getCloudStatus, updateState, isGuestMode } from '@/lib/syncEngine';
import { buildTodayGrid, dayNumber, SUBJECT_LABEL, SUBJECT_PAGE, type GridSubject } from '@/lib/threeGrid';
import { computeWeeklyRhythm, WEEKLY_ACTIVE_GOAL } from '@/lib/rhythmShield';
import { computeBadges } from '@/lib/badges';
import { buildDailyAgentPlan } from '@/lib/learningAgent';
import { speakText } from '@/lib/speech';
import { weeklyThinkingQuestions, thinkingSubmitted, weekThinkingStars } from '@/lib/thinking';
import { THINKING_STAR_REWARD, WEEKLY_THINKING_STAR_CAP } from '@/lib/economy';
import { OnboardingTour } from '@/components/OnboardingTour';
import { CelebrationOverlay } from '@/components/CelebrationOverlay';
import { ScriptLevelBar } from '@/components/ScriptToggle';
import { BookOpen, Languages, ShoppingBag, Flower2, PawPrint, Gift, PiggyBank, Radar, BookText, Calculator, Check, Sparkles, Flame, Award, Lightbulb, Volume2, Brain, Eye, ArrowRight, HelpCircle, ShieldCheck } from 'lucide-react';

interface HomePageProps {
  state: AppState;
  navigate: (page: string) => void;
}

export function HomePage({ state, navigate }: HomePageProps) {
  const [selectedPet, setSelectedPet] = useState(0);
  const [freeOpen, setFreeOpen] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showTour, setShowTour] = useState(() => {
    try {
      const done = localStorage.getItem(`lsl_onboarding_done_${state.familyCode}`) === '1';
      return !done && state.answerRecords.length === 0 && !state.todayGrid?.free;
    } catch {
      return false;
    }
  });
  const pet = state.pets[selectedPet];
  const cloud = getCloudStatus();
  const bankTotal = (state.bank.checking || 0) + (state.bank.fixed || 0);
  const grandTotal = state.stars + bankTotal;
  const today = todayStr();
  const grid = buildTodayGrid(state, today);
  const rhythm = computeWeeklyRhythm(state, today);
  const agentPlan = buildDailyAgentPlan(state, today);
  const guestMode = isGuestMode(state.familyCode);

  // 今日三格首次全通关：0 延迟本地触发庆祝礼花与音效（每天仅自动弹一次）
  useEffect(() => {
    if (!grid.allDone) return;
    const key = `lsl_celebrated_${state.familyCode}_${today}`;
    try {
      if (localStorage.getItem(key) !== '1') {
        localStorage.setItem(key, '1');
        setShowCelebration(true);
      }
    } catch {
      setShowCelebration(true);
    }
  }, [grid.allDone, state.familyCode, today]);

  const doneGridCount =
    (grid.strong.finished ? 1 : 0) +
    (grid.weak.finished ? 1 : 0) +
    (grid.free?.finished ? 1 : 0);
  // 想一想：每周两道，单价最高的一小块
  const thinkQuestions = weeklyThinkingQuestions();
  const thinkDone = thinkQuestions.filter((q) => thinkingSubmitted(state, q.id)).length;
  const thinkLeft = thinkQuestions.length - thinkDone;
  const thinkStars = weekThinkingStars(state);
  const badges = computeBadges(state);
  const unlockedBadges = badges.filter((b) => b.current >= b.target).length;

  const chooseFree = (s: GridSubject) => {
    updateState((draft) => {
      draft.todayGrid = { date: today, free: s };
    });
    setFreeOpen(false);
    navigate(SUBJECT_PAGE[s]);
  };

  const mascotTip = grid.allDone
    ? '太棒啦！今天的三格任务全通关，去照顾猫咪或逛商城领奖励吧！'
    : !grid.strong.finished
      ? `先从最拿手的「${SUBJECT_LABEL[grid.strong.subject]}」开局，轻松热身拿星星！`
      : !grid.weak.finished
        ? `热身成功！再来挑战「${SUBJECT_LABEL[grid.weak.subject]}」，把小漏洞补牢！`
        : grid.freeChosen
          ? `最后一格「${SUBJECT_LABEL[grid.freeChosen]}」，冲刺今天通关！`
          : '前两格都完成啦！最后一格由你自己挑想玩的科目！';

  const coreSubjects = [
    { icon: BookOpen, label: '识字逻辑', page: 'literacy', bg: 'bg-[#1CB0F6]', border: 'border-[#118BC6]' },
    { icon: BookText, label: '阅读科学', page: 'reading', bg: 'bg-[#58CC02]', border: 'border-[#46A302]' },
    { icon: Languages, label: '英语跟读', page: 'english', bg: 'bg-[#FF9600]', border: 'border-[#D97E00]' },
    { icon: Calculator, label: '数学闯关', page: 'math', bg: 'bg-[#CE82FF]', border: 'border-[#A855F7]' },
  ];

  const islandActions = [
    { icon: Flower2, label: '花园', page: 'garden', color: 'bg-[#E9F9DB] text-[#3B8C00]' },
    { icon: PawPrint, label: '宠物', page: 'pethospital', color: 'bg-[#FFE4EE] text-[#DB2777]' },
    { icon: ShoppingBag, label: '商城', page: 'shop', color: 'bg-[#E0E7FF] text-[#4338CA]' },
    { icon: Gift, label: '奖励', page: 'rewards', color: 'bg-[#FFE5E5] text-[#DC2626]' },
    { icon: PiggyBank, label: '小金库', page: 'bank', color: 'bg-[#FFF5CC] text-[#B87300]' },
    { icon: Radar, label: '天赋', page: 'talent', color: 'bg-[#F3E8FF] text-[#7E22CE]' },
    { icon: BookText, label: '周记', page: 'journal', color: 'bg-[#CCFBF1] text-[#0F766E]' },
  ];

  return (
    <div className="space-y-4">
      {/* Top bar: child info + grandTotal (手头 + 银行) */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <div className="w-11 h-11 rounded-2xl bg-white border-2 border-slate-200 shadow-[0_2px_0_0_rgba(226,232,240,0.95)] flex items-center justify-center text-2xl">
            {state.avatar}
          </div>
          <div>
            <div className="font-extrabold text-slate-800 flex items-center gap-1.5">
              <span>{state.childName}</span>
              <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFF3D6] text-[#D97706] border border-[#FDE68A]">
                <Flame size={12} className="fill-[#FF9600] text-[#FF9600]" />
                第 {dayNumber(state, today)} 天
              </span>
              <button
                onClick={() => navigate('profile')}
                className="inline-flex items-center gap-0.5 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#DFF5FF] text-[#0B6FA4] border border-[#9ADCFB]"
              >
                <Award size={11} /> {unlockedBadges}/{badges.length}
              </button>
            </div>
            <div className="text-xs text-slate-400">
              {guestMode ? '游客试玩模式 · 仅存本机' : `家庭码: ${state.familyCode}`}
            </div>
            {!cloud.ok && !guestMode && (
              <div className="text-[11px] text-amber-600 mt-0.5 font-medium">云端未同步 · 数据只存本机</div>
            )}
          </div>
        </div>
        <div className="text-right">
          <StarBadge amount={grandTotal} size="lg" />
          <div className="text-[11px] font-bold text-slate-400 mt-1">
            手头 {state.stars} · 银行 {bankTotal}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-1">
        <ScriptLevelBar compact />
        <a href="./guide/" className="text-[11px] font-bold text-sky-600 hover:underline">
          Parent Guide &amp; FAQ
        </a>
      </div>

      {guestMode && (
        <Card className="p-3 bg-gradient-to-r from-[#FFF8DB] to-[#FFFDF5] border-[#FDE68A] flex items-center justify-between gap-3">
          <div className="text-xs font-bold text-amber-900 leading-snug">
            {agentPlan.memory.todayTotal >= 3
              ? `🎉 星宝已经记住你的 ${state.stars} 颗星星啦！绑定家长邮箱，换手机/iPad 也不会丢`
              : '🌱 正在免注册体验（仅存本机）· 随时绑定家长邮箱保存进度'}
          </div>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('lsl:open-auth'))}
            className="shrink-0 px-3 py-1.5 rounded-xl bg-[#58CC02] border-b-2 border-[#46A302] text-white text-xs font-extrabold active:translate-y-[1px]"
          >
            绑定邮箱保存
          </button>
        </Card>
      )}

      {/* Duolingo-style mascot greeting banner -> 个人学习 Agent 核心面板 */}
      <Card className="p-3.5 bg-gradient-to-r from-[#E9F9DB] via-white to-[#E5F7FF] border-[#C5EFA0]">
        <div className="flex items-center gap-3">
          <MascotSVG
            mood={grid.allDone ? 'celebrate' : 'cheer'}
            size={78}
            className="animate-mascot-float shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
              <span className="text-xs font-extrabold text-[#3B8C00] inline-flex items-center gap-1">
                <Sparkles size={13} /> 星宝个人伴学 Agent
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowTour(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200 active:scale-95 transition-transform"
                  title="查看 30 秒新手引导"
                >
                  <HelpCircle size={12} /> 新手引导
                </button>
                <button
                  onClick={() => void speakText(agentPlan.voiceBriefing, { lang: 'zh' })}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-white text-[#118BC6] border border-[#9ADCFB] active:scale-95 transition-transform"
                  title="语音播报今日伴学计划"
                >
                  <Volume2 size={12} /> 听星宝安排
                </button>
                <span className="text-[11px] font-extrabold text-[#118BC6] bg-[#DDF4FF] px-2 py-0.5 rounded-full">
                  今日通关 {doneGridCount}/3
                </span>
              </div>
            </div>
            <div className="text-sm font-bold text-slate-700 leading-snug">{mascotTip}</div>
            {/* Agent 长期记忆状态胶囊 */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/90 text-emerald-700 border border-emerald-200">
                <Brain size={11} /> 已掌握 {agentPlan.memory.masteredCount} 题
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/90 text-amber-700 border border-amber-200">
                待巩固 {agentPlan.memory.wrongCount} 题
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/90 text-sky-700 border border-sky-200">
                今日已学 {agentPlan.memory.todayTotal} 题
              </span>
              {agentPlan.memory.eyeCareAlert && (
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                  <Eye size={11} /> 护眼提醒：达标即可休息
                </span>
              )}
            </div>
            <div className="mt-2">
              <ProgressBar value={doneGridCount} max={3} color="green" />
            </div>
          </div>
        </div>

        {/* 本周温和学习节奏 & 休息护盾（每周目标 ≥3 天，自动允许 2 天休息不断档） */}
        <div className="mt-3 pt-2.5 border-t border-emerald-200/70 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            {rhythm.days.map((d) => {
              const cls =
                d.status === 'active'
                  ? 'bg-[#58CC02] text-white border-[#46A302]'
                  : d.status === 'shield'
                    ? 'bg-[#E5F7FF] text-[#0E74A6] border-[#9ADCFB]'
                    : d.status === 'today'
                      ? 'bg-white text-slate-700 border-[#1CB0F6] ring-2 ring-[#DDF4FF]'
                      : 'bg-white/70 text-slate-400 border-slate-200';
              return (
                <span
                  key={d.date}
                  title={
                    d.status === 'active'
                      ? `周${d.label}：已打卡`
                      : d.status === 'shield'
                        ? `周${d.label}：温和休息护盾保护`
                        : d.status === 'today'
                          ? `今天（周${d.label}）`
                          : `周${d.label}`
                  }
                  className={`w-6 h-6 rounded-full border text-[11px] font-extrabold inline-flex items-center justify-center ${cls}`}
                >
                  {d.status === 'shield' ? '🛡' : d.label}
                </span>
              );
            })}
          </div>
          <div className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600">
            <ShieldCheck size={13} className="text-[#1CB0F6] shrink-0" />
            <span>
              本周 {rhythm.activeDaysThisWeek}/{WEEKLY_ACTIVE_GOAL} 天
              {rhythm.weeklyGoalReached ? '已达标' : ''} · 休息护盾余 {rhythm.shieldsRemaining} 枚
            </span>
          </div>
        </div>

        {/* Agent 今日动态 3 步任务流 */}
        <div className="mt-3 pt-2.5 border-t border-emerald-200/70 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {agentPlan.missions.map((m) => (
            <button
              key={m.step}
              onClick={() => navigate(m.targetPage)}
              className={`text-left rounded-xl px-2.5 py-2 border transition-all active:scale-[0.99] ${
                m.done
                  ? 'bg-white/60 border-slate-200 text-slate-400'
                  : 'bg-white border-emerald-200 hover:border-sky-300 shadow-[0_2px_0_0_rgba(203,213,225,0.45)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-0.5">
                <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                  m.done ? 'bg-slate-100 text-slate-400' : 'bg-[#E9F9DB] text-[#3B8C00]'
                }`}>
                  第{m.step}步 · {m.tag}
                </span>
                {m.done ? (
                  <Check size={13} className="text-emerald-500" />
                ) : (
                  <ArrowRight size={13} className="text-sky-500" />
                )}
              </div>
              <div className={`text-xs font-extrabold truncate ${m.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                {m.title}
              </div>
              <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{m.reason}</div>
            </button>
          ))}
        </div>
      </Card>

      {/* 今天的三格：强项打头（决定她今天来不来），弱项写清理由，自由格留出口 */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="font-extrabold text-slate-800">今天的三格闯关</span>
          <span className="text-xs font-bold text-slate-400">做完三格拿满每日奖励</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {/* ① 强项格 */}
          <button
            onClick={() => navigate(SUBJECT_PAGE[grid.strong.subject])}
            className={`rounded-2xl px-2 py-3 text-center transition-all active:translate-y-[2px] ${
              grid.strong.finished
                ? 'bg-slate-100 border-2 border-slate-200 text-slate-400'
                : 'bg-[#FF8FB1] text-white border-2 border-[#F06C95] border-b-4 border-b-[#DB527D] active:border-b-2'
            }`}
          >
            <div className="text-[10px] font-extrabold opacity-90 mb-0.5">① 拿手开局</div>
            <div className="text-sm font-black truncate">
              {grid.strong.finished && <Check size={13} className="inline mr-0.5" />}
              {SUBJECT_LABEL[grid.strong.subject]}
            </div>
            <div className="text-[11px] font-bold mt-1 opacity-95">
              {grid.strong.finished ? '完成' : `${grid.strong.count} 题`}
            </div>
            <div className="text-[11px] opacity-85">
              {grid.strong.finished
                ? `做了 ${grid.strong.done} 题`
                : `还差 ${Math.max(1, grid.strong.count - grid.strong.done)} 题`}
            </div>
          </button>

          {/* ② 弱项格 */}
          <button
            onClick={() => navigate(SUBJECT_PAGE[grid.weak.subject])}
            className={`rounded-2xl px-2 py-3 text-center transition-all active:translate-y-[2px] ${
              grid.weak.finished
                ? 'bg-slate-100 border-2 border-slate-200 text-slate-400'
                : 'bg-[#FFF8DB] border-2 border-[#FFD43B] border-b-4 border-b-[#F0B400] text-[#9A5B00] active:border-b-2'
            }`}
          >
            <div className="text-[10px] font-extrabold opacity-80 mb-0.5">② 精准巩固</div>
            <div className="text-sm font-black truncate">
              {grid.weak.finished && <Check size={13} className="inline mr-0.5" />}
              {SUBJECT_LABEL[grid.weak.subject]}
            </div>
            <div className="text-[11px] font-bold mt-1">
              {grid.weak.finished ? '完成' : `${grid.weak.count} 题`}
            </div>
            <div className="text-[11px] opacity-80">
              {grid.weak.finished
                ? `做了 ${grid.weak.done} 题`
                : grid.weak.accPct !== null
                  ? grid.weak.reason === 'low-acc'
                    ? `上次 ${grid.weak.accPct}%`
                    : `巩固 ${grid.weak.accPct}%`
                  : '先复习一遍'}
            </div>
          </button>

          {/* ③ 自由格 */}
          <button
            onClick={() => {
              if (grid.freeChosen) navigate(SUBJECT_PAGE[grid.freeChosen]);
              else setFreeOpen((v) => !v);
            }}
            className={`rounded-2xl px-2 py-3 text-center transition-all active:translate-y-[2px] ${
              grid.free?.finished
                ? 'bg-slate-100 border-2 border-slate-200 text-slate-400'
                : grid.freeChosen
                  ? 'bg-[#E5F7FF] border-2 border-[#64CCF9] border-b-4 border-b-[#1CB0F6] text-[#0E74A6] active:border-b-2'
                  : 'bg-white border-2 border-slate-200 border-b-4 border-b-slate-300 text-slate-700 active:border-b-2'
            }`}
          >
            <div className="text-[10px] font-extrabold opacity-75 mb-0.5">③ 自由自选</div>
            <div className="text-sm font-black truncate">
              {grid.free?.finished && <Check size={13} className="inline mr-0.5" />}
              {grid.freeChosen ? SUBJECT_LABEL[grid.freeChosen] : '你挑'}
            </div>
            <div className="text-[11px] font-bold mt-1">
              {grid.free?.finished
                ? '完成'
                : grid.free
                  ? `${grid.free.count} 题`
                  : `${grid.freeCandidates.length} 选 1`}
            </div>
            <div className="text-[11px] opacity-80">
              {grid.free?.finished ? `做了 ${grid.free.done} 题` : grid.freeChosen ? '点进去' : '自己决定'}
            </div>
          </button>
        </div>

        {/* 自由格：点一下弹出候选，孩子自己选 */}
        {freeOpen && !grid.freeChosen && (
          <div className="flex gap-2 mt-3">
            {grid.freeCandidates.map((s) => (
              <button
                key={s}
                onClick={() => chooseFree(s)}
                className="flex-1 py-2.5 rounded-2xl bg-[#E5F7FF] text-[#118BC6] text-sm font-extrabold border-2 border-[#84D8FF] border-b-4 border-b-[#1CB0F6] active:translate-y-[1px]"
              >
                做 {SUBJECT_LABEL[s]}
              </button>
            ))}
          </div>
        )}

        {grid.allDone && (
          <button
            onClick={() => setShowCelebration(true)}
            className="mt-3 w-full text-center text-sm font-extrabold text-[#3B8C00] bg-[#E9F9DB] hover:bg-[#DCF5C6] border border-[#B6EC8B] rounded-2xl py-2 tactile-press"
          >
            今天通关了 🎉 点这里再放一次礼花
          </button>
        )}
      </Card>

      {/* 想一想：每周 2 道开放题，没有标准答案，单价最高 */}
      <Card
        onClick={() => navigate('think')}
        className="p-3.5 bg-gradient-to-r from-[#FFF8E6] to-[#FFF1D6] border-2 border-[#FFD98A] border-b-4 border-b-[#FFC800] active:border-b-2 active:translate-y-[2px]"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFC800] text-[#7A4400] flex items-center justify-center shrink-0">
            <Lightbulb size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-black text-slate-800 text-sm">想一想 · 没有标准答案</div>
            <div className="text-[11px] font-bold text-[#B87300]">
              {thinkLeft > 0
                ? `本周还有 ${thinkLeft} 道，一道 ${THINKING_STAR_REWARD}⭐`
                : `本周两道都交了（已赚 ${thinkStars} / ${WEEKLY_THINKING_STAR_CAP}⭐），下周再来`}
            </div>
          </div>
          <div className="text-xs font-extrabold text-[#B87300] shrink-0">{thinkLeft > 0 ? '去想想 →' : '看看 →'}</div>
        </div>
      </Card>

      {/* Core 4 subjects: Duolingo chunky subject tiles */}
      <div className="grid grid-cols-4 gap-2.5">
        {coreSubjects.map((sub) => {
          const Icon = sub.icon;
          return (
            <button
              key={sub.page}
              onClick={() => navigate(sub.page)}
              className={`${sub.bg} ${sub.border} text-white rounded-2xl p-3 border-b-4 active:border-b-2 active:translate-y-[2px] flex flex-col items-center gap-1.5 transition-all shadow-sm`}
            >
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                <Icon size={22} />
              </div>
              <span className="text-xs font-extrabold whitespace-nowrap">{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* Pet display */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-b from-[#E8F8FF] via-[#F7FCFF] to-white p-4">
          <div className="flex items-center justify-center mb-2">
            <PetSVG pet={pet} size={200} />
          </div>
          <div className="text-center">
            <div className="font-extrabold text-lg text-slate-800">{pet.name}</div>
            <div className="text-xs font-medium text-slate-400 mb-1">
              {pet.breed === 'ragdoll' ? '布偶猫' : '英国短毛蓝猫'}
            </div>
            <div className="text-xs font-bold text-slate-500 mb-2">{getMoodLabel(pet)}</div>
            <div className="flex justify-center gap-1.5 flex-wrap">
              {getPetStatusTags(pet).map((tag, i) => (
                <StatusTag key={i} status={tag.status} text={tag.text} />
              ))}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 p-4">
          <ProgressBar value={100 - pet.hunger} label="饱足" color="yellow" />
          <ProgressBar value={100 - pet.thirst} label="水分" color="sky" />
          <ProgressBar value={pet.health} label="健康" color="green" />
          <ProgressBar value={pet.happiness} label="快乐" color="yellow" />
        </div>
        {/* Pet selector */}
        {state.pets.length > 1 && (
          <div className="flex justify-center gap-2 pb-4">
            {state.pets.map((p, i) => (
              <button
                key={p.id}
                onClick={() => setSelectedPet(i)}
                className={`px-4 py-1.5 rounded-full text-sm font-extrabold transition-all ${
                  selectedPet === i
                    ? 'bg-[#1CB0F6] text-white border-b-2 border-[#118BC6]'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Island life quick actions */}
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2.5">
        {islandActions.map((action) => {
          const Icon = action.icon;
          return (
            <Card key={action.page} onClick={() => navigate(action.page)} className="p-2.5 flex flex-col items-center gap-1.5">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${action.color}`}>
                <Icon size={20} />
              </div>
              <span className="text-xs font-bold text-slate-700">{action.label}</span>
            </Card>
          );
        })}
      </div>

      {/* Today's stats */}
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={18} className="text-[#58CC02]" />
          <span className="font-extrabold text-slate-800">今日学习战绩</span>
        </div>
        {(() => {
          const rec = state.answerRecords.find((r) => r.date === today);
          if (!rec) return <div className="text-sm font-medium text-slate-400">今天还没有答题哦，点上面三格开始热身吧！</div>;
          return (
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-[#E9F9DB] border border-[#B6EC8B] rounded-2xl py-2.5">
                <div className="text-lg font-black text-[#3B8C00]">{rec.correct}</div>
                <div className="text-xs font-bold text-slate-500">答对</div>
              </div>
              <div className="bg-[#FFE5E5] border border-[#FFB3B3] rounded-2xl py-2.5">
                <div className="text-lg font-black text-[#D63636]">{rec.wrong}</div>
                <div className="text-xs font-bold text-slate-500">答错</div>
              </div>
              <div className="bg-[#FFF5CC] border border-[#FFE066] rounded-2xl py-2.5">
                <div className="text-lg font-black text-[#B87300]">+{rec.starsEarned}</div>
                <div className="text-xs font-bold text-slate-500">得星</div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl py-2.5">
                <div className="text-lg font-black text-slate-600">-{rec.starsLost}</div>
                <div className="text-xs font-bold text-slate-500">扣星</div>
              </div>
            </div>
          );
        })()}
      </Card>

      <CelebrationOverlay
        open={showCelebration}
        childName={state.childName}
        activeDaysThisWeek={rhythm.activeDaysThisWeek}
        onClose={() => setShowCelebration(false)}
        onGoPet={() => {
          setShowCelebration(false);
          navigate('pethospital');
        }}
      />

      {showTour && (
        <OnboardingTour
          childName={state.childName}
          onFinish={(startFirst) => {
            try {
              localStorage.setItem(`lsl_onboarding_done_${state.familyCode}`, '1');
            } catch {
              // ignore storage error
            }
            setShowTour(false);
            if (startFirst && agentPlan.missions[0]) {
              navigate(agentPlan.missions[0].targetPage);
            }
          }}
        />
      )}
    </div>
  );
}
