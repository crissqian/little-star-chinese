import type { AppState } from '@/types';
import { Card, ProgressBar } from '@/components/ui';
import { TrendingUp, CheckCircle2 } from 'lucide-react';

const SUBJECTS: { key: 'chinese' | 'reading' | 'english' | 'math'; label: string; color: string }[] = [
  { key: 'chinese', label: '识字逻辑', color: 'sky' },
  { key: 'reading', label: '阅读科普', color: 'green' },
  { key: 'english', label: '趣味英语', color: 'yellow' },
  { key: 'math', label: '数学思维', color: 'purple' },
];

export function GrowthChart({ state }: { state: AppState }) {
  const records = [...(state.answerRecords ?? [])]
    .filter((r) => r.correct + r.wrong > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  const totalMastered = Object.values(state.itemLog ?? {}).filter(
    (m) => m.streak >= 2 && (m.sdays ?? 1) >= 2,
  ).length;

  // 计算近 7 次 vs 前 7 次正确率趋势
  const recent = records.slice(-7);
  const prev = records.slice(-14, -7);
  const avgAcc = (arr: typeof records) => {
    const c = arr.reduce((s, r) => s + r.correct, 0);
    const t = arr.reduce((s, r) => s + r.correct + r.wrong, 0);
    return t > 0 ? Math.round((c / t) * 100) : null;
  };
  const recentAcc = avgAcc(recent);
  const prevAcc = avgAcc(prev);
  const delta = recentAcc !== null && prevAcc !== null ? recentAcc - prevAcc : null;

  // 各科累计表现
  const subjectStats = SUBJECTS.map((sub) => {
    let correct = 0;
    let total = 0;
    for (const r of state.answerRecords ?? []) {
      const cell = r.bySubject?.[sub.key];
      if (cell) {
        correct += cell.correct;
        total += cell.correct + cell.wrong;
      }
    }
    return {
      ...sub,
      correct,
      total,
      acc: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
  });

  // SVG 折线坐标
  const W = 320;
  const H = 130;
  const padL = 28;
  const padR = 12;
  const padT = 14;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxVol = Math.max(10, ...records.map((r) => r.correct + r.wrong));

  const points = records.map((r, i) => {
    const x = records.length === 1
      ? padL + innerW / 2
      : padL + (i / (records.length - 1)) * innerW;
    const total = r.correct + r.wrong;
    const acc = total > 0 ? r.correct / total : 0;
    const y = padT + (1 - acc) * innerH;
    const barH = (total / maxVol) * (innerH * 0.75);
    return {
      x,
      y,
      barH,
      accPct: Math.round(acc * 100),
      total,
      label: r.date.slice(5),
    };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="text-[#58CC02]" size={20} />
          <span className="font-extrabold text-slate-800">学习成长曲线</span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#E9F9DB] text-[#3B8C00] border border-[#B6EC8B]">
          <CheckCircle2 size={12} /> 已彻底掌握 {totalMastered} 题
        </span>
      </div>

      {records.length === 0 ? (
        <div className="text-sm text-slate-400 text-center py-6 bg-slate-50 rounded-2xl">
          还没有足够的答题记录，完成几天练习后这里会自动画出孩子的进步曲线！
        </div>
      ) : (
        <>
          {/* 趋势摘要 */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-[#F0FAFF] border border-[#9ADCFB] rounded-2xl p-2.5">
              <div className="text-[11px] font-bold text-slate-500">近 7 天平均正确率</div>
              <div className="text-xl font-black text-[#0B6FA4] mt-0.5">
                {recentAcc ?? 0}%
                {delta !== null && (
                  <span className={`ml-1.5 text-xs font-extrabold ${delta >= 0 ? 'text-[#3B8C00]' : 'text-[#D97706]'}`}>
                    {delta >= 0 ? `↑${delta}%` : `↓${Math.abs(delta)}%`}
                  </span>
                )}
              </div>
            </div>
            <div className="bg-[#F4FDE8] border border-[#B6EC8B] rounded-2xl p-2.5">
              <div className="text-[11px] font-bold text-slate-500">近 {records.length} 天累计题量</div>
              <div className="text-xl font-black text-[#3B8C00] mt-0.5">
                {records.reduce((s, r) => s + r.correct + r.wrong, 0)} 题
              </div>
            </div>
          </div>

          {/* 正确率折线 + 题量柱状图 */}
          <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-1">
              <span>绿线：每日正确率（%）</span>
              <span>蓝柱：当日答题量</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36 select-none">
              {/* Grid lines: 100%, 50%, 0% */}
              {[0, 0.5, 1].map((ratio) => {
                const y = padT + (1 - ratio) * innerH;
                return (
                  <g key={ratio}>
                    <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
                    <text x={padL - 4} y={y + 3} textAnchor="end" fontSize="8.5" fill="#94A3B8">
                      {Math.round(ratio * 100)}%
                    </text>
                  </g>
                );
              })}

              {/* Volume bars */}
              {points.map((p, i) => (
                <rect
                  key={`bar-${i}`}
                  x={p.x - 5}
                  y={padT + innerH - p.barH}
                  width="10"
                  height={p.barH}
                  rx="3"
                  fill="#BAE6FD"
                  opacity="0.7"
                />
              ))}

              {/* Accuracy polyline */}
              {points.length >= 2 && (
                <polyline
                  points={polyline}
                  fill="none"
                  stroke="#58CC02"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data dots & sparse date labels */}
              {points.map((p, i) => {
                const showDate = i === 0 || i === points.length - 1 || i === Math.floor(points.length / 2);
                return (
                  <g key={`dot-${i}`}>
                    <circle cx={p.x} cy={p.y} r="4" fill="#58CC02" stroke="white" strokeWidth="1.5" />
                    {showDate && (
                      <text x={p.x} y={H - 5} textAnchor="middle" fontSize="8.5" fill="#64748B" fontWeight="bold">
                        {p.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* 四科正确率对比 */}
          <div className="space-y-2">
            <div className="text-xs font-extrabold text-slate-600">各学科累计正确率</div>
            {subjectStats.map((s) => (
              <div key={s.key} className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>{s.label}</span>
                  <span className="text-slate-400">
                    {s.total > 0 ? `对 ${s.correct} / ${s.total} 题（${s.acc}%）` : '暂无数据'}
                  </span>
                </div>
                <ProgressBar value={s.acc} max={100} color={s.color} />
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
