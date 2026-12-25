import { useState } from 'react';
import { Card, Button } from '@/components/ui';
import { MascotSVG } from '@/components/MascotSVG';
import { Sun, Droplets, RotateCcw } from 'lucide-react';

/**
 * 互动科学实验室（BrainPOP / Brilliant 风格）
 * 把二年级科学探究变成可以亲手拖滑块、做对照实验的动画实验台。
 */
export function ScienceLabTab() {
  const [exp, setExp] = useState<'shadow' | 'capillary'>('shadow');

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          onClick={() => setExp('shadow')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl text-xs font-extrabold transition-all ${
            exp === 'shadow'
              ? 'bg-[#FF9600] text-white border-b-4 border-[#D97E00]'
              : 'bg-white text-slate-600 border-2 border-slate-200'
          }`}
        >
          <Sun size={14} /> 太阳与影子实验
        </button>
        <button
          onClick={() => setExp('capillary')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl text-xs font-extrabold transition-all ${
            exp === 'capillary'
              ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]'
              : 'bg-white text-slate-600 border-2 border-slate-200'
          }`}
        >
          <Droplets size={14} /> 会喝水的纸巾实验
        </button>
      </div>

      {exp === 'shadow' ? <ShadowExperiment /> : <CapillaryExperiment />}
    </div>
  );
}

/* -------------------- 实验 1：太阳高度与影子变化 -------------------- */
function ShadowExperiment() {
  const [hour, setHour] = useState(8); // 8 ~ 17

  // t: -1 (8:00 东边低) -> 0 (12:30 头顶最高) -> +1 (17:00 西边低)
  const norm = (hour - 12.5) / 4.5;
  const sunX = 160 + norm * 115;
  const sunY = 26 + norm * norm * 56;
  // 影子在太阳反方向，越低越长
  const shadowLen = Math.round(14 + Math.abs(norm) * 76);
  const shadowDir = norm <= 0 ? 1 : -1; // 太阳在东(左)时影子向右(西)
  const shadowX2 = 160 + shadowDir * shadowLen;

  const timeLabel = `${Math.floor(hour)}:${hour % 1 === 0 ? '00' : '30'}`;
  const conclusion =
    Math.abs(norm) < 0.2
      ? '中午太阳升得最高，影子缩成短短的一小团！'
      : norm < 0
        ? '早上太阳在东边，影子拉得长长的，指向西边。'
        : '傍晚太阳快落到西边，影子又变长啦，指向东边。';

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center gap-2.5">
        <MascotSVG mood="cheer" size={50} />
        <div>
          <div className="font-extrabold text-slate-800 text-sm">拖动时间滑块，观察太阳和影子的秘密</div>
          <div className="text-xs text-slate-400">看看一天里影子什么时候最短、指向哪里？</div>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-[#FFD07F] bg-gradient-to-b from-[#DFF5FF] via-[#FFF9E6] to-[#E9F9DB] p-3">
        <svg viewBox="0 0 320 155" className="w-full h-40 select-none">
          {/* Sky labels */}
          <text x="20" y="18" fontSize="10" fontWeight="bold" fill="#64748B">东边</text>
          <text x="280" y="18" fontSize="10" fontWeight="bold" fill="#64748B">西边</text>
          {/* Sun arc guide */}
          <path d="M 45 85 Q 160 -15 275 85" fill="none" stroke="#FCD34D" strokeWidth="2" strokeDasharray="4 4" />
          {/* Sun */}
          <circle cx={sunX} cy={sunY} r="15" fill="#FFC800" stroke="#F59E0B" strokeWidth="2" />
          <line x1={sunX} y1={sunY + 18} x2="160" y2="112" stroke="#FDE047" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
          {/* Ground */}
          <rect x="0" y="128" width="320" height="27" fill="#BBF7D0" />
          {/* Shadow */}
          <line x1="160" y1="130" x2={shadowX2} y2="130" stroke="#334155" strokeWidth="7" strokeLinecap="round" opacity="0.45" />
          {/* Little tree / pole */}
          <rect x="157" y="96" width="6" height="34" rx="2" fill="#92400E" />
          <circle cx="160" cy="86" r="16" fill="#22C55E" stroke="#16A34A" strokeWidth="2" />
        </svg>

        <div className="flex items-center justify-between text-xs font-extrabold text-[#B85D00] mt-1">
          <span>当前时间：{timeLabel}</span>
          <span>影子长度：{shadowLen} 厘米（模拟）</span>
        </div>
      </div>

      <div>
        <input
          type="range"
          min={8}
          max={17}
          step={0.5}
          value={hour}
          onChange={(e) => setHour(Number(e.target.value))}
          className="w-full accent-[#FF9600]"
        />
        <div className="flex justify-between text-[11px] font-bold text-slate-400">
          <span>早上 8:00</span>
          <span>中午 12:30</span>
          <span>傍晚 17:00</span>
        </div>
      </div>

      <div className="bg-[#FFF8EB] border border-[#FFD07F] rounded-2xl p-3 text-xs font-bold text-[#9A5B00]">
        🔬 科学发现：{conclusion}
      </div>
    </Card>
  );
}

