import type { AppState } from '@/types';
import { Card, ProgressBar } from '@/components/ui';
import { computeBadges } from '@/lib/badges';
import { Award, Check } from 'lucide-react';

export function BadgeWall({ state }: { state: AppState }) {
  const badges = computeBadges(state);
  const unlockedCount = badges.filter((b) => b.current >= b.target).length;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Award className="text-[#FF9600]" size={20} />
          <span className="font-extrabold text-slate-800">荣誉勋章墙</span>
        </div>
        <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#FFF5CC] text-[#B87300] border border-[#FFE066]">
          已解锁 {unlockedCount} / {badges.length}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {badges.map((b) => {
          const unlocked = b.current >= b.target;
          return (
            <div
              key={b.id}
              className={`rounded-2xl border-2 p-3 transition-all ${
                unlocked
                  ? 'bg-gradient-to-br from-[#FFFBEB] to-[#FFF5CC] border-[#FFD43B]'
                  : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-1 mb-1.5">
                <span className={`text-2xl ${unlocked ? '' : 'grayscale opacity-50'}`}>{b.icon}</span>
                {unlocked ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-full bg-[#58CC02] text-white">
                    <Check size={10} /> 已获得
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-slate-400">
                    {Math.min(b.current, b.target)}/{b.target}{b.unit}
                  </span>
                )}
              </div>
              <div className={`text-xs font-extrabold ${unlocked ? 'text-slate-800' : 'text-slate-600'}`}>
                {b.name}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 mb-2 leading-tight">{b.desc}</div>
              <ProgressBar
                value={Math.min(b.current, b.target)}
                max={b.target}
                color={unlocked ? 'yellow' : 'sky'}
              />
            </div>
          );
        })}
      </div>
    </Card>
  );
}
