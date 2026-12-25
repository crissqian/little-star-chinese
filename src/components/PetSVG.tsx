import type { Pet } from '@/types';

interface PetSVGProps {
  pet: Pet;
  size?: number;
  showAccessories?: boolean;
}

const OUTLINE = '#4A2C20';

// ============ Wearable Accessory Layer ============
// Head top sits around y=55, neck/chest around y=162, torso y=162..240
// so all hats, clothes, and held items sit naturally on both 团团 & 蓝蓝.

function renderHat(hat: string | null | undefined): React.ReactNode {
  if (!hat) return null;
  const hats: Record<string, React.ReactNode> = {
    crown: (
      <g key="crown">
        <path
          d="M 88 55 L 96 31 L 111 46 L 125 27 L 139 46 L 154 31 L 162 55 Z"
          fill="#FFC800"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="88" y="52" width="74" height="8" rx="4" fill="#F59E0B" stroke={OUTLINE} strokeWidth="2.5" />
        <circle cx="96" cy="31" r="4" fill="#FF4B4B" stroke={OUTLINE} strokeWidth="1.8" />
        <circle cx="125" cy="27" r="4.5" fill="#1CB0F6" stroke={OUTLINE} strokeWidth="1.8" />
        <circle cx="154" cy="31" r="4" fill="#58CC02" stroke={OUTLINE} strokeWidth="1.8" />
      </g>
    ),
    cap: (
      <g key="cap">
        <path
          d="M 82 58 Q 125 22 168 58 Z"
          fill="#1CB0F6"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="125" cy="59" rx="50" ry="7" fill="#118BC6" stroke={OUTLINE} strokeWidth="2.8" />
        <text x="125" y="51" textAnchor="middle" fontSize="14" fill="#FFC800" fontWeight="bold">★</text>
      </g>
    ),
    bow: (
      <g key="bow">
        <path d="M 96 54 L 120 42 L 120 66 Z" fill="#FF7EB6" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M 154 54 L 130 42 L 130 66 Z" fill="#FF7EB6" stroke={OUTLINE} strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="125" cy="54" r="7" fill="#FF5C9E" stroke={OUTLINE} strokeWidth="2.5" />
      </g>
    ),
    santa: (
      <g key="santa">
        <path
          d="M 82 57 Q 125 18 168 57 Z"
          fill="#FF4B4B"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="125" cy="59" rx="48" ry="8.5" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2.8" />
        <circle cx="170" cy="38" r="9.5" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2.5" />
      </g>
    ),
  };
  return hats[hat] || null;
}

function renderClothes(clothes: string | null | undefined): React.ReactNode {
  if (!clothes) return null;
  const items: Record<string, React.ReactNode> = {
    scarf: (
      <g key="scarf">
        <path
          d="M 80 160 Q 125 174 170 160 L 173 181 Q 125 194 77 181 Z"
          fill="#FF4B4B"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M 142 175 L 154 210 L 136 213 L 128 179 Z"
          fill="#E63946"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <line x1="138" y1="205" x2="152" y2="203" stroke="#FFF" strokeWidth="2" opacity="0.6" />
      </g>
    ),
    cape: (
      <g key="cape">
        <path
          d="M 76 160 Q 125 170 174 160 L 188 242 Q 125 256 62 242 Z"
          fill="#9B59B6"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
          opacity="0.92"
        />
        <path d="M 80 161 Q 125 172 170 161" stroke="#FFC800" strokeWidth="4" fill="none" strokeLinecap="round" />
        <circle cx="125" cy="169" r="5.5" fill="#FFC800" stroke={OUTLINE} strokeWidth="2" />
      </g>
    ),
    sweater: (
      <g key="sweater">
        <path
          d="M 78 160 Q 125 173 172 160 L 178 228 Q 125 240 72 228 Z"
          fill="#58CC02"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M 84 166 Q 125 177 166 166" stroke="#46A302" strokeWidth="3" fill="none" />
        <path d="M 125 185 L 129 194 L 139 194 L 131 200 L 134 210 L 125 204 L 116 210 L 119 200 L 111 194 L 121 194 Z" fill="#FFC800" />
      </g>
    ),
    uniform: (
      <g key="uniform">
        <path
          d="M 78 160 Q 125 173 172 160 L 178 228 Q 125 240 72 228 Z"
          fill="#334155"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* White collar + red tie */}
        <path d="M 103 163 L 125 178 L 147 163" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
        <path d="M 121 174 L 129 174 L 131 202 L 125 210 L 119 202 Z" fill="#FF4B4B" stroke={OUTLINE} strokeWidth="1.8" />
      </g>
    ),
  };
  return items[clothes] || null;
}

