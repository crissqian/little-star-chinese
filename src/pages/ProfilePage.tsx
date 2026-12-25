import { useState, useRef, useEffect } from 'react';
import type { AppState } from '@/types';
import { Card, Button, StarBadge, Modal } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { BadgeWall } from '@/components/BadgeWall';
import { isSoundMuted, setSoundMuted } from '@/lib/soundFx';
import { importOldArchive, getStoredFamilyCode, forceSyncNow } from '@/lib/syncEngine';
import { STICKER_PACKS, type StickerDef } from '@/lib/stickers';
import { PetSVG } from '@/components/PetSVG';
import { ParentalGateModal } from '@/components/ParentalGateModal';
import { User, Upload, LogOut, Shield, ChevronRight, ChevronDown, ChevronUp, Download, Check, Smartphone, Lock, Volume2, VolumeX, RefreshCw } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ProfilePageProps {
  state: AppState;
  onParentMode: () => void;
  onSwitchFamily: () => void;
}

export function ProfilePage({ state, onParentMode, onSwitchFamily }: ProfilePageProps) {
  const [showPin, setShowPin] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMsg, setImportMsg] = useState('');
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [stickerAlbumOpen, setStickerAlbumOpen] = useState(false);
  const [stickerZoom, setStickerZoom] = useState<StickerDef | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [syncMsg, setSyncMsg] = useState('');
  const [syncingNow, setSyncingNow] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(display-mode: standalone)');
    setIsStandalone(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsStandalone(e.matches);
    mq.addEventListener('change', handler);

    const onBIP = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBIP);

    return () => {
      mq.removeEventListener('change', handler);
      window.removeEventListener('beforeinstallprompt', onBIP);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const handleImport = async () => {
    try {
      const data = JSON.parse(importText);
      const res = await importOldArchive(getStoredFamilyCode(), data);
      if (res.ok) {
        setImportMsg('导入成功！旧数据已写入云端');
        setTimeout(() => { setShowImport(false); setImportMsg(''); setImportText(''); }, 2000);
      } else {
        setImportMsg(res.error || '导入失败，请刷新后重试');
      }
    } catch {
      setImportMsg('JSON 格式错误，请检查');
    }
  };

  const handleExport = () => {
    try {
      const json = JSON.stringify(state, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
      a.href = url;
      a.download = `小星星备份_${state.familyCode}_${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setImportMsg('已导出，请妥善保存该文件');
    } catch {
      setImportMsg('导出失败');
    }
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImportText(reader.result as string);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title="我的档案"
        subtitle="成长勋章 · 贴纸收藏 · 家长入口"
        theme="sky"
        mood="happy"
        icon={<User size={15} />}
        right={<StarBadge amount={state.stars + state.bank.checking + state.bank.fixed} size="md" />}
      />

      {/* Profile card */}
      <Card className="p-5 bg-gradient-to-br from-sky-50 to-indigo-50">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white flex items-center justify-center text-4xl shadow-sm">
            {state.avatar}
          </div>
          <div>
            <div className="font-bold text-lg text-gray-800">{state.childName}</div>
            <div className="text-sm text-gray-400">家庭码: {state.familyCode}</div>
            <div className="text-xs text-amber-600 mt-1">
              手上 ⭐{state.stars} · 存钱罐 ⭐{state.bank.checking + state.bank.fixed}
            </div>
          </div>
          <div className="ml-auto">
            <StarBadge amount={state.stars + state.bank.checking + state.bank.fixed} size="lg" />
          </div>
        </div>
      </Card>

      {/* Stats summary */}
      <Card className="p-4">
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="bg-sky-50 rounded-xl py-3">
            <div className="text-xl font-bold text-sky-600">{state.answerRecords.reduce((a, b) => a + b.correct, 0)}</div>
            <div className="text-xs text-gray-400">累计答对</div>
          </div>
          <div className="bg-amber-50 rounded-xl py-3">
            <div className="text-xl font-bold text-amber-600">{state.stars}</div>
            <div className="text-xs text-gray-400">手上星星</div>
          </div>
          <div className="bg-indigo-50 rounded-xl py-3">
            <div className="text-xl font-bold text-indigo-600">{state.bank.checking + state.bank.fixed}</div>
            <div className="text-xs text-gray-400">存钱罐</div>
          </div>
          <div className="bg-emerald-50 rounded-xl py-3">
            <div className="text-xl font-bold text-emerald-600">{state.journals.length}</div>
            <div className="text-xs text-gray-400">周记篇数</div>
          </div>
        </div>
      </Card>

      {/* Duolingo-style Achievement Badges */}
      <BadgeWall state={state} />

      {/* Install to home screen */}
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Smartphone className="text-sky-500" size={20} />
          <div className="font-bold text-gray-800">安装到平板桌面</div>
        </div>
        {isStandalone ? (
          <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 rounded-xl p-3">
            <Check size={18} />
            已安装 ✓
          </div>
        ) : (
          <div className="space-y-2">
            {installPrompt && (
              <Button className="w-full" onClick={handleInstall}>
                <Download size={16} className="mr-1.5" /> 安装到桌面
              </Button>
            )}
            <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2.5 leading-relaxed">
              iPad Safari: Share → Add to Home Screen（添加到主屏幕）
            </div>
          </div>
        )}
      </Card>

      {/* Sticker album */}
      <Card className="p-4">
        <button
          onClick={() => setStickerAlbumOpen((v) => !v)}
          className="w-full flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <span className="text-lg">🎨</span>
            <span className="font-bold text-gray-800">我的贴纸册</span>
          </div>
          {stickerAlbumOpen ? <ChevronUp className="text-gray-400" size={18} /> : <ChevronDown className="text-gray-400" size={18} />}
        </button>
        {stickerAlbumOpen && (
          <div className="mt-4 space-y-4">
            {STICKER_PACKS.map((pack) => {
              const owned = state.stickers.includes(pack.id);
              const pet = state.pets.find((p) => p.breed === pack.breed);
              return (
                <div key={pack.id}>
                  <div className="text-sm font-medium text-gray-600 mb-2">{pack.name}</div>
                  {owned ? (
                    <div className="grid grid-cols-5 gap-2">
                      {pack.stickers.map((sticker) => {
                        const key = `${pack.id}-${sticker.mood}`;
                        const errored = imgErrors[key];
                        return (
                          <button
                            key={sticker.mood}
                            onClick={() => setStickerZoom(sticker)}
                            className="aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-pink-50 to-amber-50 flex items-center justify-center hover:scale-105 transition-transform"
                          >
                            {errored && pet ? (
                              <div className="w-full h-full flex items-center justify-center">
                                <PetSVG pet={pet} size={60} showAccessories={false} />
                              </div>
                            ) : (
                              <img
                                src={sticker.url}
                                alt={sticker.label}
                                loading="lazy"
                                className="w-full h-full object-contain"
                                onError={() => setImgErrors((prev) => ({ ...prev, [key]: true }))}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 bg-gray-50 rounded-xl p-3">
                      <Lock className="text-gray-400" size={20} />
                      <span className="text-sm text-gray-400">去商城解锁</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Menu items */}
      <Card className="divide-y divide-gray-100">
        <button
          onClick={() => {
            const next = !muted;
            setMuted(next);
            setSoundMuted(next);
          }}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            {muted ? <VolumeX className="text-slate-400" size={20} /> : <Volume2 className="text-[#58CC02]" size={20} />}
            <span className="font-medium text-gray-700">答题音效</span>
          </div>
          <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${muted ? 'bg-slate-100 text-slate-500' : 'bg-[#E9F9DB] text-[#3B8C00]'}`}>
            {muted ? '已静音' : '已开启'}
          </span>
        </button>

        <button
          onClick={() => setShowPin(true)}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <Shield className="text-sky-500" size={20} />
            <span className="font-medium text-gray-700">家长中心 · Parent Center</span>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </button>

        <button
          onClick={async () => {
            setSyncingNow(true);
            const res = await forceSyncNow();
            setSyncingNow(false);
            setSyncMsg(res.msg);
            setTimeout(() => setSyncMsg(''), 3500);
          }}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <RefreshCw className={`text-emerald-500 ${syncingNow ? 'animate-spin' : ''}`} size={20} />
            <div className="text-left">
              <div className="font-medium text-gray-700">立即同步云端</div>
              <div className="text-[11px] text-gray-400">
                {syncMsg || `家庭码 ${state.familyCode} · 云端版本 rev ${state.rev || 0}`}
              </div>
            </div>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </button>

        <button
          onClick={() => setShowImport(true)}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <Upload className="text-emerald-500" size={20} />
            <span className="font-medium text-gray-700">数据备份 / 恢复</span>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </button>

        <button
          onClick={onSwitchFamily}
          className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
        >
          <div className="flex items-center gap-3">
            <LogOut className="text-gray-400" size={20} />
            <span className="font-medium text-gray-700">切换家庭 / Switch Family</span>
          </div>
          <ChevronRight className="text-gray-300" size={18} />
        </button>
      </Card>

      {/* COPPA Parental Gate modal */}
      <ParentalGateModal
        open={showPin}
        onClose={() => setShowPin(false)}
        onVerified={() => {
          setShowPin(false);
          onParentMode();
        }}
        purposeEn="Solve this quick parent check to open Parent Center (Weekly Report, Script & Level, Billing, and COPPA Privacy)."
        purposeZh="完成成人算术验证即可进入家长中心（周报、繁简切换、账单与 COPPA 隐私管理）。"
      />

      {/* Import modal */}
      <Modal open={showImport} onClose={() => setShowImport(false)} title="数据备份">
        <div className="space-y-3">
          <div className="text-sm text-gray-500">
            换设备、换网址或重装前，先导出一份 JSON 存好；换好之后再导入回来。导入会自动补齐品种和 ID 字段，并写入云端。
          </div>
          <Button variant="secondary" className="w-full" onClick={handleExport}>
            <span className="inline-flex items-center gap-2"><Download size={16} /> 导出当前数据</span>
          </Button>
          <div className="text-xs text-center text-gray-400">—— 以下为导入 ——</div>
          <input
            ref={fileRef}
            type="file"
            accept=".json"
            onChange={handleFile}
            className="hidden"
          />
          <Button variant="secondary" className="w-full" onClick={() => fileRef.current?.click()}>
            选择 JSON 文件
          </Button>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="或粘贴 JSON 内容..."
            className="w-full p-3 rounded-xl border border-gray-200 text-sm focus:border-emerald-400 focus:outline-none"
            rows={4}
          />
          {importMsg && (
            <div className="text-sm text-center text-emerald-600 bg-emerald-50 rounded-lg p-2">{importMsg}</div>
          )}
          <Button className="w-full" onClick={handleImport} disabled={!importText.trim()}>
            确认导入
          </Button>
        </div>
      </Modal>

      {/* Sticker zoom modal */}
      <Modal open={!!stickerZoom} onClose={() => setStickerZoom(null)} title="贴纸预览">
        {stickerZoom && (
          <div className="text-center">
            <div className="relative bg-white rounded-2xl p-4 inline-block">
              <img
                src={stickerZoom.url}
                alt={stickerZoom.label}
                loading="lazy"
                className="w-48 h-48 object-contain"
                onError={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  img.style.display = 'none';
                }}
              />
            </div>
            <div className="font-bold text-gray-800 mt-3">{stickerZoom.label}</div>
            <div className="text-xs text-gray-400 mt-1">长按图片可保存</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
