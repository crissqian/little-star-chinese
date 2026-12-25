import { useEffect, type ReactNode } from 'react';

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      className={`bg-white rounded-3xl border-2 border-slate-200/90 shadow-[0_3px_0_0_rgba(226,232,240,0.95)] ${
        onClick
          ? 'cursor-pointer tactile-press hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-[0_4px_0_0_rgba(125,211,252,0.85)] active:shadow-[0_1px_0_0_rgba(226,232,240,0.95)]'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function StarBadge({ amount, size = 'md' }: { amount: number; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'text-sm px-2.5 py-0.5', md: 'text-base px-3.5 py-1', lg: 'text-xl px-4 py-1.5' };
  return (
    <span
      className={`inline-flex items-center gap-1 bg-gradient-to-b from-[#FFD836] to-[#FFC800] text-[#7A4400] font-extrabold rounded-full border-2 border-[#E5A400] shadow-[0_3px_0_0_#E5A400] ${sizes[size]}`}
    >
      ⭐ {amount}
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
}) {
  const variants = {
    primary: 'bg-[#1CB0F6] hover:bg-[#14A3E8] text-white border-b-4 border-[#118BC6] active:border-b-2 active:translate-y-[2px]',
    secondary: 'bg-slate-100 hover:bg-slate-200/80 text-slate-700 border-2 border-slate-200 border-b-4 border-b-slate-300 active:border-b-2 active:translate-y-[2px]',
    success: 'bg-[#58CC02] hover:bg-[#4FB800] text-white border-b-4 border-[#46A302] active:border-b-2 active:translate-y-[2px]',
    danger: 'bg-[#FF4B4B] hover:bg-[#F03E3E] text-white border-b-4 border-[#D63636] active:border-b-2 active:translate-y-[2px]',
    ghost: 'bg-transparent hover:bg-slate-100 text-slate-600',
  };
  const sizes = {
    sm: 'text-sm px-3.5 py-1.5 rounded-xl',
    md: 'text-base px-4 py-2.5 rounded-2xl',
    lg: 'text-lg px-6 py-3.5 rounded-2xl',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center font-extrabold tracking-wide tactile-press ${variants[variant]} ${sizes[size]} ${
        disabled ? 'opacity-50 cursor-not-allowed active:translate-y-0 active:scale-100' : ''
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function ProgressBar({ value, max = 100, color = 'sky', label }: { value: number; max?: number; color?: string; label?: string }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const colors: Record<string, string> = {
    sky: 'bg-[#1CB0F6]',
    green: 'bg-[#58CC02]',
    yellow: 'bg-[#FFC800]',
    red: 'bg-[#FF4B4B]',
    purple: 'bg-[#CE82FF]',
  };
  return (
    <div className="w-full">
      {label && <div className="text-xs font-bold text-slate-500 mb-1 flex justify-between"><span>{label}</span><span>{Math.round(pct)}%</span></div>}
      <div className="w-full bg-slate-100 border border-slate-200/80 rounded-full h-3 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-500 relative ${colors[color] || colors.sky}`} style={{ width: `${pct}%` }}>
          <div className="absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/35" />
        </div>
      </div>
    </div>
  );
}

export function Modal({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: string }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] animate-modal-backdrop pb-safe"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border-2 border-slate-200 shadow-xl max-w-md w-full mx-4 max-h-[82vh] overflow-y-auto animate-modal-spring"
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b-2 border-slate-100">
            <h3 className="font-extrabold text-lg text-slate-800">{title}</h3>
            <button
              onClick={onClose}
              aria-label="关闭弹窗"
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 text-xl font-bold tactile-press"
            >
              ×
            </button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function StatusTag({ status, text }: { status: 'good' | 'warning' | 'danger'; text: string }) {
  const colors = {
    good: 'bg-[#E9F9DB] text-[#3B8C00] border-[#B6EC8B]',
    warning: 'bg-[#FFF5CC] text-[#B87300] border-[#FFE066]',
    danger: 'bg-[#FFE5E5] text-[#D63636] border-[#FFB3B3]',
  };
  return <span className={`inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border-2 ${colors[status]}`}>{text}</span>;
}

export function getPetStatusTags(pet: import('@/types').Pet) {
  const tags: { status: 'good' | 'warning' | 'danger'; text: string }[] = [];
  if (pet.isSick) tags.push({ status: 'danger', text: '生病了' });
  if (pet.hunger > 70) tags.push({ status: 'warning', text: '饿了' });
  else if (pet.hunger < 30) tags.push({ status: 'good', text: '吃饱了' });
  if (pet.thirst > 70) tags.push({ status: 'warning', text: '渴了' });
  if (pet.happiness < 30) tags.push({ status: 'warning', text: '不开心' });
  if (pet.cleanliness < 40) tags.push({ status: 'warning', text: '该洗澡了' });
  if (!pet.accessories?.clothes) tags.push({ status: 'warning', text: '该添衣服了' });
  if (pet.health > 80 && tags.length === 0) tags.push({ status: 'good', text: '健康' });
  return tags;
}