function renderItem(item: string | null | undefined): React.ReactNode {
  if (!item) return null;
  const items: Record<string, React.ReactNode> = {
    ball: (
      <g key="ball">
        <circle cx="48" cy="232" r="16" fill="#FF4B4B" stroke={OUTLINE} strokeWidth="3" />
        <path d="M 33 232 Q 48 222 63 232" stroke="white" strokeWidth="3" fill="none" />
        <circle cx="43" cy="225" r="3" fill="white" opacity="0.6" />
      </g>
    ),
    fish: (
      <g key="fish">
        <ellipse cx="202" cy="206" rx="18" ry="11" fill="#FF9600" stroke={OUTLINE} strokeWidth="2.8" />
        <path d="M 218 206 L 231 197 L 231 215 Z" fill="#FF9600" stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
        <circle cx="192" cy="203" r="2.5" fill={OUTLINE} />
      </g>
    ),
    star_toy: (
      <g key="star_toy">
        <path
          d="M 204 222 L 210 237 L 226 237 L 213 247 L 218 262 L 204 253 L 190 262 L 195 247 L 182 237 L 198 237 Z"
          fill="#FFC800"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </g>
    ),
    umbrella: (
      <g key="umbrella">
        <path d="M 170 95 Q 204 65 238 95 Z" fill="#1CB0F6" stroke={OUTLINE} strokeWidth="2.8" strokeLinejoin="round" />
        <line x1="204" y1="95" x2="204" y2="148" stroke={OUTLINE} strokeWidth="3" strokeLinecap="round" />
        <path d="M 204 148 Q 204 156 196 156" stroke={OUTLINE} strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
    ),
  };
  return items[item] || null;
}

// ============ Expression Layer (Sticker-style) ============

interface ExprParams {
  mood: string;
  eyeLX: number; eyeLY: number;
  eyeRX: number; eyeRY: number;
  eyeR: number;
  noseX: number; mouthY: number;
  eyeColor: string;
  browColor: string;
}

