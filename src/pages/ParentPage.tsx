import { useState, useEffect, useRef } from 'react';
import type { AppState, VoiceNote } from '@/types';
import { Card, Button, Modal } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { GrowthChart } from '@/components/GrowthChart';
import { WeeklyReportCard } from '@/components/WeeklyReportCard';
import { ScriptLevelBar } from '@/components/ScriptToggle';
import { UpgradeModal } from '@/components/UpgradeModal';
import { ParentalGateModal } from '@/components/ParentalGateModal';
import {
  listBackups,
  restoreBackup,
  getParentUser,
  listChildProfiles,
  addChildProfile,
  setStoredFamilyCode,
  signOutParent,
  deleteAllFamilyData,
  updateState,
  type BackupInfo,
  type ChildProfile,
} from '@/lib/syncEngine';
import { trackEvent } from '@/lib/analytics';
import {
  Shield,
  RotateCcw,
  History,
  UserCog,
  AlertTriangle,
  Play,
  ThumbsUp,
  ThumbsDown,
  Volume2,
  FileBarChart2,
  Users,
  Plus,
  LogOut,
  Sparkles,
  Copy,
  Check,
  Globe,
  Crown,
  Trash2,
  ExternalLink,
  BookOpen,
} from 'lucide-react';
import { buildParentCopilotInsights } from '@/lib/learningAgent';
import { SUBJECT_LABEL, type GridSubject } from '@/lib/threeGrid';
import { PARENT_PRAISE_STAR_REWARD, THINKING_PARENT_BONUS } from '@/lib/economy';
import { grantSideIncome, sideQuotaLeft, setJournalStars, weekSideIncomeBySource } from '@/lib/sideIncome';
import { weekLabel } from '@/lib/defaultState';
import { weeklyThinkingQuestions, thinkingSubmitted, grantThinkingBonus } from '@/lib/thinking';
import { useHeritagePrefs } from '@/lib/heritagePrefs';
import { getCoppaConsentAt } from '@/lib/coppa';
import { isFamilyPassActive } from '@/lib/billing';

interface ParentPageProps {
  state: AppState;
  onExit: () => void;
}

const SUBJECT_EN: Record<GridSubject, string> = {
  chinese: 'Characters',
  reading: 'Reading',
  english: 'English & Phonics',
  math: 'Math',
};

