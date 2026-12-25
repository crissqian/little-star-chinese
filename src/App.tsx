import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useAppState } from '@/lib/useAppState';
import { getStoredFamilyCode, setStoredFamilyCode, hasConflict, clearConflict, getInitError } from '@/lib/syncEngine';
import { captureRefParam } from '@/lib/analytics';
import { isValidFamilyCode } from '@/lib/supabaseClient';
import { AuthEntry } from '@/components/AuthEntry';
import { HomePage } from '@/pages/HomePage';

const LiteracyPage = lazy(() => import('@/pages/LiteracyPage').then((m) => ({ default: m.LiteracyPage })));
const ReadingPage = lazy(() => import('@/pages/ReadingPage').then((m) => ({ default: m.ReadingPage })));
const EnglishPage = lazy(() => import('@/pages/EnglishPage').then((m) => ({ default: m.EnglishPage })));
const ShopPage = lazy(() => import('@/pages/ShopPage').then((m) => ({ default: m.ShopPage })));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const GardenPage = lazy(() => import('@/pages/GardenPage').then((m) => ({ default: m.GardenPage })));
const PetHospitalPage = lazy(() => import('@/pages/PetHospitalPage').then((m) => ({ default: m.PetHospitalPage })));
const RewardsPage = lazy(() => import('@/pages/RewardsPage').then((m) => ({ default: m.RewardsPage })));
const BankPage = lazy(() => import('@/pages/BankPage').then((m) => ({ default: m.BankPage })));
const TalentPage = lazy(() => import('@/pages/TalentPage').then((m) => ({ default: m.TalentPage })));
const JournalPage = lazy(() => import('@/pages/JournalPage').then((m) => ({ default: m.JournalPage })));
const MathPage = lazy(() => import('@/pages/MathPage').then((m) => ({ default: m.MathPage })));
const ParentPage = lazy(() => import('@/pages/ParentPage').then((m) => ({ default: m.ParentPage })));
const ThinkingPage = lazy(() => import('@/pages/ThinkingPage').then((m) => ({ default: m.ThinkingPage })));

const PageFallback = () => (
  <div className="py-16 text-center text-sm font-bold text-slate-400">正在打开模块…</div>
);
import { Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { Home, BookOpen, BookText, Languages, ShoppingBag, User, Flower2, PawPrint, Gift, PiggyBank, Radar, Calculator, AlertCircle, X, Eye } from 'lucide-react';

type Page =
  | 'home' | 'literacy' | 'reading' | 'english' | 'math' | 'shop' | 'profile'
  | 'garden' | 'pethospital' | 'rewards' | 'bank' | 'talent' | 'journal'
  | 'parent' | 'think';

const navItems: { id: Page; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'literacy', label: '识字', icon: BookOpen },
  { id: 'reading', label: '阅读', icon: BookText },
  { id: 'english', label: '英语', icon: Languages },
  { id: 'math', label: '数学', icon: Calculator },
  { id: 'garden', label: '花园', icon: Flower2 },
  { id: 'pethospital', label: '宠物', icon: PawPrint },
  { id: 'shop', label: '商城', icon: ShoppingBag },
  { id: 'rewards', label: '奖励', icon: Gift },
  { id: 'bank', label: '金库', icon: PiggyBank },
  { id: 'talent', label: '天赋', icon: Radar },
  { id: 'journal', label: '演播厅', icon: BookText },
  { id: 'profile', label: '我的', icon: User },
];

