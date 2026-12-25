import { useEffect } from 'react';
import { MascotSVG } from '@/components/MascotSVG';
import { Button } from '@/components/ui';
import { playCelebrateSound } from '@/lib/soundFx';

interface CelebrationOverlayProps {
  open: boolean;
  childName: string;
  activeDaysThisWeek: number;
  onClose: () => void;
  onGoPet: () => void;
}

const CONFETTI_PIECES = [
  { left: '8%', delay: '0ms', color: '#FFC800', shape: '★' },
  { left: '16%', delay: '90ms', color: '#58CC02', shape: '●' },
  { left: '25%', delay: '40ms', color: '#1CB0F6', shape: '◆' },
  { left: '34%', delay: '130ms', color: '#FF8FB1', shape: '★' },
  { left: '43%', delay: '20ms', color: '#CE82FF', shape: '●' },
  { left: '52%', delay: '110ms', color: '#FF9600', shape: '★' },
  { left: '61%', delay: '60ms', color: '#58CC02', shape: '◆' },
  { left: '70%', delay: '150ms', color: '#1CB0F6', shape: '★' },
  { left: '79%', delay: '30ms', color: '#FFC800', shape: '●' },
  { left: '88%', delay: '100ms', color: '#FF8FB1', shape: '◆' },
  { left: '22%', delay: '180ms', color: '#CE82FF', shape: '★' },
  { left: '66%', delay: '200ms', color: '#FF9600', shape: '●' },
];

/**
 * 0 延迟本地通关庆祝层：
 * - 不等待云端同步，完成今日三格即刻播放纯前端 Web Audio 和弦 + 轻礼花动画。
 * - 不额外发放星星，不拉长使用时长；鼓励孩子去看看猫咪或休息护眼。
 */
export function CelebrationOverlay({
  open,
  childName,
  activeDaysThisWeek,
  onClose,
  onGoPet,
}: CelebrationOverlayProps) {
  useEffect(() => {
    if (!open) return;
    playCelebrateSound();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4 animate-modal-backdrop pb-safe"
      onClick={onClose}
    >
      {/* 轻量纯 CSS 礼花，不挡交互 */}
      <div className="pointer-events-none fixed inset-x-0 top-10 overflow-hidden h-72" aria-hidden="true">
        {CONFETTI_PIECES.map((p, idx) => (
          <span
            key={idx}
            className="absolute text-lg font-black animate-confetti"
            style={{
              left: p.left,
              color: p.color,
              animationDelay: p.delay,
            }}
          >
            {p.shape}
          </span>
        ))}
      </div>

      <div
        className="relative w-full max-w-sm rounded-3xl bg-white border-2 border-[#C5EFA0] shadow-2xl p-6 text-center space-y-4 animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E9F9DB] text-[#3B8C00] text-xs font-extrabold border border-[#B6EC8B]">
          🎉 今日三格全通关
        </div>

        <MascotSVG mood="celebrate" size={108} className="mx-auto animate-mascot-float" />

        <div className="space-y-1.5">
          <h3 className="text-xl font-black text-slate-800">{childName} 太棒啦！</h3>
          <p className="text-sm font-medium text-slate-600 leading-relaxed">
            今天的 3 步任务全部达成，本周已经打卡 <span className="font-black text-[#3B8C00]">{activeDaysThisWeek} 天</span>。
            可以去照顾猫咪，或者闭眼远眺休息一下眼睛哦！
          </p>
        </div>

        <div className="flex gap-2.5 pt-1">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            先歇一歇
          </Button>
          <Button variant="success" className="flex-1" onClick={onGoPet}>
            去看看猫咪
          </Button>
        </div>
      </div>
    </div>
  );
}