function renderExpression(p: ExprParams): React.ReactNode {
  const { mood, eyeLX, eyeLY, eyeRX, eyeRY, eyeR, noseX, mouthY, eyeColor, browColor } = p;

  if (mood === 'sick') {
    return (
      <g key="expr-sick">
        {/* Droopy half-shut eyes */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY + 2} Q ${eyeLX} ${eyeLY + 7} ${eyeLX + eyeR} ${eyeLY + 2}`} stroke={OUTLINE} strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX - eyeR} ${eyeRY + 2} Q ${eyeRX} ${eyeRY + 7} ${eyeRX + eyeR} ${eyeRY + 2}`} stroke={OUTLINE} strokeWidth="3.2" fill="none" strokeLinecap="round" />
        {/* Worried brows */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY - 9} L ${eyeLX + eyeR - 2} ${eyeLY - 5}`} stroke={browColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX + eyeR} ${eyeRY - 9} L ${eyeRX - eyeR + 2} ${eyeRY - 5}`} stroke={browColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        {/* Small wavy mouth */}
        <path d={`M ${noseX - 7} ${mouthY + 4} Q ${noseX} ${mouthY + 1} ${noseX + 7} ${mouthY + 4}`} stroke={OUTLINE} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* Cute cheek bandage */}
        <g transform={`rotate(-15 ${eyeLX - 10} ${eyeLY + 16})`}>
          <rect x={eyeLX - 20} y={eyeLY + 10} width="22" height="11" rx="3" fill="#FFD1DC" stroke={OUTLINE} strokeWidth="1.5" />
        </g>
      </g>
    );
  }

  if (mood === 'hungry') {
    return (
      <g key="expr-hungry">
        {/* Big watery pleading eyes */}
        <circle cx={eyeLX} cy={eyeLY} r={eyeR * 0.92} fill={OUTLINE} />
        <circle cx={eyeRX} cy={eyeRY} r={eyeR * 0.92} fill={OUTLINE} />
        <circle cx={eyeLX} cy={eyeLY + 2} r={eyeR * 0.6} fill={eyeColor} opacity="0.35" />
        <circle cx={eyeRX} cy={eyeRY + 2} r={eyeR * 0.6} fill={eyeColor} opacity="0.35" />
        <circle cx={eyeLX - 3.5} cy={eyeLY - 3.5} r={eyeR * 0.34} fill="white" />
        <circle cx={eyeRX - 3.5} cy={eyeRY - 3.5} r={eyeR * 0.34} fill="white" />
        <circle cx={eyeLX + 3} cy={eyeLY + 3} r={eyeR * 0.16} fill="white" />
        <circle cx={eyeRX + 3} cy={eyeRY + 3} r={eyeR * 0.16} fill="white" />
        {/* Pleading brows */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY - 10} L ${eyeLX + eyeR - 2} ${eyeLY - 14}`} stroke={browColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX + eyeR} ${eyeRY - 10} L ${eyeRX - eyeR + 2} ${eyeRY - 14}`} stroke={browColor} strokeWidth="2.8" fill="none" strokeLinecap="round" />
        {/* O-mouth */}
        <ellipse cx={noseX} cy={mouthY + 4} rx="4.5" ry="3.5" fill="#F47286" stroke={OUTLINE} strokeWidth="2" />
        {/* Sweat drop */}
        <path d={`M ${eyeRX + eyeR + 8} ${eyeRY - 6} Q ${eyeRX + eyeR + 13} ${eyeRY + 3} ${eyeRX + eyeR + 8} ${eyeRY + 7} Q ${eyeRX + eyeR + 3} ${eyeRY + 3} ${eyeRX + eyeR + 8} ${eyeRY - 6} Z`} fill="#38BDF8" stroke={OUTLINE} strokeWidth="1.5" />
      </g>
    );
  }

  if (mood === 'dirty') {
    return (
      <g key="expr-dirty">
        <path d={`M ${eyeLX - eyeR} ${eyeLY} L ${eyeLX + eyeR} ${eyeLY + 2}`} stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
        <path d={`M ${eyeRX - eyeR} ${eyeRY + 2} L ${eyeRX + eyeR} ${eyeRY}`} stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />
        <path d={`M ${noseX - 7} ${mouthY + 3} Q ${noseX - 2} ${mouthY} ${noseX + 2} ${mouthY + 4} Q ${noseX + 5} ${mouthY + 1} ${noseX + 7} ${mouthY + 3}`} stroke={OUTLINE} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <circle cx={eyeLX - 14} cy={eyeLY + 16} r="4" fill="#94A3B8" opacity="0.6" />
        <circle cx={eyeRX + 15} cy={eyeRY + 17} r="3.5" fill="#94A3B8" opacity="0.6" />
      </g>
    );
  }

  if (mood === 'happy') {
    return (
      <g key="expr-happy">
        {/* Sticker-style joyful arched eyes with cute lash flick */}
        <path d={`M ${eyeLX - eyeR} ${eyeLY + 2} Q ${eyeLX} ${eyeLY - eyeR * 0.9} ${eyeLX + eyeR} ${eyeLY + 2}`} stroke={OUTLINE} strokeWidth="3.8" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeLX - eyeR - 2} ${eyeLY} L ${eyeLX - eyeR + 3} ${eyeLY + 1}`} stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
        <path d={`M ${eyeRX - eyeR} ${eyeRY + 2} Q ${eyeRX} ${eyeRY - eyeR * 0.9} ${eyeRX + eyeR} ${eyeRY + 2}`} stroke={OUTLINE} strokeWidth="3.8" fill="none" strokeLinecap="round" />
        <path d={`M ${eyeRX + eyeR + 2} ${eyeRY} L ${eyeRX + eyeR - 3} ${eyeRY + 1}`} stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
        {/* Rosy cheeks with sticker highlight lines */}
        <ellipse cx={eyeLX - 15} cy={eyeLY + 14} rx="11" ry="7" fill="#FF9AA8" opacity="0.65" />
        <ellipse cx={eyeRX + 15} cy={eyeRY + 14} rx="11" ry="7" fill="#FF9AA8" opacity="0.65" />
        {/* Sticker ω + open tongue smile */}
        <path d={`M ${noseX - 10} ${mouthY} Q ${noseX - 5} ${mouthY + 6} ${noseX} ${mouthY + 1} Q ${noseX + 5} ${mouthY + 6} ${noseX + 10} ${mouthY}`} stroke={OUTLINE} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d={`M ${noseX - 5} ${mouthY + 3} Q ${noseX} ${mouthY + 12} ${noseX + 5} ${mouthY + 3} Z`} fill="#F47286" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round" />
      </g>
    );
  }

  // idle — big glossy round eyes, rosy cheeks, sweet smile
  return (
    <g key="expr-idle">
      <circle cx={eyeLX} cy={eyeLY} r={eyeR} fill={OUTLINE} />
      <circle cx={eyeRX} cy={eyeRY} r={eyeR} fill={OUTLINE} />
      <circle cx={eyeLX} cy={eyeLY + 1.5} r={eyeR * 0.65} fill={eyeColor} opacity="0.45" />
      <circle cx={eyeRX} cy={eyeRY + 1.5} r={eyeR * 0.65} fill={eyeColor} opacity="0.45" />
      <circle cx={eyeLX - eyeR * 0.28} cy={eyeLY - eyeR * 0.28} r={eyeR * 0.34} fill="white" />
      <circle cx={eyeRX - eyeR * 0.28} cy={eyeRY - eyeR * 0.28} r={eyeR * 0.34} fill="white" />
      <circle cx={eyeLX + eyeR * 0.22} cy={eyeLY + eyeR * 0.25} r={eyeR * 0.15} fill="white" opacity="0.85" />
      <circle cx={eyeRX + eyeR * 0.22} cy={eyeRY + eyeR * 0.25} r={eyeR * 0.15} fill="white" opacity="0.85" />
      <ellipse cx={eyeLX - 14} cy={eyeLY + 13} rx="9.5" ry="6" fill="#FF9AA8" opacity="0.55" />
      <ellipse cx={eyeRX + 14} cy={eyeRY + 13} rx="9.5" ry="6" fill="#FF9AA8" opacity="0.55" />
      <path d={`M ${noseX - 8} ${mouthY + 1} Q ${noseX - 4} ${mouthY + 6} ${noseX} ${mouthY + 2} Q ${noseX + 4} ${mouthY + 6} ${noseX + 8} ${mouthY + 1}`} stroke={OUTLINE} strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </g>
  );
}

// ============ Ragdoll Cat (团团) — Matching tuantuan_happy.webp ============
function RagdollCat({ mood }: { mood: string }) {
  return (
    <g>
      <defs>
        <linearGradient id="tuanBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF9" />
          <stop offset="70%" stopColor="#FAF0E4" />
          <stop offset="100%" stopColor="#EFE1D1" />
        </linearGradient>
        <linearGradient id="tuanMask" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#8D7A70" />
          <stop offset="100%" stopColor="#B8A69B" />
        </linearGradient>
      </defs>

      {/* Soft shadow */}
      <ellipse cx="125" cy="250" rx="58" ry="8" fill={OUTLINE} opacity="0.08" />

      {/* Fluffy taupe tail on the right */}
      <path
        d="M 164 214 C 192 214 218 192 218 156 C 218 134 202 124 190 132 C 185 136 184 148 182 162 C 178 182 170 198 160 206 Z"
        fill="url(#tuanMask)"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Sitting fluffy body */}
      <path
        d="M 74 202 C 72 174 86 158 125 158 C 164 158 178 174 176 202 C 176 230 162 248 125 248 C 88 248 74 230 74 202 Z"
        fill="url(#tuanBody)"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Fluffy chest ruff */}
      <path
        d="M 85 154 C 82 165 92 173 102 168 C 108 178 118 178 125 170 C 132 178 142 178 148 168 C 158 173 168 165 165 154 Z"
        fill="#FFFDF9"
        stroke="#E4D4C3"
        strokeWidth="1.5"
      />

      {/* Cute little front & side paws */}
      <ellipse cx="98" cy="242" rx="13" ry="9" fill="#FFFDF9" stroke={OUTLINE} strokeWidth="3.2" />
      <ellipse cx="136" cy="242" rx="13" ry="9" fill="#FFFDF9" stroke={OUTLINE} strokeWidth="3.2" />
      {/* Raised back paw pad showing like sticker */}
      <ellipse cx="164" cy="238" rx="12" ry="10" fill="#FFFDF9" stroke={OUTLINE} strokeWidth="3.2" />
      <ellipse cx="164" cy="240" rx="5" ry="3.5" fill="#F9A8B8" />
      <circle cx="159" cy="234" r="1.8" fill="#F9A8B8" />
      <circle cx="164" cy="232" r="1.8" fill="#F9A8B8" />
      <circle cx="169" cy="234" r="1.8" fill="#F9A8B8" />

      {/* Ears */}
      <path d="M 78 86 C 72 62 76 46 86 44 C 95 48 102 64 104 76 Z" fill="url(#tuanMask)" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 172 86 C 178 62 174 46 164 44 C 155 48 148 64 146 76 Z" fill="url(#tuanMask)" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 83 79 C 81 66 84 56 89 54 C 94 58 97 67 98 75 Z" fill="#F7A6B2" />
      <path d="M 167 79 C 169 66 166 56 161 54 C 156 58 153 67 152 75 Z" fill="#F7A6B2" />

      {/* Fluffy sticker head with cheek tufts */}
      <path
        d="M 125 56
           C 155 56 178 74 182 100
           L 188 106 L 182 114
           L 188 122 L 179 128
           C 172 148 152 158 125 158
           C 98 158 78 148 71 128
           L 62 122 L 68 114
           L 62 106 L 68 100
           C 72 74 95 56 125 56 Z"
        fill="url(#tuanBody)"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Bi-color Ragdoll mask (soft rounded patches around eyes) */}
      <path
        d="M 74 96 C 78 78 96 64 114 64 L 116 98 C 110 110 98 122 82 122 C 74 118 71 108 74 96 Z"
        fill="url(#tuanMask)"
        opacity="0.72"
      />
      <path
        d="M 176 96 C 172 78 154 64 136 64 L 134 98 C 140 110 152 122 168 122 C 176 118 179 108 176 96 Z"
        fill="url(#tuanMask)"
        opacity="0.72"
      />
      {/* White inverted-V blaze */}
      <path d="M 125 60 L 113 96 L 108 128 L 142 128 L 137 96 Z" fill="#FFFDF9" />

      {/* Pink triangle nose */}
      <path d="M 120 120 L 130 120 L 125 126 Z" fill="#F48B9B" stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />

      {/* Expression */}
      {renderExpression({
        mood,
        eyeLX: 100, eyeLY: 108,
        eyeRX: 150, eyeRY: 108,
        eyeR: 11.5,
        noseX: 125, mouthY: 126,
        eyeColor: '#5AA9E6',
        browColor: OUTLINE,
      })}

      {/* Crisp sticker whiskers */}
      <path d="M 80 118 L 54 114" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 80 126 L 54 128" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 170 118 L 196 114" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 170 126 L 196 128" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

// ============ British Shorthair Cat (蓝蓝) — Matching lanlan_happy.webp ============
function BritishCat({ mood }: { mood: string }) {
  return (
    <g>
      <defs>
        <linearGradient id="lanHead" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9EB0C7" />
          <stop offset="65%" stopColor="#8496AE" />
          <stop offset="100%" stopColor="#6D7E96" />
        </linearGradient>
        <linearGradient id="lanBody" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#94A6BE" />
          <stop offset="100%" stopColor="#72839B" />
        </linearGradient>
      </defs>

      {/* Soft shadow */}
      <ellipse cx="125" cy="250" rx="58" ry="8" fill={OUTLINE} opacity="0.08" />

      {/* Striped curled tail on the right */}
      <path
        d="M 164 218 C 195 218 214 236 196 248 C 180 256 158 242 154 232 Z"
        fill="#7C8EA6"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path d="M 174 222 Q 178 232 172 242" stroke="#5A6B82" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M 188 228 Q 192 238 186 246" stroke="#5A6B82" strokeWidth="4" fill="none" strokeLinecap="round" />

      {/* Chubby round sitting body */}
      <path
        d="M 78 202 C 76 174 90 160 125 160 C 160 160 174 174 172 202 C 172 230 160 247 125 247 C 90 247 78 230 78 202 Z"
        fill="url(#lanBody)"
        stroke={OUTLINE}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      {/* Lighter silver-blue chest fluff */}
      <path
        d="M 94 162 C 92 174 102 184 125 186 C 148 184 158 174 156 162 Z"
        fill="#CBD5E1"
        opacity="0.8"
      />

      {/* Cute stubby paws */}
      <ellipse cx="102" cy="242" rx="13" ry="8.5" fill="#94A6BE" stroke={OUTLINE} strokeWidth="3.2" />
      <ellipse cx="148" cy="242" rx="13" ry="8.5" fill="#94A6BE" stroke={OUTLINE} strokeWidth="3.2" />

      {/* Ears */}
      <path d="M 78 86 C 74 64 78 50 88 48 C 96 52 102 66 104 76 Z" fill="#8D9FB7" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 172 86 C 176 64 172 50 162 48 C 154 52 148 66 146 76 Z" fill="#8D9FB7" stroke={OUTLINE} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M 83 80 C 82 68 85 59 90 57 C 94 61 97 68 98 75 Z" fill="#F7A6B2" />
      <path d="M 167 80 C 168 68 165 59 160 57 C 156 61 153 68 152 75 Z" fill="#F7A6B2" />

      {/* Extra-round chubby British Shorthair head */}
      <ellipse cx="125" cy="112" rx="60" ry="52" fill="url(#lanHead)" stroke={OUTLINE} strokeWidth="3.5" />

      {/* Subtle forehead tabby marks like sticker */}
      <path d="M 114 70 L 116 78 M 125 68 L 125 77 M 136 70 L 134 78" stroke="#64748B" strokeWidth="3" strokeLinecap="round" opacity="0.45" />

      {/* Lighter muzzle/chin area */}
      <ellipse cx="125" cy="134" rx="36" ry="20" fill="#CBD5E1" opacity="0.55" />

      {/* Cute pink nose */}
      <path d="M 120 120 L 130 120 L 125 126 Z" fill="#F48B9B" stroke={OUTLINE} strokeWidth="1.5" strokeLinejoin="round" />

      {/* Expression */}
      {renderExpression({
        mood,
        eyeLX: 100, eyeLY: 111,
        eyeRX: 150, eyeRY: 111,
        eyeR: 12,
        noseX: 125, mouthY: 126,
        eyeColor: '#F59E0B',
        browColor: OUTLINE,
      })}

      {/* Crisp sticker whiskers */}
      <path d="M 78 120 L 52 116" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 78 127 L 52 129" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 172 120 L 198 116" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 172 127 L 198 129" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

// ============ Expression / Mood System ============

export function getExpression(pet: Pet): string {
  if (pet.isSick || pet.health < 40) return 'sick';
  if (pet.hunger > 65 || pet.thirst > 65) return 'hungry';
  if (pet.cleanliness < 40) return 'dirty';
  if (pet.happiness >= 80) return 'happy';
  return 'idle';
}

export function getMoodLabel(pet: Pet): string {
  const mood = getExpression(pet);
  const labels: Record<string, string> = {
    sick: '不太舒服',
    hungry: '有点饿',
    dirty: '有点脏',
    happy: '开心',
    idle: '呆呆的',
  };
  return labels[mood] || '呆呆的';
}

export function PetSVG({ pet, size = 250, showAccessories = true }: PetSVGProps) {
  const mood = getExpression(pet);
  return (
    <svg
      viewBox="0 0 250 270"
      width={size}
      height={size * (270 / 250)}
      className="select-none"
    >
      {pet.breed === 'ragdoll' ? <RagdollCat mood={mood} /> : <BritishCat mood={mood} />}
      {showAccessories && (
        <>
          {renderClothes(pet.accessories.clothes)}
          {renderHat(pet.accessories.hat)}
          {renderItem(pet.accessories.item)}
        </>
      )}
    </svg>
  );
}
