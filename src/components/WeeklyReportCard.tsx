import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppState } from '@/types';
import { buildWeeklyReport, type WeeklyReport } from '@/lib/weeklyReport';

/**
 * 本周学习报告长图 —— 纯 Canvas 2D 手绘，零第三方依赖。
 *
 * 为什么不引 html2canvas：
 *  1. 不新增依赖，不影响现有构建与发布链路；
 *  2. 版式固定，手绘完全可控，不受 Tailwind 样式改动影响；
 *  3. 输出尺寸精确（1080×1350，4:5，微信朋友圈与小红书通用）。
 */

const W = 1080;
const H = 1350;
const PAD = 64;
const FONT = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function text(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight: number | string = 400,
  align: CanvasTextAlign = 'left',
) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function drawReport(canvas: HTMLCanvasElement, report: WeeklyReport, childName: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = W;
  canvas.height = H;

  // 背景
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#FFFDF7');
  bg.addColorStop(1, '#FFF2DC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 顶部装饰
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(W - 90, 60, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // 顶部品牌行
  text(ctx, '小星星学习岛', PAD, 84, 28, '#B45309', 700);
  text(ctx, report.weekText, W - PAD, 84, 26, '#94A3B8', 500, 'right');

  // 标题
  const name = (childName || '小朋友').trim();
  text(ctx, `${name} 的`, PAD, 178, 38, '#64748B', 600);
  text(ctx, '本周学习报告', PAD, 258, 72, '#1E293B', 800);

  // 三张数字卡
  const cardGap = 24;
  const cardW = (W - PAD * 2 - cardGap * 2) / 3;
  const cardY = 320;
  const cardH = 196;

  const cards = [
    { value: String(report.totalAnswered), unit: '道', label: '本周答题' },
    { value: String(report.accuracy), unit: '%', label: '正确率' },
    { value: String(report.newMastered), unit: '道', label: '新掌握' },
  ];

  cards.forEach((c, i) => {
    const x = PAD + i * (cardW + cardGap);
    ctx.save();
    ctx.shadowColor = 'rgba(180, 130, 60, 0.10)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, x, cardY, cardW, cardH, 28);
    ctx.fill();
    ctx.restore();

    text(ctx, c.value, x + cardW / 2, cardY + 108, 84, '#0F172A', 800, 'center');
    // 单位：必须用数字本身的字号测量宽度，否则偏移量会算小、单位压到数字上
    ctx.font = `800 84px ${FONT}`;
    const vw = ctx.measureText(c.value).width;
    text(ctx, c.unit, x + cardW / 2 + vw / 2 + 8, cardY + 108, 30, '#94A3B8', 600, 'left');
    text(ctx, c.label, x + cardW / 2, cardY + 162, 28, '#94A3B8', 500, 'center');
  });

  // 各科表现
  text(ctx, '各科表现', PAD, 596, 32, '#334155', 800);

  const rowTop = 640;
  const rowH = 90;
  const barX = PAD + 148;
  const barW = W - PAD - 148 - PAD - 96;
  const barH = 24;

  report.subjects.forEach((s, i) => {
    const y = rowTop + i * rowH;
    text(ctx, s.label, PAD, y + 34, 30, '#475569', 600);

    // 轨道
    ctx.fillStyle = '#F1F5F9';
    roundRect(ctx, barX, y + 20, barW, barH, barH / 2);
    ctx.fill();

    // 进度
    const ratio = s.total > 0 ? Math.max(0.02, s.acc / 100) : 0;
    if (ratio > 0) {
      ctx.fillStyle = s.color;
      roundRect(ctx, barX, y + 20, barW * ratio, barH, barH / 2);
      ctx.fill();
    }

    text(
      ctx,
      s.total > 0 ? `${s.acc}%` : '—',
      W - PAD,
      y + 42,
      30,
      s.total > 0 ? '#334155' : '#CBD5E1',
      700,
      'right',
    );
  });

  // 评语卡
  const noteY = 1040;
  const noteH = 176;
  ctx.fillStyle = '#FFF7E6';
  roundRect(ctx, PAD, noteY, W - PAD * 2, noteH, 28);
  ctx.fill();

  ctx.fillStyle = '#F59E0B';
  roundRect(ctx, PAD + 36, noteY + 40, 8, noteH - 80, 4);
  ctx.fill();

  text(ctx, report.headline, PAD + 68, noteY + 78, 40, '#92400E', 800);
  if (report.detail) {
    text(ctx, report.detail, PAD + 68, noteY + 128, 30, '#B45309', 500);
  }

  // 底部
  const footY = H - 64;
  text(ctx, `数据截至 ${report.weekEnd}`, PAD, footY, 26, '#94A3B8', 500);
  text(ctx, '每天 20 分钟 · 一天不断', W - PAD, footY, 26, '#B45309', 700, 'right');
}

async function exportPng(canvas: HTMLCanvasElement, filename: string, preferShare: boolean) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return false;

  const file = new File([blob], filename, { type: 'image/png' });

  type NavWithShare = Navigator & {
    canShare?: (data: { files?: File[] }) => boolean;
    share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
  };
  const nav = navigator as NavWithShare;

  if (preferShare && nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: '本周学习报告' });
      return true;
    } catch {
      // 用户取消或系统不支持，回落到下载
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  // 立刻 revoke 在部分浏览器会把下载打断（存出 0 字节），留一点时间再回收
  window.setTimeout(() => URL.revokeObjectURL(url), 160);
  return true;
}

export function WeeklyReportCard({ state }: { state: AppState }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState('');

  // state 每变一次才重算；不然每次渲染都生成新对象，useEffect 会被反复触发重绘
  const report = useMemo(() => buildWeeklyReport(state), [state]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawReport(canvas, report, state.childName);
  }, [report, state.childName]);

  useEffect(() => {
    render();
  }, [render]);

  const filename = `小星星周报_${report.weekStart}.png`;

  const handleSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    const ok = await exportPng(canvas, filename, false);
    setBusy(false);
    setHint(ok ? '已保存到相册或下载目录' : '生成失败，请重试');
    window.setTimeout(() => setHint(''), 2600);
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    const ok = await exportPng(canvas, filename, true);
    setBusy(false);
    setHint(ok ? '已唤起分享' : '当前设备不支持直接分享，已改为保存');
    window.setTimeout(() => setHint(''), 2600);
  };

  return (
    <div className="rounded-3xl border border-amber-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="text-sm font-extrabold text-slate-700">本周学习报告</div>
          <div className="mt-0.5 text-[11px] text-slate-400">{report.weekText}</div>
        </div>
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
          可保存 · 可分享
        </span>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full rounded-2xl border border-amber-100"
        style={{ aspectRatio: `${W} / ${H}` }}
      />

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handleSave}
          disabled={busy}
          className="rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          保存图片
        </button>
        <button
          type="button"
          onClick={handleShare}
          disabled={busy}
          className="rounded-xl border border-amber-300 bg-white py-2.5 text-sm font-bold text-amber-700 disabled:opacity-60"
        >
          分享给家人
        </button>
      </div>

      {hint ? <div className="mt-2 text-center text-[11px] text-slate-400">{hint}</div> : null}
    </div>
  );
}
