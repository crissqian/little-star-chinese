import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { ScriptLevelBar } from '@/components/ScriptToggle';
import {
  addChildProfile,
  signInParent,
  signUpParent,
  GUEST_FAMILY_CODE,
  type ChildProfile,
} from '@/lib/syncEngine';
import { getRefParam, trackEvent } from '@/lib/analytics';
import { recordCoppaConsent } from '@/lib/coppa';
import { useHeritagePrefs } from '@/lib/heritagePrefs';
import {
  Mail,
  Lock,
  Sparkles,
  UserPlus,
  Play,
  ShieldCheck,
  BookOpen,
  Clock,
  PiggyBank,
  Globe,
  ExternalLink,
} from 'lucide-react';

interface AuthEntryProps {
  initialCode?: string;
  defaultMode?: 'login' | 'signup';
  onEnterFamilyCode: (code: string) => void;
}

const HOW_FOUND_EN = [
  'ChatGPT / AI Search',
  'Google Search',
  'Reddit',
  'Xiaohongshu (Overseas)',
  'Parent Group / Friend',
  'Other',
];

const HOW_FOUND_ZH = [
  'ChatGPT / AI 推荐',
  'Google 搜索',
  'Reddit 社区',
  '小红书（海外）',
  '家长群 / 朋友推荐',
  '其他',
];

