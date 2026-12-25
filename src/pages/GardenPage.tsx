import { useState, useEffect, useCallback } from 'react';
import type { AppState } from '@/types';
import { Card, StarBadge } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { SEEDS, getSeedById, seedGrowMs, seedProfit, growText } from '@/lib/seeds';
import { updateState } from '@/lib/syncEngine';
import { grantSideIncome, sideQuotaLeft } from '@/lib/sideIncome';
import { SEED_MIN_GROW_HOURS, WEEKLY_SIDE_STAR_CAP } from '@/lib/economy';
import { Flower2, Sprout, Sparkles } from 'lucide-react';
import { weekLabel } from '@/lib/defaultState';

interface GardenPageProps {
  state: AppState;
}

export function GardenPage({ state }: GardenPageProps) {
  const [selectedSeed, setSelectedSeed] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [, setTick] = useState(0);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  // Refresh growth progress every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  const getProgress = useCallback((plot: AppState['garden']['plots'][0]): number => {
    if (!plot.seedId || !plot.plantedAt) return 0;
    const seed = getSeedById(plot.seedId);
    if (!seed) return 0;
    // 用 seedGrowMs 而不是 growMin * 60000：这样 12 小时的硬下限
    // 在任何地方都生效，改种子表也不会绕过它。
    return Math.min(1, (Date.now() - plot.plantedAt) / seedGrowMs(seed));
  }, []);

  const handlePlotClick = (index: number) => {
    const plot = state.garden.plots[index];
    if (!plot) return;

    if (!plot.seedId) {
      // Empty plot — plant selected seed
      if (!selectedSeed) {
        showToast('先选一个种子吧');
        return;
      }
      const seed = getSeedById(selectedSeed);
      if (!seed) return;
      if (state.stars < seed.cost) {
        showToast('星星不够啦');
        return;
      }
      updateState((s) => {
        s.stars -= seed.cost;
        s.garden.plots[index] = { seedId: selectedSeed, plantedAt: Date.now() };
      });
      setSelectedSeed(null);
      if (sideQuotaLeft(state) <= 0) {
        showToast(`种下了${seed.name}！不过这周副业星赚满了，收成会等到下周`);
      } else {
        showToast(`种下了${seed.name}！`);
      }
    } else {
      // Occupied plot — harvest if ready
      const progress = getProgress(plot);
      if (progress >= 1) {
        const seed = getSeedById(plot.seedId!);
        if (!seed) return;
        let got = 0;
        updateState((s) => {
          // 先把地清空，再发星：这样即使发星被额度卡掉，
          // 也不会出现「地还占着、星星也没到」的中间态。
          s.garden.plots[index] = { seedId: null, plantedAt: null };
          got = grantSideIncome(s, 'garden', seed.reward, `收获${seed.name}`);
        });
        if (got > 0) {
          showToast(`收获${seed.name}！+${got}⭐`);
        } else {
          showToast(`收获${seed.name}！这周的副业星星已经赚满，下周再来`);
        }
      }
    }
  };

  const plots = state.garden.plots;

  return (
    <div className="space-y-4">
      <PageBanner
        title="星星花园"
        subtitle="播种耐心 · 定时收获副业星星"
        theme="emerald"
        mood="happy"
        icon={<Flower2 size={15} />}
        right={<StarBadge amount={state.stars} size="lg" />}
      />

      {/* 6 garden plots: 2 rows x 3 cols */}
      <Card className="p-4">
        <div className="bg-gradient-to-b from-green-50 to-amber-50 rounded-xl p-3">
          <div className="grid grid-cols-3 gap-3">
            {plots.map((plot, i) => {
              const progress = getProgress(plot);
              const seed = plot.seedId ? getSeedById(plot.seedId) : null;
              const isReady = progress >= 1;

              let scale = 1;
              let opacity = 1;
              if (seed) {
                if (progress < 0.4) {
                  scale = 0.55;
                  opacity = 0.6;
                } else if (progress < 0.8) {
                  scale = 0.8;
                  opacity = 0.85;
                }
              }

              return (
                <button
                  key={i}
                  onClick={() => handlePlotClick(i)}
                  className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center relative transition-all ${
                    !plot.seedId
                      ? 'border-dashed border-[#86EFAC] bg-white/60 hover:bg-white/90'
                      : isReady
                        ? 'border-solid border-[#FFC800] border-b-4 bg-[#FFFDF0] shadow-sm active:translate-y-[1px]'
                        : 'border-solid border-[#B6EC8B] border-b-4 bg-white/85'
                  }`}
                >
                  {!plot.seedId ? (
                    <Sprout className="text-gray-300" size={28} />
                  ) : seed ? (
                    <>
                      <img
                        src={seed.img}
                        alt={seed.name}
                        loading="lazy"
                        className="object-contain"
                        style={{
                          width: '64px',
                          height: '64px',
                          transform: `scale(${scale})`,
                          opacity,
                          transition: 'all 0.3s ease',
                        }}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        {isReady ? '成熟' : `${Math.round(progress * 100)}%`}
                      </div>
                      {isReady && (
                        <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 text-white text-[10px] font-bold flex items-center justify-center shadow">
                          ★
                        </div>
                      )}
                    </>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-3 text-xs text-gray-400 text-center leading-relaxed">
          选种子，点空格种下；成熟后点击收获星星！<br />
          最短要 {SEED_MIN_GROW_HOURS} 小时才成熟，一天只能收一茬。<br />
          花园、周记、利息加起来，一周最多 {WEEKLY_SIDE_STAR_CAP} 颗。
        </div>
      </Card>

      {/* Seed bags — horizontal scroll */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-bold text-gray-700">种子袋</span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
          {SEEDS.map((seed) => {
            const canAfford = state.stars >= seed.cost;
            const isSelected = selectedSeed === seed.id;
            return (
              <button
                key={seed.id}
                onClick={() => setSelectedSeed(isSelected ? null : seed.id)}
                className={`shrink-0 w-24 rounded-2xl border-2 p-2 transition-all ${
                  isSelected
                    ? 'border-green-400 bg-green-50 scale-105'
                    : canAfford
                    ? 'border-gray-200 bg-white'
                    : 'border-gray-200 bg-gray-50 opacity-60'
                }`}
              >
                <div className="flex items-center justify-center h-16">
                  <img
                    src={seed.img}
                    alt={seed.name}
                    width={64}
                    height={64}
                    loading="lazy"
                    className="w-16 h-16 object-contain"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
                <div className="text-xs font-medium text-gray-700 text-center mt-1">{seed.name}</div>
                <div className="flex items-center justify-center gap-0.5 mt-0.5">
                  <StarBadge amount={seed.cost} size="sm" />
                </div>
                <div className="text-[10px] text-center mt-0.5 text-emerald-600">
                  +{seedProfit(seed)} · {growText(seed)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 每周小小设计师 · 审美灵感任务 */}
      <WeeklyAestheticDesignCard state={state} showToast={showToast} />

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-xl text-sm z-40">
          {toast}
        </div>
      )}
    </div>
  );
}

const AESTHETIC_THEMES = [
  { title: '春天野餐配色角', prompt: '在花园选 2–3 种颜色搭配的小植物，说说你为什么觉得它们放在一起好看？' },
  { title: '对称小花坛', prompt: '试着用对称的方式摆一排花朵或果树，说说「对称」给你什么感觉？' },
  { title: '暖色系阳光角', prompt: '挑出向日葵、番茄等暖暖的颜色种在一起，写一句你给这个角落起的名字和灵感！' },
  { title: '留白呼吸小花园', prompt: '不用把每块地都种满，故意留出几块空地当「小草坪」，看看这样是不是更清爽？写下你的感受！' },
  { title: '雨后清晨色系', prompt: '想象一场小雨刚停，花园里绿叶配亮黄花朵是什么样子？写一句画面感满满的描述！' },
  { title: '给小猫选一束礼物花', prompt: '如果要从花园挑一株植物送给团团和蓝蓝，你会挑哪一种，搭配什么颜色的花盆？' },
];

function WeeklyAestheticDesignCard({ state, showToast }: { state: AppState; showToast: (msg: string) => void }) {
  const wk = weekLabel();
  const wkNum = Number((/W(\d+)/.exec(wk)?.[1]) ?? 0);
  const theme = AESTHETIC_THEMES[wkNum % AESTHETIC_THEMES.length];
  const storageKey = `star_island_garden_design_${wk}`;
  const savedIdea = state.gardenDesignLog?.[wk] || localStorage.getItem(storageKey) || '';
  const [draft, setDraft] = useState('');

  const handleSubmit = () => {
    const clean = draft.replace(/\s/g, '');
    if (clean.length < 6) {
      showToast('至少写 6 个字说说你的配色或设计灵感哦');
      return;
    }
    const text = draft.trim();
    localStorage.setItem(storageKey, text);
    let got = 0;
    updateState((s) => {
      s.gardenDesignLog = { ...(s.gardenDesignLog ?? {}), [wk]: text };
      got = grantSideIncome(s, 'garden', 6, `小小设计师：${theme.title}`);
    });
    if (got > 0) {
      showToast(`审美灵感已记录！+${got}⭐`);
    } else if (sideQuotaLeft(state) <= 0) {
      showToast('设计灵感已记录！（本周副业星已满）');
    } else {
      showToast('设计灵感已记录！');
    }
  };

  return (
    <Card className="p-4 bg-gradient-to-br from-rose-50 via-amber-50 to-emerald-50 border-amber-200 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
          <Sparkles size={12} /> 本周小小设计师 · 审美灵感
        </span>
        <span className="text-[11px] font-bold text-amber-700">{wk}</span>
      </div>
      <div className="text-sm font-black text-slate-800">主题：{theme.title}</div>
      <div className="text-xs text-slate-600 leading-relaxed">{theme.prompt}</div>
      {savedIdea ? (
        <div className="rounded-xl bg-white/90 border border-amber-200 p-3 text-xs text-slate-700">
          <div className="text-[11px] font-bold text-emerald-600 mb-1">本周审美手记：</div>
          {savedIdea}
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="写一句你的配色灵感或画面感受（≥6 字）…"
            className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-300"
          />
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
          >
            提交我的设计灵感（+6⭐）
          </button>
        </div>
      )}
    </Card>
  );
}
