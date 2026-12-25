import { useState, useRef, useEffect, useMemo } from 'react';
import { Card, Button, StarBadge } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { VoiceRecorder, isRecordingSupported, type RecordingResult } from '@/lib/voiceUtils';
import { useBank } from '@/lib/bank';
import type { BankWord, BankSentence } from '@/lib/bank';
import { recordAnswer, subjectStarStatus } from '@/lib/useAppState';
import type { AppState } from '@/types';
import { scoreSpeechDetailed, type SpeechDetail } from '@/lib/scoreUtils';
import { Languages, Mic, Square, Play, RotateCcw, Clock, Volume2, ChevronLeft, ChevronRight, VolumeX } from 'lucide-react';
import { speakText, primeVoices, hasEnglishVoice } from '@/lib/speech';
import { startListening, isSpeechRecognitionSupported, type ListenHandle, type ListenResult } from '@/lib/speechRecognition';
import { SpellingTab } from '@/components/SpellingTab';
import { TypingTab } from '@/components/TypingTab';
import { PhonicsTab } from '@/components/PhonicsTab';
import { STAR_VALUE_MAIN, STAR_VALUE_REVIEW } from '@/lib/economy';
import { playCorrectSound, playWrongSound } from '@/lib/soundFx';
import { masteryOf, pickByPriority } from '@/lib/itemMemory';
import { getState, updateState } from '@/lib/syncEngine';
import { todayStr } from '@/lib/defaultState';

const MAX_RECORD_MS = 6000;
const WORDS_PER_PAGE = 20;
const WORDS_DAILY_PAID = 6;

interface EnglishPageProps {
  state: AppState;
  familyCode: string;
}

type EnglishTab = 'words' | 'phonics' | 'sentences' | 'spelling' | 'typing';

