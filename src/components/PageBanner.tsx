import type { ReactNode } from 'react';
import { MascotSVG } from '@/components/MascotSVG';

type BannerTheme = 'sky' | 'emerald' | 'orange' | 'violet' | 'pink' | 'rose' | 'amber' | 'indigo' | 'teal';

const THEME_STYLES: Record<BannerTheme, { wrap: string; title: string; sub: string; iconBg: string }> = {
  sky: {
    wrap: 'from-[#DFF5FF] via-white to-[#F0FAFF] border-[#9ADCFB]',
    title: 'text-[#0B6FA4]',
    sub: 'text-[#1E88C7]',
    iconBg: 'bg-[#1CB0F6] text-white border-[#118BC6]',
  },
  emerald: {
    wrap: 'from-[#E9F9DB] via-white to-[#F4FDE8] border-[#B6EC8B]',
    title: 'text-[#317800]',
    sub: 'text-[#46A302]',
    iconBg: 'bg-[#58CC02] text-white border-[#46A302]',
  },
  orange: {
    wrap: 'from-[#FFF1D6] via-white to-[#FFF8EB] border-[#FFD07F]',
    title: 'text-[#B85D00]',
    sub: 'text-[#D97706]',
    iconBg: 'bg-[#FF9600] text-white border-[#D97E00]',
  },
  violet: {
    wrap: 'from-[#F3E8FF] via-white to-[#FAF5FF] border-[#D8B4FE]',
    title: 'text-[#6B21A8]',
    sub: 'text-[#9333EA]',
    iconBg: 'bg-[#CE82FF] text-white border-[#A855F7]',
  },
  pink: {
    wrap: 'from-[#FFE4EE] via-white to-[#FFF2F7] border-[#FBB6CE]',
    title: 'text-[#BE185D]',
    sub: 'text-[#DB2777]',
    iconBg: 'bg-[#FF8FB1] text-white border-[#E66790]',
  },
  rose: {
    wrap: 'from-[#FFE5E5] via-white to-[#FFF2F2] border-[#FFB3B3]',
    title: 'text-[#B91C1C]',
    sub: 'text-[#DC2626]',
    iconBg: 'bg-[#FF4B4B] text-white border-[#D63636]',
  },
  amber: {
    wrap: 'from-[#FFF5CC] via-white to-[#FFFBEB] border-[#FFE066]',
    title: 'text-[#9A5B00]',
    sub: 'text-[#B87300]',
    iconBg: 'bg-[#FFC800] text-[#7A4400] border-[#E5A400]',
  },
  indigo: {
    wrap: 'from-[#E0E7FF] via-white to-[#EEF2FF] border-[#A5B4FC]',
    title: 'text-[#3730A3]',
    sub: 'text-[#4F46E5]',
    iconBg: 'bg-[#6366F1] text-white border-[#4338CA]',
  },
  teal: {
    wrap: 'from-[#CCFBF1] via-white to-[#F0FDFA] border-[#99F6E4]',
    title: 'text-[#115E59]',
    sub: 'text-[#0D9488]',
    iconBg: 'bg-[#14B8A6] text-white border-[#0F766E]',
  },
};

export function PageBanner({
  title,
  subtitle,
  theme = 'sky',
  mood = 'happy',
  right,
  icon,
}: {
  title: string;
  subtitle?: string;
  theme?: BannerTheme;
  mood?: 'welcome' | 'happy' | 'cheer' | 'think' | 'celebrate';
  right?: ReactNode;
  icon?: ReactNode;
}) {
  const st = THEME_STYLES[theme];
  return (
    <div className={`rounded-3xl border-2 bg-gradient-to-r ${st.wrap} px-4 py-3 shadow-[0_3px_0_0_rgba(226,232,240,0.9)]`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <MascotSVG mood={mood} size={52} className="animate-mascot-float shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {icon && (
                <span className={`inline-flex items-center justify-center w-6 h-6 rounded-lg border-b-2 ${st.iconBg} shrink-0`}>
                  {icon}
                </span>
              )}
              <h2 className={`text-xl font-black tracking-tight truncate ${st.title}`}>{title}</h2>
            </div>
            {subtitle && (
              <div className={`text-xs font-bold mt-0.5 truncate ${st.sub}`}>{subtitle}</div>
            )}
          </div>
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </div>
  );
}
