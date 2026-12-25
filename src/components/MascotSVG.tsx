interface MascotSVGProps {
  mood?: 'welcome' | 'happy' | 'cheer' | 'think' | 'celebrate';
  size?: number;
  className?: string;
}

/**
 * 小星星学习岛卡通领航员「星宝」
 * 参考 Duolingo 标志性的高饱和扁平矢量卡通风格：
 * 圆润几何轮廓 + 大面积亮色块 + 超大传神圆眼 + 清晰表情情绪
 */
export function MascotSVG({ mood = 'welcome', size = 140, className = '' }: MascotSVGProps) {
  const isCelebrate = mood === 'celebrate' || mood === 'cheer';
  const isThink = mood === 'think';

  return (
    <svg
      viewBox="0 0 220 220"
      width={size}
      height={size}
      className={`select-none overflow-visible ${className}`}
      aria-label="小星星领航员星宝"
    >
      <defs>
        <linearGradient id="starryBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFE047" />
          <stop offset="65%" stopColor="#FFC800" />
          <stop offset="100%" stopColor="#F5A800" />
        </linearGradient>
        <linearGradient id="starryBelly" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF7CC" />
          <stop offset="100%" stopColor="#FFE885" />
        </linearGradient>
        <linearGradient id="starryScarf" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#58CC02" />
          <stop offset="100%" stopColor="#46A302" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="110" cy="202" rx="54" ry="10" fill="#0F172A" opacity="0.08" />

      {/* Decorative floating mini sparkles */}
      <g className="animate-star-twinkle">
        <path d="M 28 52 L 32 42 L 36 52 L 46 56 L 36 60 L 32 70 L 28 60 L 18 56 Z" fill="#58CC02" />
        <path d="M 186 38 L 189 31 L 192 38 L 199 41 L 192 44 L 189 51 L 186 44 L 179 41 Z" fill="#1CB0F6" />
        <circle cx="192" cy="148" r="5" fill="#FF8FB1" />
        <circle cx="24" cy="142" r="4" fill="#CE82FF" />
      </g>

      {/* Little round feet */}
      <ellipse cx="86" cy="188" rx="16" ry="11" fill="#FF9600" stroke="#E07B00" strokeWidth="3" />
      <ellipse cx="134" cy="188" rx="16" ry="11" fill="#FF9600" stroke="#E07B00" strokeWidth="3" />

      {/* Cute chubby star-explorer body (bold Duolingo silhouette) */}
      <path
        d="M 110 22
           C 122 22 132 44 139 58
           C 155 60 180 65 186 77
           C 192 89 175 110 166 123
           C 172 142 178 168 166 179
           C 154 190 128 178 110 178
           C 92 178 66 190 54 179
           C 42 168 48 142 54 123
           C 45 110 28 89 34 77
           C 40 65 65 60 81 58
           C 88 44 98 22 110 22 Z"
        fill="url(#starryBody)"
        stroke="#E59800"
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Top glossy highlight */}
      <path
        d="M 101 38 Q 110 31 119 38 Q 116 49 110 51 Q 104 49 101 38 Z"
        fill="#FFF9DB"
        opacity="0.7"
      />

      {/* Soft cream belly patch */}
      <ellipse cx="110" cy="145" rx="36" ry="26" fill="url(#starryBelly)" />

      {/* Explorer green scarf (Duolingo signature energetic green accent) */}
      <path
        d="M 74 132 Q 110 146 146 132 L 149 145 Q 110 159 71 145 Z"
        fill="url(#starryScarf)"
        stroke="#3B8C00"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M 134 140 L 148 160 L 136 164 L 125 144 Z"
        fill="#58CC02"
        stroke="#3B8C00"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Waving left & right little hands */}
      {isCelebrate ? (
        <>
          <ellipse cx="42" cy="82" rx="13" ry="10" transform="rotate(-35 42 82)" fill="#FFC800" stroke="#E59800" strokeWidth="3.5" />
          <ellipse cx="178" cy="82" rx="13" ry="10" transform="rotate(35 178 82)" fill="#FFC800" stroke="#E59800" strokeWidth="3.5" />
        </>
      ) : (
        <>
          <ellipse cx="44" cy="116" rx="12" ry="9" transform="rotate(-25 44 116)" fill="#FFC800" stroke="#E59800" strokeWidth="3.5" />
          <ellipse cx="176" cy="96" rx="13" ry="10" transform="rotate(30 176 96)" fill="#FFC800" stroke="#E59800" strokeWidth="3.5" />
        </>
      )}

      {/* Big expressive Duolingo-style eyes */}
      {mood === 'happy' || mood === 'celebrate' ? (
        <g>
          {/* Joyful arched eyes */}
          <path d="M 73 100 Q 87 82 101 100" stroke="#2B2B2B" strokeWidth="5.5" fill="none" strokeLinecap="round" />
          <path d="M 119 100 Q 133 82 147 100" stroke="#2B2B2B" strokeWidth="5.5" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          {/* Left eye white */}
          <circle cx="87" cy="98" r="18" fill="#FFFFFF" stroke="#E59800" strokeWidth="2.5" />
          {/* Right eye white */}
          <circle cx="133" cy="98" r="18" fill="#FFFFFF" stroke="#E59800" strokeWidth="2.5" />
          {/* Pupils */}
          <circle cx={isThink ? 91 : 89} cy={isThink ? 94 : 98} r="10" fill="#2B2B2B" />
          <circle cx={isThink ? 137 : 131} cy={isThink ? 94 : 98} r="10" fill="#2B2B2B" />
          {/* Big bright sparkle */}
          <circle cx={isThink ? 87 : 84} cy={isThink ? 90 : 93} r="4" fill="#FFFFFF" />
          <circle cx={isThink ? 133 : 126} cy={isThink ? 90 : 93} r="4" fill="#FFFFFF" />
          {/* Small secondary sparkle */}
          <circle cx="94" cy="103" r="2" fill="#FFFFFF" />
          <circle cx="136" cy="103" r="2" fill="#FFFFFF" />
        </g>
      )}

      {/* Cute rosy cheeks */}
      <ellipse cx="66" cy="113" rx="9" ry="5.5" fill="#FF7B9C" opacity="0.55" />
      <ellipse cx="154" cy="113" rx="9" ry="5.5" fill="#FF7B9C" opacity="0.55" />

      {/* Mouth */}
      {isThink ? (
        <ellipse cx="112" cy="118" rx="5.5" ry="4.5" fill="#D9534F" stroke="#8C2D2A" strokeWidth="2" />
      ) : isCelebrate || mood === 'welcome' ? (
        <g>
          <path
            d="M 98 113 Q 110 130 122 113 Z"
            fill="#E85D75"
            stroke="#8C2D2A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M 103 121 Q 110 126 117 121" fill="#FF9EB5" />
        </g>
      ) : (
        <path
          d="M 100 115 Q 110 125 120 115"
          stroke="#6B3A00"
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
      )}

      {/* Cute little graduation / explorer star badge on forehead */}
      <circle cx="110" cy="64" r="5" fill="#1CB0F6" />
      <circle cx="110" cy="64" r="2" fill="#FFFFFF" />
    </svg>
  );
}