export function EnglishPage({ state, familyCode }: EnglishPageProps) {
  const { data, loading, error } = useBank();
  const [tab, setTab] = useState<EnglishTab>('words');
  // null = 还在检测；false = 这台设备没有英语语音
  const [voiceMissing, setVoiceMissing] = useState<boolean | null>(null);
  // 本轮（本页面停留期间）刚拿到的星星，用来给即时反馈
  const [roundStars, setRoundStars] = useState(0);

  const status = subjectStarStatus(state, 'english');

  useEffect(() => {
    // 提前把语音列表拉起来（iOS/鸿蒙首次是异步的）
    void primeVoices(3000);
    void hasEnglishVoice().then((ok) => setVoiceMissing(!ok));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-gray-400 text-sm">题库加载中...</div>
      </div>
    );
  }
  if (error || !data) {
    return <div className="text-center py-20 text-rose-500 text-sm">{error || '题库加载失败'}</div>;
  }

  const tabs: { id: EnglishTab; label: string }[] = [
    { id: 'words', label: '单词' },
    { id: 'phonics', label: '自然拼读' },
    { id: 'sentences', label: '句型跟读' },
    { id: 'spelling', label: '拼写默写' },
    { id: 'typing', label: '打字指法' },
  ];

  return (
    <div className="space-y-4">
      <PageBanner
        title="趣味英语"
        subtitle="听读单词 · 自然拼读 · 跟读拼写"
        theme="orange"
        mood="cheer"
        icon={<Languages size={15} />}
        right={<StarBadge amount={state.stars} size="sm" />}
      />

      {/* 今日英语星星进度：让孩子随时看到还差几颗 */}
      <div className="flex items-center gap-2 text-xs bg-white border-2 border-slate-200 rounded-2xl px-3.5 py-2">
        <span className="font-bold text-slate-500">今天英语已得</span>
        <span className="font-extrabold text-[#B85D00]">{status.earned} / {status.cap} ⭐</span>
        {status.remaining > 0 ? (
          <span className="text-slate-400 font-medium">还能拿 {status.remaining} 颗</span>
        ) : (
          <span className="text-[#3B8C00] font-extrabold">今天的英语星星拿满啦！</span>
        )}
        {roundStars > 0 && (
          <span className="ml-auto text-[#B87300] font-black animate-pulse">本次 +{roundStars} ⭐</span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-2xl text-sm font-extrabold transition-all ${
              tab === t.id
                ? 'bg-[#FF9600] text-white border-b-4 border-[#D97E00]'
                : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#FFD07F]'
            }`}
          >{t.label}</button>
        ))}
      </div>

      {voiceMissing === true && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700 leading-relaxed">
          <div className="font-semibold mb-1">这台设备没有可用的英语语音</div>
          单词和句子还能看，但发音会没有声音。安装方法：
          <br />• <b>Mac</b>：系统设置 → 辅助功能 → 朗读内容 → 系统声音 → 管理声音，下载一个英语（美国）语音
          <br />• <b>华为平板</b>：设置 → 辅助功能 → 文字转语音，安装英文语音包
        </div>
      )}

      {tab === 'words' && <WordsTab words={data.WORDS} onEarn={(n) => setRoundStars((s) => s + n)} />}
      {tab === 'phonics' && <PhonicsTab onEarn={(n) => setRoundStars((s) => s + n)} />}
      {tab === 'sentences' && <SentencesTab sentences={data.SENTENCES} onEarn={(n) => setRoundStars((s) => s + n)} />}
      {tab === 'spelling' && (
        <SpellingTab words={data.WORDS} familyCode={familyCode} onEarn={(n) => setRoundStars((s) => s + n)} />
      )}
      {tab === 'typing' && (
        <TypingTab words={data.WORDS} onEarn={(n) => setRoundStars((s) => s + n)} />
      )}
    </div>
  );
}

/**
 * 朗读一个英文词/句。
 * 注意：必须在点击处理函数的**同步调用栈**里触发，
 * 所以这里不 await，直接把 Promise 抛给调用方处理。
 */
function speak(text: string, onFail?: (msg: string) => void) {
  void speakText(text, { lang: 'en', rate: 0.82 }).then((r) => {
    if (!r.ok && onFail) onFail(r.message ?? '朗读失败');
  });
}

export function WordsTab({ words, onEarn }: { words: BankWord[]; onEarn: (n: number) => void }) {
  const [page, setPage] = useState(0);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [speakErr, setSpeakErr] = useState('');
  // 单词跟读：点「我读会了」记一次掌握，当天前若干个词给星
  const [learned, setLearned] = useState<Set<string>>(new Set());
  const [lastEarn, setLastEarn] = useState<{ word: string; stars: number } | null>(null);
  const [note, setNote] = useState('');

  // 不再按字母表顺序翻页：没读过的排前面，已经掌握的排到最后，
  // 这样她翻两页看到的都是「还不会」的词，而不是反复读会的那几十个。
  const ordered = useMemo(() => pickByPriority(words, (w) => `en:${w.w}`, words.length), [words]);

  const totalPages = Math.ceil(ordered.length / WORDS_PER_PAGE);
  const pageWords = ordered.slice(page * WORDS_PER_PAGE, (page + 1) * WORDS_PER_PAGE);

  const handleSpeak = (w: BankWord) => {
    setSpeakErr('');
    // 同步发起，保证在用户手势的调用栈内
    speak(w.w, (msg) => setSpeakErr(msg));
    setSpeaking(w.w);
    setTimeout(() => setSpeaking((s) => (s === w.w ? null : s)), 1500);
  };

  const handleLearned = (w: BankWord) => {
    if (learned.has(w.w)) return;
    setLearned((s) => new Set(s).add(w.w));
    const id = `en:${w.w}`;
    const st = getState();
    const today = todayStr();
    // 一个词一天只算一次：不然点一遍「读会了」就能反复领星
    if (st?.itemLog?.[id]?.last === today) {
      setNote(`${w.w} 今天已经练过了，明天再来`);
      setTimeout(() => setNote(''), 2500);
      return;
    }
    const mastered = masteryOf(st, id) === 'mastered';
    // 防止只靠点简单单词把当天英语 40 星吃满，把星星留给「句型跟读」和「拼写默写」
    const wordsPaidToday = Object.entries(st?.itemLog ?? {}).filter(
      ([k, v]) => k.startsWith('en:') && v.last === today && (v.ct ?? 0) > 0,
    ).length;
    if (mastered) {
      recordAnswer(true, 0, 'english', { itemId: id });
      setNote(`${w.w} 已掌握（复习巩固 0⭐），试试新词或「句型跟读」拿星吧！`);
      setTimeout(() => setNote(''), 2800);
      return;
    }
    if (wordsPaidToday >= WORDS_DAILY_PAID) {
      recordAnswer(true, 0, 'english', { itemId: id });
      setNote(`今天单词点读奖励(${WORDS_DAILY_PAID}/${WORDS_DAILY_PAID})已领完，去挑战「句型跟读」或「拼写」继续拿星吧！`);
      setTimeout(() => setNote(''), 3200);
      return;
    }
    const got = recordAnswer(true, STAR_VALUE_MAIN, 'english', { itemId: id });
    if (got > 0) {
      onEarn(got);
      setLastEarn({ word: w.w, stars: got });
      setTimeout(() => setLastEarn(null), 2000);
    }
  };

  return (
    <div className="space-y-3">
      {speakErr && (
        <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-xs text-rose-600">
          <VolumeX size={14} className="shrink-0" />
          <span>{speakErr}</span>
        </div>
      )}

      {note && (
        <div className="text-center text-xs font-medium text-gray-500 bg-gray-50 border border-gray-200 rounded-xl py-2">
          {note}
        </div>
      )}

      {lastEarn && (
        <div className="text-center text-sm font-bold text-amber-600 bg-amber-50 border border-amber-200 rounded-xl py-2 animate-pulse">
          {lastEarn.word} 读会了，+{lastEarn.stars} ⭐
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {pageWords.map((w) => {
          const done = learned.has(w.w);
          return (
            <div
              key={w.w}
              className={`rounded-xl border-2 overflow-hidden transition-all ${speaking === w.w ? 'border-orange-300 bg-orange-50' : done ? 'border-emerald-200 bg-emerald-50/50' : 'border-gray-100 bg-white'}`}
            >
              <button
                onClick={() => handleSpeak(w)}
                className="w-full p-3 pb-1 text-left"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {w.e && <span className="text-xl">{w.e}</span>}
                    <div>
                      <div className="font-bold text-gray-800 text-sm">{w.w}</div>
                      <div className="text-xs text-gray-400">
                        {w.zh}
                        {masteryOf(getState(), `en:${w.w}`) === 'mastered' && <span className="ml-1 text-amber-500">· 复习</span>}
                      </div>
                    </div>
                  </div>
                  <Volume2 size={16} className={`shrink-0 ${speaking === w.w ? 'text-orange-500' : 'text-gray-300'}`} />
                </div>
              </button>
              <button
                onClick={() => handleLearned(w)}
                disabled={done}
                className={`w-full text-[11px] py-1.5 border-t transition-colors ${
                  done
                    ? 'border-emerald-200 text-emerald-600 bg-emerald-50'
                    : 'border-gray-100 text-orange-500 hover:bg-orange-50 active:bg-orange-100'
                }`}
              >
                {done ? '✓ 已学会' : '我会读了 +2⭐'}
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between">
        <button
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          disabled={page === 0}
          className="p-2 rounded-lg disabled:opacity-30"
        >
          <ChevronLeft size={20} className="text-gray-500" />
        </button>
        <span className="text-sm text-gray-400">{page + 1} / {totalPages}（共{words.length}词）</span>
        <button
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          disabled={page >= totalPages - 1}
          className="p-2 rounded-lg disabled:opacity-30"
        >
          <ChevronRight size={20} className="text-gray-500" />
        </button>
      </div>
    </div>
  );
}

export function SentencesTab({ sentences, onEarn }: { sentences: BankSentence[]; onEarn: (n: number) => void }) {
  const [idx, setIdx] = useState(0);
  const [recording, setRecording] = useState(false);
  const [countdown, setCountdown] = useState(MAX_RECORD_MS / 1000);
  const [clip, setClip] = useState<RecordingResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [unsupported, setUnsupported] = useState(false);
  // 录音本身能用、但浏览器没有语音识别（SpeechRecognition）时的降级提示
  const [recognizeUnsupported, setRecognizeUnsupported] = useState(false);
  const [checking, setChecking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [speechScore, setSpeechScore] = useState<number | null>(null);
  const [speechDetail, setSpeechDetail] = useState<SpeechDetail | null>(null);
  // 本次跟读实际拿到几颗星（可能因为每日上限是 0）
  const [earnedThisTurn, setEarnedThisTurn] = useState<number | null>(null);
  const [selfCheckMode, setSelfCheckMode] = useState(false);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // 语音识别句柄 + 识别结果（录音只用于回放，打分靠识别文本）
  const listenRef = useRef<ListenHandle | null>(null);
  const listenResultRef = useRef<ListenResult | null>(null);
  // 按记忆优先级排句型：没读过的新句（含三上新句）与错句排最前面，已掌握的沉底，每天不重样
  const orderedSentences = useMemo(
    () => pickByPriority(sentences, (s) => `sent:${s.en}`, sentences.length),
    [sentences],
  );
  const sentence = orderedSentences[idx] ?? sentences[0];
  const sentMastery = sentence ? masteryOf(getState(), `sent:${sentence.en}`) : 'new';

  useEffect(() => {
    if (!isRecordingSupported()) setUnsupported(true);
    if (!isSpeechRecognitionSupported()) setRecognizeUnsupported(true);
  }, []);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      if (recorderRef.current) recorderRef.current.cancel();
      if (listenRef.current) listenRef.current.cancel();
    };
  }, []);

  const clearCountdown = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  };

  const transcribeAndCheck = async (result: RecordingResult) => {
    setChecking(true);
    setTranscript('');
    setSpeechScore(null);
    setSpeechDetail(null);
    setEarnedThisTurn(null);
    setSelfCheckMode(false);
    try {
      const audioBase64 = result.dataUrl.split(',')[1];
      if (!audioBase64) throw new Error('录音数据为空');
      void audioBase64; // 保留：将来若接回云端识别可直接使用
      const spoken = String(listenResultRef.current?.transcript ?? '').trim();
      if (!spoken) {
        // 国内网络/iPad/鸿蒙环境下浏览器语音识别常因连不上海外引擎或双流冲突返回空：
        // 只要孩子确实录了 >= 1 秒真实音频，降级为「回放自检确认」而不直接卡死报错。
        if (result.durationMs >= 1000) {
          setSelfCheckMode(true);
          return;
        }
        const reason = listenResultRef.current?.message;
        throw new Error(reason || '录音太短，靠近麦克风完整读一遍吧');
      }
      const detail = scoreSpeechDetailed(spoken, sentence.en);
      setTranscript(spoken);
      setSpeechDetail(detail);
      setSpeechScore(detail.score);
      if (detail.score >= 75) {
        playCorrectSound();
        const sentId = `sent:${sentence.en}`;
        const price = masteryOf(getState(), sentId) === 'mastered' ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN;
        const got = recordAnswer(true, price, 'english', { itemId: sentId });
        setEarnedThisTurn(got);
        if (got > 0) onEarn(got);
      } else {
        playWrongSound();
        recordAnswer(false, 0, 'english', { itemId: `sent:${sentence.en}` });
        setEarnedThisTurn(0);
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? `识别失败：${e.message}` : '识别失败，请稍后重试');
    } finally {
      setChecking(false);
    }
  };

  const handleRecord = async () => {
    setErrorMsg('');
    setClip(null);
    setTranscript('');
    setSpeechScore(null);
    setSpeechDetail(null);
    listenResultRef.current = null;

    // 语音识别（纯前端）与录音并行启动：
    //   识别 → 打分；录音 → 回放给孩子听
    if (isSpeechRecognitionSupported()) {
      const handle = startListening({ lang: 'en-US', durationMs: MAX_RECORD_MS });
      if (handle) {
        handle.onInterim = (t) => setTranscript(t);
        listenRef.current = handle;
      }
    }

    const recorder = new VoiceRecorder();
    recorderRef.current = recorder;
    try {
      await recorder.start();
    } catch {
      setErrorMsg('这个浏览器不支持录音，请用平板上的浏览器打开。');
      recorderRef.current = null;
      listenRef.current?.cancel();
      listenRef.current = null;
      return;
    }
    setRecording(true);
    setCountdown(MAX_RECORD_MS / 1000);
    countdownTimerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearCountdown();
          void stopAndSave();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopAndSave = async () => {
    clearCountdown();
    // 先收识别结果（浏览器需要一点时间给 final transcript）
    await collectTranscript();
    const recorder = recorderRef.current;
    if (!recorder) return;
    try {
      const result = await recorder.stop();
      setClip(result);
      setRecording(false);
      void transcribeAndCheck(result);
    } catch {
      setErrorMsg('录音失败，请重试');
      setRecording(false);
    } finally {
      recorderRef.current = null;
    }
  };

  /** 停止识别并保存结果 */
  const collectTranscript = async () => {
    const handle = listenRef.current;
    if (!handle) return;
    listenRef.current = null;
    try {
      listenResultRef.current = await handle.stop();
    } catch {
      listenResultRef.current = null;
    }
  };

  const handleStop = async () => {
    clearCountdown();
    await collectTranscript();
    const recorder = recorderRef.current;
    if (!recorder) { setRecording(false); return; }
    try {
      const result = await recorder.stop();
      setClip(result);
      setRecording(false);
      void transcribeAndCheck(result);
    } catch {
      setErrorMsg('录音失败，请重试');
      setRecording(false);
    } finally {
      recorderRef.current = null;
    }
  };

  const handlePlay = () => {
    if (!clip || !audioRef.current) return;
    audioRef.current.src = clip.dataUrl;
    void audioRef.current.play();
  };

  const handleRerecord = () => {
    setClip(null);
    setTranscript('');
    setSpeechScore(null);
    setSpeechDetail(null);
    setErrorMsg('');
    setSelfCheckMode(false);
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = ''; }
  };

  const nextSentence = () => {
    setIdx((i) => (i + 1 < orderedSentences.length ? i + 1 : 0));
    setClip(null);
    setErrorMsg('');
    setEarnedThisTurn(null);
    handleRerecord();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
        <span>第 {idx + 1} / {orderedSentences.length} 句（优先推新句）</span>
        <span className={`px-2 py-0.5 rounded-full font-extrabold ${
          sentMastery === 'new'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : sentMastery === 'wrong'
              ? 'bg-rose-50 text-rose-600 border border-rose-200'
              : sentMastery === 'mastered'
                ? 'bg-amber-50 text-amber-600 border border-amber-200'
                : 'bg-sky-50 text-sky-600 border border-sky-200'
        }`}>
          {sentMastery === 'new' ? '✨ 新句挑战 +2⭐' : sentMastery === 'wrong' ? '🔥 错句重练 +2⭐' : sentMastery === 'mastered' ? '✓ 已掌握复习 +1⭐' : '⏳ 巩固中 +2⭐'}
        </span>
      </div>
      <Card className="p-5">
        <div className="text-center py-2">
          <div className="text-xl font-bold text-gray-800 mb-2">{sentence.en}</div>
          <div className="text-sm text-gray-400">{sentence.cn}</div>
          <div className="mt-3 flex items-center justify-center gap-3">
            <button
              onClick={() => {
                if (audioRef.current) audioRef.current.pause();
                setErrorMsg('');
                speak(sentence.en, (msg) => setErrorMsg(`朗读失败：${msg}`));
              }}
              className="inline-flex items-center gap-1 text-sm text-[#D97706] bg-[#FFF8EB] border border-[#FFD07F] rounded-full px-3 py-1 font-extrabold"
            >
              <Volume2 size={15} /> 听原文
            </button>
            <button
              onClick={() => {
                if (audioRef.current) audioRef.current.pause();
                setErrorMsg('');
                void speakText(sentence.en, { lang: 'en', rate: 0.62 }).then((r) => {
                  if (!r.ok) setErrorMsg(`朗读失败：${r.message ?? '没有可用的英语语音'}`);
                });
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 border border-slate-200 rounded-full px-3 py-1 font-bold"
            >
              🐢 慢速精听
            </button>
          </div>
        </div>

        {unsupported ? (
          <div className="mt-4 bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-sm text-amber-700">
            这个浏览器不支持录音，请用平板上的浏览器打开。
          </div>
        ) : recording ? (
          <div className="flex flex-col items-center gap-3 mt-4">
            <button
              onClick={handleStop}
              className="w-20 h-20 rounded-full flex items-center justify-center bg-rose-500 animate-pulse text-white shadow-lg active:scale-95 transition-all"
            >
              <Square size={28} />
            </button>
            <div className="flex items-center gap-1.5 text-rose-500 font-bold text-lg">
              <Clock size={18} />{countdown}s
            </div>
            <div className="text-sm text-gray-500">正在录音，点击停止或等待自动结束</div>
          </div>
        ) : clip ? (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3 justify-center">
              <button onClick={handlePlay} className="w-14 h-14 rounded-full flex items-center justify-center bg-emerald-500 text-white shadow-lg active:scale-95 transition-all">
                <Play size={24} />
              </button>
              <button onClick={handleRerecord} className="h-14 px-5 rounded-full flex items-center gap-2 bg-orange-100 text-orange-600 font-medium shadow-sm active:scale-95 transition-all">
                <RotateCcw size={20} />再录一次
              </button>
            </div>
            {checking ? (
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-center text-sm text-sky-700">正在识别并核对英文…</div>
            ) : speechScore !== null ? (
              <div className={`rounded-xl p-4 border ${speechScore >= 75 ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                <div className={`text-sm font-bold mb-2 text-center ${speechScore >= 75 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {speechScore >= 75
                    ? earnedThisTurn && earnedThisTurn > 0
                      ? `完成，获得 ${earnedThisTurn} 颗星 ⭐`
                      : '读得很棒！今天的英语星星已经拿满了，明天再来 ✨'
                    : '再听一遍原文，试着重读一次'}
                </div>

                {/* 逐词判定：哪个词读对了、哪个词没读准，一眼能看见 */}
                {speechDetail && (
                  <div className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-2 mb-3">
                    {speechDetail.words.map((w, i) => (
                      <span
                        key={`${w.word}-${i}`}
                        className={
                          w.status === 'hit'
                            ? 'text-emerald-700 font-medium'
                            : w.status === 'near'
                              ? 'text-amber-600 font-medium underline decoration-amber-400 decoration-wavy underline-offset-4'
                              : w.status === 'order'
                                ? 'text-violet-600 font-medium'
                                : 'text-rose-500 font-medium line-through decoration-rose-300'
                        }
                        title={
                          w.status === 'near' ? `听起来像「${w.heard}」`
                            : w.status === 'miss' ? '没有读到这个词'
                              : w.status === 'order' ? '读对了，但位置不对'
                                : '读对了'
                        }
                      >
                        {w.word}
                      </span>
                    ))}
                  </div>
                )}

                <div className="text-center text-xs text-gray-600">得分 {speechScore} 分（满分 100）</div>

                {/* 具体建议 */}
                {speechDetail && (speechDetail.missedWords.length > 0 || speechDetail.weakWords.length > 0 || speechDetail.orderIssue) && (
                  <div className="mt-2 space-y-1 text-xs text-gray-600 text-center">
                    {speechDetail.missedWords.length > 0 && (
                      <div>漏读了 <b className="text-rose-500">{speechDetail.missedWords.join('、')}</b></div>
                    )}
                    {speechDetail.weakWords.length > 0 && (
                      <div>这几个词读得不太准：<b className="text-amber-600">{speechDetail.weakWords.join('、')}</b></div>
                    )}
                    {speechDetail.orderIssue && (
                      <div className="text-violet-600">单词都读出来了，但顺序和原句不一样</div>
                    )}
                  </div>
                )}

                {transcript && (
                  <div className="text-[11px] text-gray-400 mt-2 text-center">识别到的文字：{transcript}</div>
                )}
                <div className="text-[11px] text-gray-400 mt-2 leading-relaxed text-center">
                  评分依据是语音转写出的文字是否与原句一致，<b>不能判断发音口型或音素</b>（例如 th 是否咬舌）。
                </div>
              </div>
            ) : selfCheckMode ? (
              <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-center space-y-2.5">
                <div className="text-xs font-bold text-sky-800">
                  已录下声音！当前浏览器未能自动转写英文，请点上方绿色 ▶ 播放回听对比「听原文」
                </div>
                <Button
                  variant="success"
                  className="w-full"
                  onClick={() => {
                    playCorrectSound();
                    const sentId = `sent:${sentence.en}`;
                    const price = masteryOf(getState(), sentId) === 'mastered' ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN;
                    const got = recordAnswer(true, price, 'english', { itemId: sentId });
                    setSelfCheckMode(false);
                    setSpeechScore(85);
                    setEarnedThisTurn(got);
                    if (got > 0) onEarn(got);
                  }}
                >
                  我读对了！完成打卡 +{sentMastery === 'mastered' ? STAR_VALUE_REVIEW : STAR_VALUE_MAIN}⭐
                </Button>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center text-xs text-amber-700">正在准备核对。录音仅用于本次识别，不会保存在学习记录中。</div>
            )}
            <Button className="w-full" onClick={nextSentence}>下一句 →</Button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 mt-4">
            <button
              onClick={handleRecord}
              className="w-20 h-20 rounded-full flex items-center justify-center bg-orange-500 hover:bg-orange-600 text-white shadow-lg active:scale-95 transition-all"
            >
              <Mic size={28} />
            </button>
            <div className="text-sm text-gray-500">点击开始录音（最多6秒）</div>
            {recognizeUnsupported ? (
              <div className="text-xs text-amber-600 text-center max-w-xs leading-relaxed">
                这个浏览器不支持语音识别，可以录音回放，但不会自动打分。<br />
                建议用 Chrome / Edge 打开（华为平板可用自带浏览器或 Chrome）。
              </div>
            ) : (
              <div className="text-xs text-gray-400 text-center max-w-xs">
                录音只用于回放，打分由浏览器本地把你说的话转成文字后比对；不会上传或留存录音。
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700">{errorMsg}</div>
        )}
        <audio ref={audioRef} />
      </Card>

      <div className="flex justify-between">
        <Button variant="ghost" size="sm" onClick={() => { setIdx((i) => Math.max(0, i - 1)); handleRerecord(); setErrorMsg(''); }}>
          <ChevronLeft size={16} /> 上一句
        </Button>
        <Button variant="ghost" size="sm" onClick={nextSentence}>
          下一句 <ChevronRight size={16} />
        </Button>
      </div>

      <OpenEnglishBox onEarn={onEarn} />
    </div>
  );
}

const OPEN_ENGLISH_PROMPTS = [
  { en: 'What is your favorite animal or pet?', zh: '用 1–2 句简单英文说说你最喜欢的小动物（例如：I like my cat Tuantuan. It is cute.）' },
  { en: 'What made you happy today?', zh: '用英文说说今天让你开心的一件小事（例如：I played in the park. I am happy!）' },
  { en: 'What do you want to eat for dinner?', zh: '用英文说说你今晚想吃什么（例如：I want rice and fish.）' },
  { en: 'Describe your favorite color in one sentence.', zh: '用英文说说你最喜欢的颜色（例如：My favorite color is blue.）' },
  { en: 'Say hello and introduce yourself!', zh: '用英文简单介绍一下自己（例如：Hello, I am 8 years old. I like drawing.）' },
  { en: 'What can you see on your desk right now?', zh: '看看书桌，用英文说出你看到的物品（例如：I see a book and a pen.）' },
  { en: 'Tell me one thing you can do well!', zh: '用英文夸一夸自己会做的一件事（例如：I can ride a bike!）' },
  { en: 'What is the weather like today?', zh: '看看窗外，用英文说说今天天气怎么样（例如：It is sunny today.）' },
];

function OpenEnglishBox({ onEarn }: { onEarn: (stars: number) => void }) {
  const today = todayStr();
  const dayIdx = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000);
  const prompt = OPEN_ENGLISH_PROMPTS[((dayIdx % OPEN_ENGLISH_PROMPTS.length) + OPEN_ENGLISH_PROMPTS.length) % OPEN_ENGLISH_PROMPTS.length];
  const storageKey = `star_island_en_open_${today}`;

  const [savedText, setSavedText] = useState<string>(
    () => getState().openEnglishLog?.[today] || localStorage.getItem(storageKey) || ''
  );
  const [draft, setDraft] = useState('');
  const [tip, setTip] = useState('');

  const handleSubmit = () => {
    const letters = draft.replace(/[^a-zA-Z]/g, '');
    if (letters.length < 5) {
      setTip('至少写出 5 个英文字母哦，不用怕拼错，敢用英文表达就很棒！');
      return;
    }
    const clean = draft.trim();
    localStorage.setItem(storageKey, clean);
    updateState((s) => {
      s.openEnglishLog = { ...(s.openEnglishLog ?? {}), [today]: clean };
    });
    setSavedText(clean);
    const got = recordAnswer(true, STAR_VALUE_MAIN, 'english', { itemId: `en_open:${today}` });
    if (got > 0) {
      playCorrectSound();
      onEarn(got);
      setTip(`太棒了！敢用英文表达自己，获得 +${got}⭐`);
    } else {
      setTip('已记录今天的英语小表达！');
    }
  };

  return (
    <Card className="p-4 bg-gradient-to-br from-sky-50 to-indigo-50 border-sky-200 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700">
          开放表达 · 用英语说说我自己
        </span>
        <button
          type="button"
          onClick={() => void speakText(prompt.en, { lang: 'en', rate: 0.85 })}
          className="inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:text-sky-900"
        >
          <Volume2 size={14} /> 听问题
        </button>
      </div>
      <div className="text-sm font-bold text-slate-800">{prompt.en}</div>
      <div className="text-xs text-slate-600">{prompt.zh}</div>
      {savedText ? (
        <div className="rounded-xl bg-white/90 border border-sky-200 p-3 text-sm text-slate-700">
          <div className="text-[11px] font-bold text-emerald-600 mb-1">今日已表达：</div>
          {savedText}
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setTip(''); }}
            placeholder="写 1–2 句你自己的英文，不考标准答案…"
            className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-300"
          />
          <Button size="sm" className="w-full" onClick={handleSubmit}>
            提交我的英语表达（+{STAR_VALUE_MAIN}⭐）
          </Button>
        </div>
      )}
      {tip && <div className="text-xs font-medium text-emerald-700">{tip}</div>}
    </Card>
  );
}