export default function App() {
  const [state, , loading, reinit] = useAppState();
  const [page, setPage] = useState<Page>('home');
  const [parentMode, setParentMode] = useState(false);
  const [needFamilyCode, setNeedFamilyCode] = useState(false);
  const [authDefaultMode, setAuthDefaultMode] = useState<'login' | 'signup'>('login');
  const [codeInput, setCodeInput] = useState('');
  const [, setCodeError] = useState('');
  const [conflictVisible, setConflictVisible] = useState(false);
  const [eyeCareModal, setEyeCareModal] = useState(false);
  const activeSecondsRef = useRef(0);

  // 20 分钟连续活跃护眼提醒（20-20-20 护眼门槛，仅在孩子端页面可见时计时）
  useEffect(() => {
    if (loading || !state || needFamilyCode || parentMode || eyeCareModal) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        activeSecondsRef.current += 1;
        if (activeSecondsRef.current >= 20 * 60) {
          setEyeCareModal(true);
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loading, state, needFamilyCode, parentMode, eyeCareModal]);

  useEffect(() => {
    captureRefParam();
    const code = getStoredFamilyCode();
    if (!code || !isValidFamilyCode(code)) {
      setNeedFamilyCode(true);
      setCodeInput(code || '');
    }
    const onOpenAuth = () => {
      setAuthDefaultMode('signup');
      setNeedFamilyCode(true);
    };
    window.addEventListener('lsl:open-auth', onOpenAuth);
    return () => window.removeEventListener('lsl:open-auth', onOpenAuth);
  }, []);

  // Conflict banner
  useEffect(() => {
    if (hasConflict()) {
      setConflictVisible(true);
    }
  }, [state]);

  const handleEnterCode = (code: string) => {
    setCodeError('');
    setStoredFamilyCode(code);
    setNeedFamilyCode(false);
    reinit();
  };

  const storedCode = getStoredFamilyCode();
  const hasValidStoredCode = isValidFamilyCode(storedCode);

  if (needFamilyCode || (!hasValidStoredCode && !loading)) {
    return (
      <AuthEntry
        initialCode={codeInput}
        defaultMode={authDefaultMode}
        onEnterFamilyCode={handleEnterCode}
      />
    );
  }

  if (loading || !state) {
    const err = getInitError();
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#E8F8FF] via-white to-[#F3FCE8] flex items-center justify-center p-4">
        <div className="text-center">
          {err ? (
            <>
              <div className="text-5xl mb-3">⚠️</div>
              <div className="text-slate-700 font-extrabold mb-2">加载出错</div>
              <div className="text-sm text-rose-500 bg-rose-50 border-2 border-rose-200 rounded-2xl px-4 py-2 max-w-xs">{err}</div>
              <Button
                className="mt-4"
                variant="secondary"
                onClick={() => {
                  localStorage.removeItem('star_island_family_code');
                  localStorage.removeItem('star_island_state');
                  window.location.reload();
                }}
              >
                重新输入家庭码
              </Button>
            </>
          ) : (
            <>
              <MascotSVG mood="think" size={124} className="animate-mascot-float mx-auto mb-2" />
              <div className="text-slate-600 font-extrabold text-base">星宝正在准备今天的题目...</div>
              <div className="text-xs text-slate-400 mt-1">小星星学习岛加载中</div>
            </>
          )}
        </div>
      </div>
    );
  }

  // Parent mode
  if (parentMode) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto p-4 pb-8">
          <Suspense fallback={<PageFallback />}>
            <ParentPage state={state} onExit={() => { setParentMode(false); setPage('home'); }} />
          </Suspense>
        </div>
      </div>
    );
  }

  const renderPage = () => {
    switch (page) {
      case 'home': return <HomePage state={state} navigate={(p) => setPage(p as Page)} />;
      case 'literacy': return <LiteracyPage state={state} />;
      case 'reading': return <ReadingPage state={state} />;
      case 'english': return <EnglishPage state={state} familyCode={getStoredFamilyCode()} />;
      case 'math': return <MathPage state={state} />;
      case 'shop': return <ShopPage state={state} />;
      case 'garden': return <GardenPage state={state} />;
      case 'pethospital': return <PetHospitalPage state={state} />;
      case 'rewards': return <RewardsPage state={state} />;
      case 'bank': return <BankPage state={state} />;
      case 'talent': return <TalentPage state={state} />;
      case 'journal': return <JournalPage state={state} />;
      case 'think': return <ThinkingPage state={state} />;
      case 'profile':
        return (
          <ProfilePage
            state={state}
            onParentMode={() => setParentMode(true)}
            onSwitchFamily={() => {
              localStorage.removeItem('star_island_family_code');
              localStorage.removeItem('star_island_state');
              window.location.reload();
            }}
          />
        );
      default: return <HomePage state={state} navigate={(p) => setPage(p as Page)} />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EFF9FF] via-[#FAFDFF] to-[#F4FCEC]">
      {/* Conflict banner */}
      {conflictVisible && (
        <div className="bg-amber-50 border-b-2 border-amber-200 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-700">
            <AlertCircle size={16} />
            云端有更新的数据，已自动同步为最新版本
          </div>
          <button
            onClick={() => { clearConflict(); setConflictVisible(false); }}
            className="text-amber-400 hover:text-amber-600"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Pad layout: dual column on >= 820px */}
      <div className="lg:flex lg:max-w-6xl lg:mx-auto lg:gap-0">
        {/* Left column (nav) on pad */}
        <div className="hidden lg:block lg:w-64 lg:min-h-screen lg:bg-white lg:border-r-2 lg:border-slate-100 lg:p-4 lg:sticky lg:top-0">
          <div className="flex items-center gap-2.5 mb-5 px-2 py-1">
            <MascotSVG mood="happy" size={40} />
            <div>
              <div className="font-extrabold text-slate-800 leading-tight">小星星学习岛</div>
              <div className="text-[11px] font-bold text-[#58CC02]">二年级探险营</div>
            </div>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setPage(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                    active
                      ? 'bg-[#DDF4FF] text-[#118BC6] border-2 border-[#84D8FF]'
                      : 'text-slate-600 border-2 border-transparent hover:bg-slate-100'
                  }`}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Main content */}
        <div className="flex-1 lg:p-6 pb-24 lg:pb-6">
          <div className="max-w-2xl mx-auto p-4 lg:p-0 space-y-4">
            <Suspense fallback={<PageFallback />}>
              {renderPage()}
            </Suspense>
          </div>
        </div>
      </div>

      {/* 20 分钟护眼提醒全局弹窗 */}
      {eyeCareModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop pb-safe">
          <div className="w-full max-w-sm rounded-3xl bg-white border-2 border-emerald-200 shadow-2xl p-6 text-center space-y-4 animate-modal-spring">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Eye size={28} />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black text-slate-800">护眼休息时间到啦</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                已经连续学习 20 分钟了，先看看远处绿色植物 20 秒、眨眨眼睛喝口水，休息一下再回来吧！
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  activeSecondsRef.current = 15 * 60;
                  setEyeCareModal(false);
                }}
              >
                再学 5 分钟
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  activeSecondsRef.current = 0;
                  setEyeCareModal(false);
                  setPage('home');
                }}
              >
                去休息一下
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom nav (mobile) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t-2 border-slate-100 z-40 pb-safe">
        <div className="grid grid-cols-6 gap-0.5 px-1 py-1 max-w-2xl mx-auto">
          {navItems.slice(0, 6).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl tactile-press ${
                  page === item.id ? 'text-[#1CB0F6] bg-[#EFF9FF]' : 'text-slate-400'
                }`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-6 gap-0.5 px-1 pb-1 max-w-2xl mx-auto">
          {navItems.slice(6).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1.5 rounded-xl tactile-press ${
                  page === item.id ? 'text-[#1CB0F6] bg-[#EFF9FF]' : 'text-slate-400'
                }`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