/* -------------------- 实验 2：毛细现象对照实验 -------------------- */
const MATERIALS = [
  { id: 'paper', name: '厨房纸巾', climbs: true, desc: '纸巾里有很多极细的小缝隙，像微小吸管！' },
  { id: 'cotton', name: '棉线绳', climbs: true, desc: '棉纤维中间也有细细的小通道，水能慢慢爬上去！' },
  { id: 'plastic', name: '光滑塑料条', climbs: false, desc: '塑料表面又密又光滑，没有吸水的小缝隙，水爬不动。' },
  { id: 'foil', name: '金属铝箔片', climbs: false, desc: '铝箔不透水也没有毛细孔，蓝水一滴也过不去。' },
] as const;

function CapillaryExperiment() {
  const [matId, setMatId] = useState<string>('paper');
  const [running, setRunning] = useState(false);

  const mat = MATERIALS.find((m) => m.id === matId) ?? MATERIALS[0];
  const transfer = running && mat.climbs;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-extrabold text-slate-800 text-sm">毛细现象对照实验 · 选材料放进杯子</div>
          <div className="text-xs text-slate-400">每次只换一种桥梁材料，猜猜水能不能爬进空杯子？</div>
        </div>
        <button
          onClick={() => setRunning(false)}
          className="text-xs font-bold text-slate-400 hover:text-slate-600 inline-flex items-center gap-1"
        >
          <RotateCcw size={12} /> 重置
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {MATERIALS.map((m) => (
          <button
            key={m.id}
            onClick={() => { setMatId(m.id); setRunning(false); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border-2 transition-all ${
              matId === m.id
                ? 'bg-[#DFF5FF] border-[#1CB0F6] text-[#0B6FA4]'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>

      {/* SVG 杯子实验台 */}
      <div className="rounded-2xl border-2 border-[#9ADCFB] bg-[#F0FAFF] p-3">
        <svg viewBox="0 0 300 130" className="w-full h-32 select-none">
          {/* Left full cup */}
          <rect x="45" y="45" width="56" height="70" rx="6" fill="white" stroke="#64748B" strokeWidth="2.5" />
          <rect
            x="48"
            y={transfer ? 75 : 58}
            width="50"
            height={transfer ? 37 : 54}
            rx="3"
            fill="#38BDF8"
            className="transition-all duration-700"
          />
          <text x="73" y="126" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#475569">蓝水杯</text>

          {/* Right empty cup */}
          <rect x="199" y="45" width="56" height="70" rx="6" fill="white" stroke="#64748B" strokeWidth="2.5" />
          <rect
            x="202"
            y={transfer ? 90 : 112}
            width="50"
            height={transfer ? 22 : 0}
            rx="3"
            fill="#38BDF8"
            className="transition-all duration-700"
          />
          <text x="227" y="126" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#475569">空杯子</text>

          {/* Bridge material */}
          <path
            d="M 73 85 Q 150 5 227 85"
            fill="none"
            stroke={mat.climbs ? (transfer ? '#0284C7' : '#F1F5F9') : '#CBD5E1'}
            strokeWidth="12"
            strokeLinecap="round"
            className="transition-colors duration-700"
          />
          <path
            d="M 73 85 Q 150 5 227 85"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="1.5"
            strokeDasharray={mat.climbs ? '2 2' : 'none'}
          />
        </svg>
      </div>

      <Button variant="primary" className="w-full" onClick={() => setRunning(true)}>
        {running ? '再观察一遍' : `把「${mat.name}」放进去开始实验`}
      </Button>

      {running && (
        <div className={`rounded-2xl p-3 text-xs font-bold border ${
          mat.climbs
            ? 'bg-[#E9F9DB] border-[#B6EC8B] text-[#3B8C00]'
            : 'bg-[#FFF5CC] border-[#FFE066] text-[#9A5B00]'
        }`}>
          {mat.climbs ? '💧 成功爬过去啦！' : '🛑 水没有爬过去：'}{mat.desc}
        </div>
      )}
    </Card>
  );
}
