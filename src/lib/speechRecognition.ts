/**
 * 浏览器语音识别（跟读打分用）
 *
 * 为什么不用云端 whisper：
 *  - Supabase 上的 whisper-transcribe 函数实际从未部署，调用必然失败。
 *  - Web Speech Recognition 是纯前端、零成本、无需后端，
 *    而且在 Android/鸿蒙的 Chromium 内核里支持度比 iOS 好。
 *  - 识别出来的文字交给本地 scoreSpeech() 做编辑距离打分，完全离线。
 *
 * 注意：识别质量依赖网络（多数实现走云端引擎），但代码层面不需要我们部署任何服务。
 */

// Web Speech API 的类型声明（TS 标准库未内置）
interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}
interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}
interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}
interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** 当前环境是否支持语音识别 */
export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export type ListenResult = {
  ok: boolean;
  transcript: string;
  reason?: 'unsupported' | 'no-speech' | 'not-allowed' | 'network' | 'aborted' | 'error';
  message?: string;
};

export type ListenHandle = {
  /** 停止收音并返回最终结果 */
  stop: () => Promise<ListenResult>;
  /** 立刻取消，不产生结果 */
  cancel: () => void;
  /** 实时中间结果回调 */
  onInterim?: (text: string) => void;
};

/**
 * 开始监听一次英文朗读。最多 durationMs 后自动停止。
 * 返回一个句柄，调用 .stop() 拿最终识别文本。
 */
export function startListening(
  opts: { lang?: string; durationMs?: number; continuous?: boolean } = {},
): ListenHandle | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.lang = opts.lang ?? 'en-US';
  rec.continuous = opts.continuous ?? false;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  let finalText = '';
  let lastInterim = '';
  let settled = false;
  let sawAny = false;
  let resolveFn: ((r: ListenResult) => void) | null = null;
  let errReason: ListenResult['reason'] = 'error';
  let errMsg = '';

  const promise = new Promise<ListenResult>((resolve) => {
    resolveFn = resolve;
  });

  const settle = (r: ListenResult) => {
    if (settled) return;
    settled = true;
    if (timer) clearTimeout(timer);
    resolveFn?.(r);
  };

  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      const txt = r[0]?.transcript ?? '';
      if (r.isFinal) {
        finalText += txt;
        sawAny = true;
      } else {
        interim += txt;
      }
    }
    if (interim) {
      lastInterim = interim;
      handle.onInterim?.(interim);
    }
    if (!sawAny && interim) sawAny = true;
  };

  rec.onerror = (e) => {
    const code = e.error;
    if (code === 'no-speech') {
      errReason = 'no-speech';
      errMsg = '没有听到声音，靠近麦克风再试一次';
    } else if (code === 'not-allowed' || code === 'service-not-allowed') {
      errReason = 'not-allowed';
      errMsg = '麦克风权限被拒绝，请允许后重试';
    } else if (code === 'network') {
      errReason = 'network';
      errMsg = '语音识别需要联网，请检查网络';
    } else if (code === 'aborted') {
      errReason = 'aborted';
      errMsg = '已取消';
    } else {
      errReason = 'error';
      errMsg = `识别出错（${code}）`;
    }
  };

  rec.onend = () => {
    if (settled) return;
    const text = (finalText.trim() || lastInterim.trim());
    const isZh = (opts.lang ?? 'en-US').toLowerCase().startsWith('zh');
    if (text) {
      settle({ ok: true, transcript: text });
    } else {
      settle({
        ok: false,
        transcript: '',
        reason: errReason === 'error' && sawAny ? 'no-speech' : errReason,
        message: errMsg || (isZh ? '没有识别到声音，靠近麦克风再说一遍哦' : '没有识别到英文，请再试一次'),
      });
    }
  };

  const timer = window.setTimeout(() => {
    try { rec.stop(); } catch { /* noop */ }
  }, opts.durationMs ?? 6000);

  const handle: ListenHandle = {
    stop: () => {
      try { rec.stop(); } catch { /* noop */ }
      return promise;
    },
    cancel: () => {
      settled = true;
      if (timer) clearTimeout(timer);
      try { rec.abort(); } catch { /* noop */ }
      resolveFn?.({ ok: false, transcript: '', reason: 'aborted', message: '已取消' });
    },
  };

  try {
    rec.start();
  } catch (err) {
    settle({ ok: false, transcript: '', reason: 'error', message: String(err) });
    return handle;
  }

  return handle;
}