export function ParentPage({ state, onExit }: ParentPageProps) {
  const { parentLocale, setParentLocale } = useHeritagePrefs();
  const isEn = parentLocale === 'en';
  const [tab, setTab] = useState<'overview' | 'report' | 'voice' | 'backups' | 'settings'>('report');
  const [parentEmail, setParentEmail] = useState<string>('');
  const [children, setChildren] = useState<ChildProfile[]>([]);
  const [newChildName, setNewChildName] = useState('');
  const [childMsg, setChildMsg] = useState('');
  const [backups, setBackups] = useState<BackupInfo[]>([]);
  const [restoreConfirm, setRestoreConfirm] = useState<BackupInfo | null>(null);
  const [restoreMsg, setRestoreMsg] = useState('');
  const [starInput, setStarInput] = useState(String(state.stars));
  const [starSaved, setStarSaved] = useState(false);
  const [gradeMsg, setGradeMsg] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [deleteGateOpen, setDeleteGateOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const copilot = buildParentCopilotInsights(state);
  const currentFocus = state.agentFocus ?? 'auto';
  const familyPassActive = isFamilyPassActive(state);
  const coppaConsentAt = state.coppaConsentAt || getCoppaConsentAt();

  const thisWeek = weekLabel();
  const thisWeekJournal = state.journals.find((j) => j.weekLabel === thisWeek);
  const journalStarsNow = weekSideIncomeBySource(state, 'journal', thisWeek);
  const thinkQuestions = weeklyThinkingQuestions(thisWeek);
  const thinkDone = thinkQuestions
    .map((q) => thinkingSubmitted(state, q.id, thisWeek))
    .filter((r): r is NonNullable<typeof r> => !!r);

  const toggleLocale = () => {
    const next = isEn ? 'zh' : 'en';
    setParentLocale(next);
    updateState((s) => { s.parentLocale = next; });
  };

  const changeJournalGrade = (stars: number) => {
    let delta = 0;
    updateState((s) => { delta = setJournalStars(s, thisWeek, stars); });
    setGradeMsg(
      isEn
        ? delta > 0
          ? `Added +${delta} stars`
          : delta < 0
            ? `Adjusted -${Math.abs(delta)} stars`
            : 'Score already active'
        : delta > 0
          ? `已补发 ${delta} 颗`
          : delta < 0
            ? `已收回 ${Math.abs(delta)} 颗`
            : '这个分数已经生效',
    );
    setTimeout(() => setGradeMsg(''), 2500);
  };

  useEffect(() => {
    if (tab === 'backups') {
      listBackups(state.familyCode).then(setBackups);
    }
    if (tab === 'report') {
      void trackEvent(state.familyCode, 'report_viewed', { tab: 'report' });
    }
  }, [tab, state.familyCode]);

  useEffect(() => {
    void getParentUser().then((u) => {
      if (u) {
        setParentEmail(u.email);
        void listChildProfiles().then(setChildren);
      }
    });
  }, [state.familyCode]);

  const renderNoteCard = (note: VoiceNote, excerpt?: string) => {
    const review = state.parentReview[note.id];
    return (
      <Card key={note.id} className="p-3">
        <div className="flex items-center gap-3 mb-2">
          <button
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.src = note.dataUrl;
                void audioRef.current.play();
              }
            }}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-sky-500 text-white shrink-0"
          >
            <Play size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-gray-700 text-sm truncate">{note.word}</div>
            <div className="text-xs text-gray-400">
              {new Date(note.createdAt).toLocaleString(isEn ? 'en-US' : 'zh-CN')} · {Math.round(note.durationMs / 1000)}s
            </div>
          </div>
        </div>
        {excerpt && (
          <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2 mb-2 whitespace-pre-wrap">
            {excerpt}
          </div>
        )}
        <div className="flex gap-2">
          <button
            onClick={() => {
              if (review === 'good') return;
              updateState((s) => {
                const prev = s.parentReview[note.id];
                s.parentReview[note.id] = 'good';
                if (prev !== 'good') {
                  grantSideIncome(s, 'parent', PARENT_PRAISE_STAR_REWARD, isEn ? 'Parent praise' : '家长点赞');
                }
              });
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-medium transition-all ${
              review === 'good'
                ? 'bg-emerald-500 text-white'
                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
            }`}
          >
            <ThumbsUp size={16} /> {isEn ? `Great (+${PARENT_PRAISE_STAR_REWARD}⭐)` : `好 (+${PARENT_PRAISE_STAR_REWARD}⭐)`}
          </button>
          <button
            onClick={() => {
              updateState((s) => {
                s.parentReview[note.id] = 'needs_work';
              });
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-medium transition-all ${
              review === 'needs_work'
                ? 'bg-amber-500 text-white'
                : 'bg-amber-50 text-amber-600 hover:bg-amber-100'
            }`}
          >
            <ThumbsDown size={16} /> {isEn ? 'Practice Again' : '需再练'}
          </button>
        </div>
      </Card>
    );
  };

  const journalNotes = state.voiceNotes.filter((n) => n.kind === 'journal');
  const repeatNotes = state.voiceNotes.filter((n) => n.kind !== 'journal');

  const handleRestore = async (backup: BackupInfo) => {
    const ok = await restoreBackup(state.familyCode, backup.id);
    if (ok) {
      setRestoreMsg(isEn ? 'Restored successfully!' : '恢复成功！');
      setTimeout(() => { setRestoreConfirm(null); setRestoreMsg(''); setTab('overview'); }, 1500);
    } else {
      setRestoreMsg(isEn ? 'Restore failed.' : '恢复失败');
    }
  };

  const handlePermanentDelete = async () => {
    setDeleting(true);
    await deleteAllFamilyData(state.familyCode);
    setDeleting(false);
    window.location.reload();
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title={isEn ? 'Parent Center' : '家长中心'}
        subtitle={
          isEn
            ? 'Weekly Report · Script & Level · Billing · COPPA Privacy'
            : '学习周报 · 繁简与分级 · 家庭版权益 · COPPA 隐私管理'
        }
        theme="sky"
        mood="welcome"
        icon={<Shield size={15} />}
        right={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLocale}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/90 border border-sky-200 text-xs font-extrabold text-sky-700 hover:bg-sky-50"
            >
              <Globe size={13} />
              {isEn ? '中文' : 'EN'}
            </button>
            <Button variant="secondary" size="sm" onClick={onExit}>
              {isEn ? 'Exit' : '退出'}
            </Button>
          </div>
        }
      />

      {/* Quick Overseas Curriculum & Script Bar */}
      <Card className="p-3.5 bg-gradient-to-r from-sky-50/70 to-emerald-50/70 border-sky-200/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700">
          <BookOpen size={15} className="text-sky-600" />
          <span>{isEn ? 'Script & Reading Level:' : '汉字字体与阅读难度：'}</span>
        </div>
        <ScriptLevelBar />
      </Card>

      {/* Tab bar */}
      <div className="flex gap-1.5">
        {[
          { id: 'report', label: isEn ? 'Report' : '周报', icon: FileBarChart2 },
          { id: 'overview', label: isEn ? 'Progress' : '概览', icon: Shield },
          { id: 'voice', label: isEn ? 'Voice' : '语音', icon: Volume2 },
          { id: 'backups', label: isEn ? 'Backups' : '备份', icon: History },
          { id: 'settings', label: isEn ? 'Family & Plan' : '账号与权益', icon: UserCog },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-2xl text-xs font-extrabold transition-all ${
                tab === t.id
                  ? 'bg-[#1CB0F6] text-white border-b-4 border-[#118BC6]'
                  : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#84D8FF]'
              }`}
            >
              <Icon size={17} />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'report' && (
        <div className="space-y-4">
          <Card className="p-4 bg-gradient-to-br from-sky-50 via-white to-emerald-50 border-sky-200">
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Sparkles size={16} className="text-sky-500" />
                {isEn ? 'Parent Learning Copilot' : '星宝家长 AI 副驾驶诊断'}
              </div>
              <button
                onClick={() => {
                  void navigator.clipboard?.writeText(copilot.shareSummaryText);
                  void trackEvent(state.familyCode, 'share_clicked', { share_type: 'copy_text' });
                  setCopiedShare(true);
                  setTimeout(() => setCopiedShare(false), 2000);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-white border border-sky-200 text-sky-700 hover:bg-sky-50"
              >
                {copiedShare ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                {copiedShare
                  ? isEn ? 'Copied Summary' : '已复制成长战报'
                  : isEn ? 'Copy Weekly Summary' : '复制本周战报分享'}
              </button>
            </div>
            <div className="text-sm font-semibold text-slate-700 mb-2">{copilot.headline}</div>
            <ul className="space-y-1 text-xs text-slate-600 mb-3">
              {copilot.observations.map((obs, i) => (
                <li key={i} className="leading-relaxed">• {obs}</li>
              ))}
            </ul>
            <div className="pt-2.5 border-t border-sky-100 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 mr-1">
                {isEn ? 'Priority Focus Subject:' : '下发 Agent 强化重点：'}
              </span>
              {(['auto', 'chinese', 'reading', 'english', 'math'] as const).map((key) => {
                const active = currentFocus === key;
                const label =
                  key === 'auto'
                    ? isEn ? 'Auto' : '自动推荐'
                    : isEn ? SUBJECT_EN[key] : SUBJECT_LABEL[key as GridSubject];
                return (
                  <button
                    key={key}
                    onClick={() => {
                      updateState((draft) => {
                        draft.agentFocus = key;
                      });
                    }}
                    className={`text-xs px-2.5 py-1 rounded-full font-semibold transition-colors ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    {label}
                    {key === copilot.recommendedFocus ? (isEn ? ' (Rec)' : ' (建议)') : ''}
                  </button>
                );
              })}
            </div>
          </Card>
          <WeeklyReportCard state={state} />
          <GrowthChart state={state} />
        </div>
      )}

      {tab === 'overview' && (
        <>
          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-3">
              {isEn ? 'Child Learning Snapshot' : '孩子学习概况'}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-sky-50 rounded-xl p-3">
                <div className="text-2xl font-bold text-sky-600">
                  {state.answerRecords.reduce((a, b) => a + b.correct, 0)}
                </div>
                <div className="text-xs text-gray-400">{isEn ? 'Total Correct' : '累计答对'}</div>
              </div>
              <div className="bg-rose-50 rounded-xl p-3">
                <div className="text-2xl font-bold text-rose-600">
                  {state.answerRecords.reduce((a, b) => a + b.wrong, 0)}
                </div>
                <div className="text-xs text-gray-400">{isEn ? 'Needs Review' : '累计答错'}</div>
              </div>
              <div className="bg-amber-50 rounded-xl p-3">
                <div className="text-2xl font-bold text-amber-600">{state.stars}</div>
                <div className="text-xs text-gray-400">{isEn ? 'Stars in Pocket' : '当前星星'}</div>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3">
                <div className="text-2xl font-bold text-emerald-600">
                  {state.bank.checking + state.bank.fixed}
                </div>
                <div className="text-xs text-gray-400">{isEn ? 'Stars in Bank' : '储蓄星星'}</div>
              </div>
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-gray-800">
                {isEn ? 'Weekly Journal · Parent Score' : '本周周记 · 打分'}
              </div>
              <div className="text-xs font-bold text-amber-600">
                {isEn ? `Current ${journalStarsNow} ⭐` : `当前 ${journalStarsNow} ⭐`}
              </div>
            </div>
            {thisWeekJournal ? (
              <>
                <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2.5 max-h-28 overflow-y-auto whitespace-pre-wrap">
                  {thisWeekJournal.text}
                </div>
                <div className="text-xs text-gray-400">
                  {isEn
                    ? `Auto-graded ${journalStarsNow} stars. Override with your own 1–5 star score anytime.`
                    : `按语文评级自动给了 ${journalStarsNow} 颗；你可以改成你判断的分数（1 最差，5 最好）。`}
                </div>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const active = journalStarsNow === n;
                    return (
                      <button
                        key={n}
                        onClick={() => changeJournalGrade(n)}
                        className={`flex-1 py-2 rounded-xl text-sm font-extrabold border-2 transition-all ${
                          active
                            ? 'bg-amber-500 text-white border-amber-600'
                            : 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100'
                        }`}
                      >
                        {n}⭐
                      </button>
                    );
                  })}
                </div>
                {gradeMsg && <div className="text-xs font-bold text-emerald-600">{gradeMsg}</div>}
              </>
            ) : (
              <div className="text-sm text-gray-400">
                {isEn ? 'No weekly journal submitted yet this week.' : '本周还没有周记。写完后这里会出现内容和分数。'}
              </div>
            )}
          </Card>

          {thinkDone.length > 0 && (
            <Card className="p-4 space-y-3">
              <div className="font-bold text-gray-800">
                {isEn ? 'Open-Ended Thinking · Parent Bonus' : '本周「想一想」· 家长追加赞'}
              </div>
              {thinkDone.map((rec) => {
                const q = thinkQuestions.find((item) => item.id === rec.questionId);
                const bonused = (rec.bonus ?? 0) > 0;
                return (
                  <div key={rec.id} className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
                    <div className="text-xs font-bold text-slate-700">{q?.title ?? rec.questionId}</div>
                    <div className="text-xs text-slate-600 whitespace-pre-wrap">{rec.text}</div>
                    <Button
                      size="sm"
                      variant={bonused ? 'secondary' : 'success'}
                      disabled={bonused}
                      onClick={() => {
                        updateState((s) => {
                          grantThinkingBonus(s, rec.id);
                        });
                      }}
                    >
                      {bonused
                        ? isEn ? `Bonus Awarded (+${THINKING_PARENT_BONUS}⭐)` : `已发「想得妙」(+${THINKING_PARENT_BONUS}⭐)`
                        : isEn ? `Award Brilliant Idea (+${THINKING_PARENT_BONUS}⭐)` : `打「想得妙」(+${THINKING_PARENT_BONUS}⭐)`}
                    </Button>
                  </div>
                );
              })}
            </Card>
          )}

          <GrowthChart state={state} />
        </>
      )}

      {tab === 'voice' && (
        <>
          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-1">
              {isEn ? 'Child Voice Notes & Pronunciation Review' : '语音周记与跟读批改'}
            </div>
            <div className="text-xs text-gray-500 leading-relaxed">
              {isEn
                ? 'Recordings stay private inside your family state and are never used for AI training (COPPA compliant). Tap Great to award bonus stars.'
                : '录音仅存于您的私密家庭空间，绝不用于第三方 AI 训练。点击「好」即可奖励孩子星星。'}
            </div>
          </Card>

          {journalNotes.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-500 px-1">
                {isEn ? 'Expressive Studio Recordings' : '星光演播厅 / 周记录音'}
              </div>
              {journalNotes.map((note) => {
                const linked = state.journals.find((j) => j.voiceNoteId === note.id);
                return renderNoteCard(note, linked?.text);
              })}
            </div>
          )}

          {repeatNotes.length === 0 && journalNotes.length === 0 ? (
            <Card className="p-6 text-center text-gray-400 text-sm">
              {isEn ? 'No voice recordings yet.' : '暂时还没有录音记录'}
            </Card>
          ) : (
            <div className="space-y-2">
              {repeatNotes.map((note) => renderNoteCard(note))}
            </div>
          )}

          <audio ref={audioRef} />
        </>
      )}

      {tab === 'backups' && (
        <>
          <Card className="p-4">
            <div className="font-bold text-gray-800 mb-2">
              {isEn ? 'Daily Automatic Snapshots (30-Day Retention)' : '每日自动快照（保留 30 天）'}
            </div>
            <div className="text-sm text-gray-400">
              {isEn
                ? 'One snapshot is automatically saved each day and kept for up to 30 days. Click Restore to roll back safely.'
                : '系统每天首次打开时自动创建一条备份快照，保留 30 天。点击下方任意备份可回滚到该版本。'}
            </div>
            {state.lastBackupDate && (
              <div className="text-xs text-emerald-600 mt-2">
                {isEn ? `Backed up today · ${state.lastBackupDate}` : `今日已备份 · ${state.lastBackupDate}`}
              </div>
            )}
          </Card>

          <div className="space-y-2">
            {backups.length === 0 && (
              <Card className="p-6 text-center text-gray-400 text-sm">
                {isEn ? 'No cloud snapshots yet.' : '还没有备份记录'}
              </Card>
            )}
            {backups.map((b) => (
              <Card key={b.id} className="p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-gray-700">
                      {new Date(b.created_at).toLocaleString(isEn ? 'en-US' : 'zh-CN')}
                    </div>
                    <div className="text-xs text-gray-400">rev v{b.rev}</div>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setRestoreConfirm(b)}>
                    <RotateCcw size={14} className="mr-1" /> {isEn ? 'Restore' : '回滚'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Modal
            open={!!restoreConfirm}
            onClose={() => setRestoreConfirm(null)}
            title={isEn ? 'Confirm Restore' : '确认回滚'}
          >
            {restoreConfirm && (
              <div className="text-center space-y-3">
                <div className="flex justify-center">
                  <AlertTriangle className="text-amber-500" size={48} />
                </div>
                <div className="font-bold text-gray-800">
                  {isEn ? 'Restore this snapshot?' : '确定要回滚吗？'}
                </div>
                <div className="text-sm text-gray-400">
                  {isEn
                    ? `Progress will revert to ${new Date(restoreConfirm.created_at).toLocaleString('en-US')}. A safety backup of your current state is saved first.`
                    : `将恢复到 ${new Date(restoreConfirm.created_at).toLocaleString('zh-CN')} 的版本。当前状态会被覆盖（但会先创建一条新备份）。`}
                </div>
                {restoreMsg && (
                  <div className="text-sm text-emerald-600 bg-emerald-50 rounded-lg p-2">{restoreMsg}</div>
                )}
                <div className="flex gap-2">
                  <Button variant="secondary" className="flex-1" onClick={() => setRestoreConfirm(null)}>
                    {isEn ? 'Cancel' : '取消'}
                  </Button>
                  <Button variant="danger" className="flex-1" onClick={() => handleRestore(restoreConfirm)}>
                    {isEn ? 'Confirm Restore' : '确认回滚'}
                  </Button>
                </div>
              </div>
            )}
          </Modal>
        </>
      )}

      {tab === 'settings' && (
        <>
          {/* Founding Family Pass & USD Billing Card */}
          <Card className="p-4 space-y-3 border-amber-200 bg-gradient-to-br from-amber-50/70 via-white to-emerald-50/40">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Crown size={16} className="text-amber-500" />
                {isEn ? 'Family Pass & Billing (USD)' : '家庭版权益与美元账单'}
              </div>
              <span
                className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                  familyPassActive
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {familyPassActive
                  ? isEn ? 'Founding Family Pass Active' : '创始家庭版已激活'
                  : isEn ? 'Free Explorer Tier' : '免费体验版'}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {familyPassActive
                ? isEn
                  ? `Active since ${state.planActivatedAt ? new Date(state.planActivatedAt).toLocaleDateString('en-US') : 'today'} · Order ref: ${state.planOrderRef || 'verified'}. Thank you for supporting an independent mom-built product!`
                  : `已激活（订单号：${state.planOrderRef || '已核验'}），感谢支持独立家庭教育项目！`
                : isEn
                  ? 'Free Explorer includes local Heritage Starter lessons with zero ads. Upgrade once ($29 lifetime or $24/yr manual renewal) for 3-child cloud sync, full Grade 2 library, and weekly progress cards.'
                  : '免费体验版已包含本机启蒙内容且零广告；可一次性买断创始家庭版（$29 永久 / $24 年卡不自动续费），解锁 3 孩跨端云同步与全量题库。'}
            </p>
            <Button
              size="sm"
              variant={familyPassActive ? 'secondary' : 'success'}
              className="w-full"
              onClick={() => setUpgradeOpen(true)}
            >
              {familyPassActive
                ? isEn ? 'Manage Pass / Enter New Code' : '管理权益 / 激活新码'
                : isEn ? 'View Family Pass ($29 One-Time · No Auto-Renew)' : '查看创始家庭版（$29 一次性买断 · 无自动续费）'}
            </Button>
          </Card>

          {/* Parent Account & Child Profiles */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="font-bold text-gray-800 flex items-center gap-1.5">
                <Users size={16} className="text-sky-500" />
                {isEn ? 'Parent Account & Multi-Child Profiles' : '家长账号与多孩档案隔离'}
              </div>
              <span className="text-xs font-mono text-gray-400">{state.familyCode}</span>
            </div>
            {parentEmail ? (
              <div className="space-y-2.5">
                <div className="text-xs bg-emerald-50 text-emerald-700 rounded-xl px-3 py-2 font-semibold">
                  {isEn
                    ? `Signed in as ${parentEmail} (data strictly isolated)`
                    : `已登录家长账号：${parentEmail}（数据已按账号隔离）`}
                </div>
                {children.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs text-gray-500 font-bold">
                      {isEn ? 'Child Profiles (tap to switch):' : '名下孩子档案（点击切换）：'}
                    </div>
                    {children.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => {
                          if (c.family_code === state.familyCode) return;
                          setStoredFamilyCode(c.family_code);
                          window.location.reload();
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                          c.family_code === state.familyCode
                            ? 'bg-sky-50 border-sky-400 text-sky-700'
                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-sky-300'
                        }`}
                      >
                        <span>{c.child_name} ({c.grade})</span>
                        <span className="font-mono">
                          {c.family_code === state.familyCode
                            ? isEn ? 'Active' : '当前使用'
                            : `${isEn ? 'Switch' : '切换'} · ${c.family_code}`}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {children.length < 3 && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newChildName}
                      onChange={(e) => setNewChildName(e.target.value)}
                      placeholder={isEn ? 'Add 2nd/3rd child nickname...' : '新增第2/3个孩子昵称...'}
                      className="flex-1 p-2 rounded-xl border border-gray-200 text-xs focus:border-sky-400 focus:outline-none"
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={async () => {
                        if (!newChildName.trim()) return;
                        const res = await addChildProfile(newChildName, 'Starter L0-1');
                        if (res.ok) {
                          setNewChildName('');
                          setChildMsg(
                            isEn
                              ? `Created profile (${res.familyCode}). Tap above to switch.`
                              : `已创建档案(${res.familyCode})，点击上方即可切换`,
                          );
                          const list = await listChildProfiles();
                          setChildren(list);
                        } else {
                          setChildMsg(res.error || (isEn ? 'Failed to create profile' : '创建失败'));
                        }
                      }}
                    >
                      <Plus size={14} className="inline mr-0.5" /> {isEn ? 'Add' : '添加'}
                    </Button>
                  </div>
                )}
                {childMsg && <div className="text-xs text-sky-600 font-semibold">{childMsg}</div>}
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={async () => {
                    await signOutParent();
                    window.location.reload();
                  }}
                >
                  <LogOut size={14} className="inline mr-1" /> {isEn ? 'Sign Out Parent Account' : '退出当前家长账号'}
                </Button>
              </div>
            ) : (
              <div className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 space-y-2">
                <div>
                  {isEn
                    ? `Currently in local / Guest mode (${state.familyCode}). Sign up with a parent email from the welcome screen to sync progress across iPad and Mac.`
                    : `当前以本地/访客模式运行（${state.familyCode}）。如需跨设备隔离同步与多孩管理，可退出后使用「家长邮箱」注册登录。`}
                </div>
              </div>
            )}
          </Card>

          {/* Child Nickname & Avatar */}
          <Card className="p-4 space-y-4">
            <div>
              <div className="font-bold text-gray-800 mb-1">{isEn ? 'Child Nickname (no real name needed)' : '孩子昵称'}</div>
              <input
                type="text"
                value={state.childName}
                onChange={(e) => {
                  updateState((s) => { s.childName = e.target.value; });
                }}
                className="w-full p-2 rounded-lg border border-gray-200 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <div className="font-bold text-gray-800 mb-1">{isEn ? 'Avatar' : '头像'}</div>
              <div className="flex gap-2 flex-wrap">
                {['🌟', '👦', '👧', '🐱', '🐰', '🦊', '🐼', '🦁'].map((a) => (
                  <button
                    key={a}
                    onClick={() => updateState((s) => { s.avatar = a; })}
                    className={`w-12 h-12 rounded-xl text-2xl flex items-center justify-center transition-all ${
                      state.avatar === a ? 'bg-sky-100 scale-110' : 'bg-gray-50'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Star Balance Adjustment */}
          <Card className="p-4 space-y-3">
            <div>
              <div className="font-bold text-gray-800 mb-1">
                {isEn ? 'Star Balance Adjustment' : '星星余额修正'}
              </div>
              <div className="text-xs text-gray-500 mb-2 leading-relaxed">
                {isEn
                  ? `Current pocket stars: ${state.stars}. Use this if switching devices or manually crediting offline reading.`
                  : `当前 ${state.stars} 颗。用于换设备、误扣或补发时手工校正，改完立即生效并同步到云端。`}
              </div>
              <div className="text-xs text-sky-600 bg-sky-50 rounded-lg p-2 mb-2 leading-relaxed">
                {isEn
                  ? `Weekly bonus star cap remaining: ${sideQuotaLeft(state)} / 100 (journal, garden, interest, parent praise).`
                  : `本周副业星还剩 ${sideQuotaLeft(state)} 颗（副业上限 100 颗/周，含周记、花园、利息、家长点赞）。`}
              </div>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  value={starInput}
                  onChange={(e) => { setStarInput(e.target.value); setStarSaved(false); }}
                  className="flex-1 p-2 rounded-lg border border-gray-200 focus:border-sky-400 focus:outline-none"
                />
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const raw = Number(starInput);
                    if (!Number.isFinite(raw)) return;
                    const v = Math.max(0, Math.min(999999, Math.floor(raw)));
                    updateState((s) => { s.stars = v; });
                    setStarInput(String(v));
                    setStarSaved(true);
                  }}
                >
                  {isEn ? 'Save' : '保存'}
                </Button>
              </div>
              {starSaved && <div className="text-xs text-emerald-600 mt-1">{isEn ? 'Saved' : '已保存'}</div>}
            </div>
          </Card>

          {/* COPPA Privacy & Permanent Deletion */}
          <Card className="p-4 space-y-3 border-slate-200">
            <div className="font-bold text-gray-800 flex items-center gap-1.5">
              <Shield size={16} className="text-emerald-600" />
              {isEn ? 'COPPA Children’s Privacy & Data Controls' : 'COPPA 儿童隐私与数据删除权'}
            </div>
            <ul className="space-y-1 text-xs text-gray-600 leading-relaxed">
              <li>• {isEn ? 'Zero ads, zero third-party ad/analytics SDKs, and zero AI model training on child voice or answers.' : '零广告、无第三方追踪 SDK，绝不将儿童语音或答题记录用于 AI 训练。'}</li>
              <li>• {isEn ? 'Daily cloud snapshots auto-expire after 30 days.' : '云端每日快照最多保留 30 天。'}</li>
              {coppaConsentAt && (
                <li>• {isEn ? `Parental consent recorded: ${new Date(coppaConsentAt).toLocaleDateString('en-US')}` : `已记录家长知情同意时间：${new Date(coppaConsentAt).toLocaleDateString('zh-CN')}`}</li>
              )}
            </ul>
            <div className="flex flex-wrap gap-3 text-xs font-bold text-sky-600">
              <a href="./privacy.html" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                {isEn ? 'Read COPPA Privacy Policy' : '查看 COPPA 隐私政策'} <ExternalLink size={12} />
              </a>
              <a href="./terms.html" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                {isEn ? 'Terms & 30-Day Refund Policy' : '服务条款与 30 天退款政策'} <ExternalLink size={12} />
              </a>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <Button
                variant="danger"
                size="sm"
                className="w-full"
                onClick={() => setDeleteGateOpen(true)}
              >
                <Trash2 size={14} className="inline mr-1.5" />
                {isEn ? 'Permanently Delete All Family Data' : '永久删除本家庭全部数据（COPPA 注销）'}
              </Button>
            </div>
          </Card>
        </>
      )}

      <UpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        state={state}
        parentEmail={parentEmail}
      />

      <ParentalGateModal
        open={deleteGateOpen}
        onClose={() => setDeleteGateOpen(false)}
        onVerified={() => {
          setDeleteGateOpen(false);
          setDeleteConfirmOpen(true);
        }}
        purposeEn="Parent verification is required before permanently deleting child data."
        purposeZh="永久删除家庭与孩子数据前，请先完成家长成人验证。"
      />

      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title={isEn ? 'Confirm Permanent Deletion' : '确认永久删除全部数据'}
      >
        <div className="text-center space-y-3">
          <AlertTriangle className="text-rose-500 mx-auto" size={44} />
          <div className="font-bold text-slate-800">
            {isEn ? 'This action cannot be undone.' : '删除后无法恢复！'}
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {isEn
              ? 'All stars, pet progress, voice notes, and local/cloud caches for this family profile will be wiped immediately and you will be signed out.'
              : '将立即清空本家庭的星星、宠物、语音记录与本地/云端缓存，并退出家长账号。'}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={() => setDeleteConfirmOpen(false)}>
              {isEn ? 'Cancel' : '取消'}
            </Button>
            <Button variant="danger" className="flex-1" disabled={deleting} onClick={() => void handlePermanentDelete()}>
              {deleting ? (isEn ? 'Deleting...' : '删除中...') : (isEn ? 'Delete Everything' : '确认永久删除')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
