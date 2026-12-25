import { useState } from 'react';
import type { AppState, TalentScore } from '@/types';
import { Card, Button } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { MascotSVG } from '@/components/MascotSVG';
import { talentQuestions } from '@/lib/content';
import type { TalentQuestion } from '@/lib/content';
import { updateState } from '@/lib/syncEngine';
import { Radar, RotateCcw } from 'lucide-react';

interface TalentPageProps {
  state: AppState;
}

const dimensionLabels: Record<keyof TalentScore, string> = {
  language: '语文',
  math: '数学',
  english: '英语',
  memory: '记忆',
  logic: '逻辑',
  creativity: '创意',
  music: '音乐',
  sports: '运动',
};

export function TalentPage({ state }: TalentPageProps) {
  const [phase, setPhase] = useState<'menu' | 'quiz' | 'result'>('menu');
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  if (phase === 'menu') {
    return (
      <div className="space-y-4">
        <PageBanner
          title="天赋雷达"
          subtitle="发现你的闪光优势与成长方向"
          theme="violet"
          mood="welcome"
          icon={<Radar size={15} />}
        />

        {state.talentAssessmentDone ? (
          <TalentRadarChart scores={state.talent} onRedo={() => { setPhase('quiz'); setQIdx(0); setAnswers({}); }} />
        ) : (
          <Card className="p-6 text-center">
            <MascotSVG mood="welcome" size={112} className="animate-mascot-float mx-auto mb-2" />
            <div className="font-black text-xl text-slate-800">天赋测评</div>
            <div className="text-sm text-slate-400 mt-2 mb-4">
              回答 8 个小问题，发现自己的天赋所在！
            </div>
            <Button variant="success" onClick={() => setPhase('quiz')}>开始测评</Button>
          </Card>
        )}
      </div>
    );
  }

  if (phase === 'result') {
    const scores = computeScores(answers);
    return (
      <div className="space-y-4">
        <TalentRadarChart
          scores={scores}
          onRedo={() => { setPhase('menu'); }}
          onSave={() => {
            updateState((s) => {
              s.talent = scores;
              s.talentAssessmentDone = true;
            });
            setPhase('menu');
          }}
          isNew
        />
      </div>
    );
  }

  // Quiz
  const q: TalentQuestion = talentQuestions[qIdx];
  const handleAnswer = (score: number) => {
    const newAnswers = { ...answers, [q.id]: score };
    setAnswers(newAnswers);
    if (qIdx + 1 < talentQuestions.length) {
      setQIdx(qIdx + 1);
    } else {
      const scores = computeScores(newAnswers);
      updateState((s) => {
        s.talent = scores;
        s.talentAssessmentDone = true;
      });
      setPhase('result');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Radar className="text-violet-500" size={24} />
        <span className="text-sm text-gray-400">{qIdx + 1} / {talentQuestions.length}</span>
      </div>
      <Card className="p-6">
        <div className="text-center mb-6">
          <div className="text-lg font-bold text-gray-800 mb-3">{q.question}</div>
        </div>
        <div className="space-y-3">
          {q.options.map((opt) => (
            <button
              key={opt.text}
              onClick={() => handleAnswer(opt.score)}
              className="w-full p-4 rounded-2xl border-2 border-slate-200 border-b-4 border-b-slate-300 hover:border-[#CE82FF] hover:bg-[#FAF5FF] font-extrabold text-slate-700 active:translate-y-[2px] active:border-b-2 transition-all"
            >
              {opt.text}
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}

function computeScores(answers: Record<string, number>): TalentScore {
  const scores: TalentScore = {
    language: 0, math: 0, english: 0, memory: 0, logic: 0, creativity: 0, music: 0, sports: 0,
  };
  for (const q of talentQuestions) {
    scores[q.dimension] += answers[q.id] || 0;
  }
  return scores;
}

function TalentRadarChart({
  scores,
  onRedo,
  onSave,
  isNew,
}: {
  scores: TalentScore;
  onRedo: () => void;
  onSave?: () => void;
  isNew?: boolean;
}) {
  const dimensions = Object.keys(dimensionLabels) as (keyof TalentScore)[];
  const maxScore = 10;
  const center = 150;
  const radius = 110;

  const getPoint = (idx: number, value: number) => {
    const angle = (Math.PI * 2 * idx) / dimensions.length - Math.PI / 2;
    const r = (value / maxScore) * radius;
    return { x: center + r * Math.cos(angle), y: center + r * Math.sin(angle) };
  };

  const polygonPoints = dimensions.map((d, i) => {
    const p = getPoint(i, scores[d]);
    return `${p.x},${p.y}`;
  }).join(' ');

  // Find top talent
  const sorted = dimensions.sort((a, b) => scores[b] - scores[a]);
  const topTalent = sorted[0];

  return (
    <>
      <Card className="p-4">
        <div className="text-center mb-3">
          <div className="font-bold text-gray-800">你的天赋画像</div>
        </div>
        <div className="flex justify-center">
          <svg viewBox="0 0 300 300" width="280" height="280">
            {/* Grid circles */}
            {[0.25, 0.5, 0.75, 1].map((ratio) => (
              <circle
                key={ratio}
                cx={center}
                cy={center}
                r={radius * ratio}
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="1"
              />
            ))}
            {/* Axis lines */}
            {dimensions.map((_, i) => {
              const p = getPoint(i, maxScore);
              return <line key={i} x1={center} y1={center} x2={p.x} y2={p.y} stroke="#E5E7EB" strokeWidth="1" />;
            })}
            {/* Score polygon */}
            <polygon
              points={polygonPoints}
              fill="rgba(139, 92, 246, 0.2)"
              stroke="#8B5CF6"
              strokeWidth="2"
            />
            {/* Score points */}
            {dimensions.map((d, i) => {
              const p = getPoint(i, scores[d]);
              return <circle key={d} cx={p.x} cy={p.y} r="4" fill="#8B5CF6" />;
            })}
            {/* Labels */}
            {dimensions.map((d, i) => {
              const p = getPoint(i, maxScore * 1.18);
              return (
                <text
                  key={d}
                  x={p.x}
                  y={p.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="12"
                  fill="#6B7280"
                  fontWeight="500"
                >
                  {dimensionLabels[d]}
                </text>
              );
            })}
          </svg>
        </div>
        <div className="mt-3 bg-violet-50 rounded-xl p-3 text-center">
          <div className="text-sm text-violet-700">
            最强天赋：<span className="font-bold">{dimensionLabels[topTalent]}</span> ({scores[topTalent]}分)
          </div>
        </div>
      </Card>

      {/* Score table */}
      <Card className="p-4">
        <div className="grid grid-cols-2 gap-2">
          {dimensions.map((d) => (
            <div key={d} className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2">
              <span className="text-sm text-gray-600">{dimensionLabels[d]}</span>
              <span className="font-bold text-violet-600">{scores[d]}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="flex gap-2">
        {isNew && onSave && (
          <Button className="flex-1" onClick={onSave}>保存结果</Button>
        )}
        <Button variant="secondary" onClick={onRedo} className={isNew ? '' : 'w-full'}>
          <RotateCcw size={16} className="mr-1" /> 重新测评
        </Button>
      </div>
    </>
  );
}