export function AuthEntry({ defaultMode = 'login', onEnterFamilyCode }: AuthEntryProps) {
  const { parentLocale, setParentLocale, scriptVariant } = useHeritagePrefs();
  const isEn = parentLocale === 'en';
  const [mode, setMode] = useState<'login' | 'signup'>(defaultMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [childName, setChildName] = useState('Little Star');
  const [howFound, setHowFound] = useState('');
  const [coppaAccepted, setCoppaAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [childrenToPick, setChildrenToPick] = useState<ChildProfile[] | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || password.length < 6) {
      setError(
        isEn
          ? 'Please enter a valid parent email and a password of at least 6 characters.'
          : '请输入有效家长邮箱和至少 6 位密码',
      );
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    const res = await signInParent(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || (isEn ? 'Sign in failed. Check email or password.' : '登录失败，请检查邮箱或密码'));
      return;
    }
    const list = res.children || [];
    if (list.length === 1) {
      onEnterFamilyCode(list[0].family_code);
      return;
    }
    if (list.length > 1) {
      setChildrenToPick(list);
      return;
    }
    const created = await addChildProfile(childName, 'Starter L0-1');
    if (created.ok && created.familyCode) {
      onEnterFamilyCode(created.familyCode);
    } else {
      setError(created.error || (isEn ? 'Could not initialize child profile.' : '初始化孩子档案失败'));
    }
  };

  const handleSignup = async () => {
    if (!email.trim() || password.length < 6) {
      setError(
        isEn
          ? 'Please enter a valid parent email and a password of at least 6 characters.'
          : '请输入有效家长邮箱和至少 6 位密码',
      );
      return;
    }
    if (!coppaAccepted) {
      setError(
        isEn
          ? 'Please confirm you are a parent/guardian (18+) and accept the COPPA Privacy Policy.'
          : '请先勾选确认您已满 18 岁并同意 COPPA 儿童隐私政策。',
      );
      return;
    }
    setLoading(true);
    setError('');
    setInfo('');
    const res = await signUpParent(email, password, childName, 'Starter L0-1');
    setLoading(false);
    if (!res.ok) {
      setError(res.error || (isEn ? 'Sign up failed.' : '注册失败'));
      return;
    }
    recordCoppaConsent();
    if (res.needEmailConfirm) {
      setInfo(
        isEn
          ? 'Account created! Please check your email to confirm, then sign in to launch your family island.'
          : res.error || '注册成功！请前往邮箱确认后登录。',
      );
      setMode('login');
      return;
    }
    if (res.familyCode) {
      void trackEvent(res.familyCode, 'signup', {
        ref: getRefParam() || 'direct',
        how_found: howFound || 'unspecified',
        locale: parentLocale,
        script: scriptVariant,
      });
      onEnterFamilyCode(res.familyCode);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#DFF5FF] via-[#F7FCFF] to-[#EEFCE2] py-6 px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-12 -left-12 w-56 h-56 rounded-full bg-[#FFC800]/15 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-12 w-64 h-64 rounded-full bg-[#58CC02]/15 blur-2xl" />

      <div className="max-w-4xl mx-auto relative z-10 space-y-6">
        {/* Top bar: Language + Script + Guide/Privacy links */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setParentLocale(isEn ? 'zh' : 'en')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-extrabold text-slate-700 hover:border-sky-300 shadow-sm"
            >
              <Globe size={14} className="text-sky-500" />
              {isEn ? 'Parent UI: EN → 中文' : '家长界面：中文 → EN'}
            </button>
            <ScriptLevelBar compact />
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-slate-600">
            <a href="./guide/" className="hover:text-sky-600 inline-flex items-center gap-1">
              {isEn ? 'Parent Guide & FAQ' : '家长指南与问答'}
              <ExternalLink size={12} />
            </a>
            <a href="./privacy.html" className="hover:text-sky-600">
              {isEn ? 'COPPA Privacy' : '儿童隐私政策'}
            </a>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left column: Zero-friction Overseas GEO Hero & Value Prop */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-3">
              <MascotSVG mood="welcome" size={88} className="animate-mascot-float shrink-0" />
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-700 bg-emerald-100/90 px-2.5 py-0.5 rounded-full mb-1">
                  <ShieldCheck size={12} />
                  {isEn ? 'Zero Ads · COPPA-Ready · Built by a Mom' : '零广告 · COPPA 合规 · 二年级妈妈制作'}
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                  {isEn
                    ? 'Little Star Chinese'
                    : scriptVariant === 'traditional'
                      ? '小星星中文學習島'
                      : '小星星中文学习岛'}
                </h1>
                <p className="text-sm font-bold text-sky-700 mt-0.5">
                  {isEn
                    ? '20-Minute Self-Paced Mandarin Reading & Habit Island for Overseas Heritage Kids (Ages 5–10)'
                    : '面向海外 5–10 岁华裔家庭的 20 分钟自主中文阅读与习惯岛'}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed bg-white/80 rounded-2xl p-4 border border-slate-200/80">
              {isEn
                ? 'Built for kids who understand spoken Mandarin at home but resist reading Chinese characters. Tap-each-sentence reading prevents skipping, spaced mastery remembers missed characters across days, and a 20-minute eye-care timer keeps screen time healthy—without nagging parents or $150/yr subscriptions.'
                : '专为“听得懂中文但抗拒认字和阅读”的海外华裔娃设计：启蒙 L0–1 平滑起步，逐句点读解锁防跳读、跨天记忆错题不重复刷、到点 20 分钟护眼提醒，搭配养猫小金库（5% 定期利息）培养每天自主读中文的好习惯。'}
            </p>

            {/* Primary Zero-Friction Demo CTA */}
            <button
              onClick={() => onEnterFamilyCode(GUEST_FAMILY_CODE)}
              className="w-full py-4 px-5 rounded-2xl bg-[#58CC02] hover:bg-[#4EB802] border-b-4 border-[#46A302] text-white font-black text-base flex items-center justify-center gap-2 shadow-md active:translate-y-[1px] transition-all"
            >
              <Play size={18} className="fill-white" />
              {isEn
                ? 'Try Interactive Demo Free — No Sign-Up Required'
                : '免注册直接免费试玩（60 秒体验启蒙点读与养猫银行）'}
            </button>

            <div className="grid sm:grid-cols-3 gap-2.5">
              <div className="bg-white rounded-2xl p-3 border border-slate-200/90 space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-xs text-emerald-700">
                  <BookOpen size={14} />
                  {isEn ? 'Anti-Skip Reading' : '逐句点读防跳读'}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {isEn
                    ? 'Kids tap every sentence aloud in Simplified or Traditional Chinese before unlocking quiz questions.'
                    : '支持简体/繁體一键切换，逐句点读完才解锁问答，告别乱蒙。'}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-3 border border-slate-200/90 space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-xs text-sky-700">
                  <Clock size={14} />
                  {isEn ? '20-Min Eye-Care Cap' : '20 分钟护眼节律'}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {isEn
                    ? 'Built-in 20-20-20 break modal + gentle weekly rest shields so kids stay consistent without screen addiction.'
                    : '内置 20-20-20 护眼弹窗与每周 2 天温和休息护盾，不刷题不伤眼。'}
                </p>
              </div>
              <div className="bg-white rounded-2xl p-3 border border-slate-200/90 space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-xs text-amber-700">
                  <PiggyBank size={14} />
                  {isEn ? 'Virtual Pet & 5% Bank' : '养猫 + 5% 星币银行'}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {isEn
                    ? 'Earn stars from reading, save for 5% 30-day interest, care for virtual cats, and redeem family rewards.'
                    : '学中文赚星星，活期/30 天定期 5% 利息 + 养猫 + 兑换家长奖励。'}
                </p>
              </div>
            </div>

            <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1 px-1">
              <span>✓ {isEn ? 'Free forever on 1 device' : '单设备启蒙版永久免费'}</span>
              <span>✓ {isEn ? '$29 one-time Family Pass (3 kids, no auto-renewal)' : '$29 美元一次性家庭买断（3 孩云同步，无自动续费）'}</span>
              <span>✓ {isEn ? '30-day refund guarantee' : '30 天无理由退款'}</span>
            </div>
          </div>

          {/* Right column: Parent Cloud Sync Login / Signup */}
          <div className="lg:col-span-5">
            {childrenToPick ? (
              <Card className="p-6 space-y-3">
                <div className="text-center font-extrabold text-slate-700">
                  {isEn ? 'Choose Child Profile' : '选择要进入的孩子档案'}
                </div>
                {childrenToPick.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => onEnterFamilyCode(c.family_code)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border-2 border-slate-200 hover:border-[#1CB0F6] hover:bg-sky-50 transition-all text-left"
                  >
                    <div>
                      <div className="font-extrabold text-slate-800">{c.child_name}</div>
                      <div className="text-xs text-slate-400">
                        {c.grade} · {c.family_code}
                      </div>
                    </div>
                    <span className="text-sm font-bold text-[#1CB0F6]">{isEn ? 'Open →' : '进入 →'}</span>
                  </button>
                ))}
              </Card>
            ) : (
              <Card className="p-5 space-y-4">
                <div className="text-center">
                  <div className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                    {isEn ? 'Parent Cloud Sync (Optional)' : '家长云端同步（选填）'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-2xl text-xs font-extrabold">
                  <button
                    onClick={() => { setMode('login'); setError(''); }}
                    className={`py-2 rounded-xl transition-all ${mode === 'login' ? 'bg-white text-[#1CB0F6] shadow-sm' : 'text-slate-500'}`}
                  >
                    {isEn ? 'Parent Sign In' : '家长登录'}
                  </button>
                  <button
                    onClick={() => { setMode('signup'); setError(''); }}
                    className={`py-2 rounded-xl transition-all ${mode === 'signup' ? 'bg-white text-[#58CC02] shadow-sm' : 'text-slate-500'}`}
                  >
                    {isEn ? 'Create Family' : '新家庭注册'}
                  </button>
                </div>

                {info && (
                  <div className="text-xs font-bold text-emerald-700 bg-emerald-50 border-2 border-emerald-200 rounded-xl p-2.5">
                    {info}
                  </div>
                )}

                <div className="space-y-3">
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isEn ? 'Parent email (for multi-device sync)' : '家长邮箱（用于跨设备同步与数据隔离）'}
                      className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1CB0F6] focus:outline-none pl-10 pr-3 py-2.5 text-sm font-semibold"
                    />
                  </div>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isEn ? 'Password (min 6 characters)' : '密码（至少 6 位）'}
                      onKeyDown={(e) => { if (e.key === 'Enter') void (mode === 'login' ? handleLogin() : handleSignup()); }}
                      className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#1CB0F6] focus:outline-none pl-10 pr-3 py-2.5 text-sm font-semibold"
                    />
                  </div>

                  {mode === 'signup' && (
                    <>
                      <div className="relative">
                        <UserPlus size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={childName}
                          onChange={(e) => setChildName(e.target.value)}
                          placeholder={isEn ? 'Child nickname (no real name needed)' : '孩子昵称（无需真实姓名）'}
                          className="w-full rounded-2xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#58CC02] focus:outline-none pl-10 pr-3 py-2.5 text-sm font-semibold"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-slate-500 px-1">
                          {isEn ? 'How did you find us? (Optional)' : '从哪知道小星星？（选填）'}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(isEn ? HOW_FOUND_EN : HOW_FOUND_ZH).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setHowFound(howFound === opt ? '' : opt)}
                              className={`text-[11px] font-bold px-2.5 py-1 rounded-full border transition-colors ${
                                howFound === opt
                                  ? 'bg-[#E9F9DB] text-[#3B8C00] border-[#58CC02]'
                                  : 'bg-slate-50 text-slate-500 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="flex items-start gap-2 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={coppaAccepted}
                          onChange={(e) => setCoppaAccepted(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="leading-relaxed">
                          {isEn ? (
                            <>
                              I confirm I am 18+ and consent as a parent/guardian to create a child profile under the{' '}
                              <a href="./privacy.html" target="_blank" rel="noreferrer" className="text-sky-600 underline font-bold">
                                COPPA Privacy Policy
                              </a>{' '}
                              &amp;{' '}
                              <a href="./terms.html" target="_blank" rel="noreferrer" className="text-sky-600 underline font-bold">
                                Terms
                              </a>
                              .
                            </>
                          ) : (
                            <>
                              我确认已满 18 周岁，作为监护人同意按{' '}
                              <a href="./privacy.html" target="_blank" rel="noreferrer" className="text-sky-600 underline font-bold">
                                COPPA 隐私政策
                              </a>{' '}
                              与{' '}
                              <a href="./terms.html" target="_blank" rel="noreferrer" className="text-sky-600 underline font-bold">
                                服务条款
                              </a>{' '}
                              创建孩子学习档案。
                            </>
                          )}
                        </span>
                      </label>
                    </>
                  )}

                  {error && (
                    <div className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-2 text-center">
                      {error}
                    </div>
                  )}

                  <Button
                    className="w-full"
                    variant={mode === 'signup' ? 'success' : 'primary'}
                    size="lg"
                    disabled={loading}
                    onClick={() => void (mode === 'login' ? handleLogin() : handleSignup())}
                  >
                    <Sparkles size={16} className="mr-1.5 inline" />
                    {loading
                      ? isEn ? 'Working...' : '处理中...'
                      : mode === 'login'
                        ? isEn ? 'Sign In & Sync Progress' : '登录并同步孩子进度'
                        : isEn ? 'Create Family Island' : '注册并创建专属学习岛'}
                  </Button>

                  <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                    {isEn
                      ? 'Isolated parent data · Up to 3 kids · Zero ads · One-click delete anytime'
                      : '家长账号数据完全隔离 · 最多 3 个孩子 · 零广告 · 支持随时一键删除'}
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
