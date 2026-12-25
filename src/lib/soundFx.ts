/**
 * 轻量级 Web Audio 合成音效（零外部音频文件依赖，纯前端离线可用）
 * 参考 Duolingo 的正向即时反馈：答对清脆叮咚、连击升调、通关和弦。
 */

let audioCtx: AudioContext | null = null;
const MUTE_KEY = 'xxs_sound_muted';

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    /* ignore */
  }
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isSoundMuted()) return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, startOffset: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.12) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** 答对一题：清脆双音叮咚 */
export function playCorrectSound(streak = 1) {
  const boost = Math.min(streak - 1, 4) * 35;
  playTone(523.25 + boost, 0, 0.12, 'triangle', 0.14);
  playTone(659.25 + boost, 0.08, 0.18, 'triangle', 0.14);
}

/** 答错：温和提示低音（不刺耳） */
export function playWrongSound() {
  playTone(260, 0, 0.14, 'sine', 0.08);
  playTone(220, 0.1, 0.18, 'sine', 0.07);
}

/** 通关 / 解锁勋章：欢快三和弦 */
export function playCelebrateSound() {
  playTone(523.25, 0, 0.14, 'triangle', 0.14);
  playTone(659.25, 0.09, 0.14, 'triangle', 0.14);
  playTone(783.99, 0.18, 0.24, 'triangle', 0.15);
  playTone(1046.5, 0.27, 0.34, 'triangle', 0.14);
}
