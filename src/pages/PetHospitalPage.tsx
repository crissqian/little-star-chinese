import { useState } from 'react';
import type { AppState } from '@/types';
import { Card, Button, StarBadge, ProgressBar, StatusTag, getPetStatusTags } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { PetSVG, getMoodLabel } from '@/components/PetSVG';
import { shopItems } from '@/lib/content';
import { SHOP_ICONS } from '@/lib/shopIcons';
import { updateState } from '@/lib/syncEngine';
import { chargeStars } from '@/lib/spend';
import { FEED_STAR_COST, WATER_STAR_COST, BATH_STAR_COST, VET_STAR_COST } from '@/lib/economy';
import { PawPrint, Droplet, Utensils, Stethoscope, ShowerHead, Sparkles } from 'lucide-react';

interface PetHospitalPageProps {
  state: AppState;
}

export function PetHospitalPage({ state }: PetHospitalPageProps) {
  const [selectedPet, setSelectedPet] = useState(0);
  const pet = state.pets[selectedPet];
  const [message, setMessage] = useState('');

  const showMessage = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 2000);
  };

  const applyItem = (itemId: string) => {
    const item = shopItems.find((i) => i.id === itemId);
    if (!item) return;
    const inInv = state.inventory.find((i) => i.itemId === itemId);
    if (!inInv || inInv.quantity <= 0) {
      showMessage('背包里没有这个物品');
      return;
    }
    updateState((s) => {
      const p = s.pets[selectedPet];
      if (item.effect) {
        if (item.effect.hunger) p.hunger = Math.max(0, Math.min(100, p.hunger + item.effect.hunger));
        if (item.effect.thirst) p.thirst = Math.max(0, Math.min(100, p.thirst + item.effect.thirst));
        if (item.effect.health) {
          p.health = Math.max(0, Math.min(100, p.health + item.effect.health));
          if (item.type === 'medicine' && p.health > 50) p.isSick = false;
        }
        if (item.effect.happiness) p.happiness = Math.max(0, Math.min(100, p.happiness + item.effect.happiness));
        if (item.effect.cleanliness) p.cleanliness = Math.max(0, Math.min(100, p.cleanliness + item.effect.cleanliness));
      }
      const inv = s.inventory.find((i) => i.itemId === itemId);
      if (inv) {
        inv.quantity -= 1;
        if (inv.quantity <= 0) {
          s.inventory = s.inventory.filter((i) => i.itemId !== itemId);
        }
      }
      if (item.type === 'checkup') {
        p.lastCheckup = new Date().toISOString();
      }
    });
    showMessage(`${item.name} 已使用！`);
  };

  /**
   * 三个快捷按钮都要花星（v3 起）。
   * 以前是免费的，等于「养猫不要钱」，星星在宠物这条线上没有出口；
   * 现在喂一口 2 星、洗澡 2 星，买猫粮（5 星 −30）比按按钮划算，孩子自己会算。
   */
  const feedFree = () => {
    let ok = false;
    updateState((s) => {
      if (!chargeStars(s, FEED_STAR_COST)) return;
      s.pets[selectedPet].hunger = Math.max(0, s.pets[selectedPet].hunger - 10);
      ok = true;
    });
    showMessage(ok ? `喂了一点食物 −${FEED_STAR_COST}⭐` : `星星不够啦，还差 ${FEED_STAR_COST - state.stars} 颗`);
  };

  const waterFree = () => {
    let ok = false;
    updateState((s) => {
      if (!chargeStars(s, WATER_STAR_COST)) return;
      s.pets[selectedPet].thirst = Math.max(0, s.pets[selectedPet].thirst - 10);
      ok = true;
    });
    showMessage(ok ? `喝了一点水 −${WATER_STAR_COST}⭐` : `星星不够啦，还差 ${WATER_STAR_COST - state.stars} 颗`);
  };

  const cleanPet = () => {
    let ok = false;
    updateState((s) => {
      if (!chargeStars(s, BATH_STAR_COST)) return;
      s.pets[selectedPet].cleanliness = Math.min(100, s.pets[selectedPet].cleanliness + 20);
      s.pets[selectedPet].happiness = Math.min(100, s.pets[selectedPet].happiness + 5);
      ok = true;
    });
    showMessage(ok ? `洗了个澡，干净多了 −${BATH_STAR_COST}⭐` : `星星不够啦，还差 ${BATH_STAR_COST - state.stars} 颗`);
  };

  /** 生病了必须带去看病：15 星，健康回到 60 并立即痊愈 */
  const visitVet = () => {
    let ok = false;
    updateState((s) => {
      if (!chargeStars(s, VET_STAR_COST)) return;
      const p = s.pets[selectedPet];
      p.health = Math.min(100, Math.max(60, p.health + 40));
      p.isSick = false;
      p.sicknessReason = undefined;
      ok = true;
    });
    showMessage(ok ? `带去看病了，花了 ${VET_STAR_COST}⭐` : `星星不够看医生，还差 ${VET_STAR_COST - state.stars} 颗`);
  };

  // Inventory items by type
  const foodItems = state.inventory.filter((i) => {
    const def = shopItems.find((s) => s.id === i.itemId);
    return def && (def.type === 'food' || def.type === 'drink');
  });
  const medItems = state.inventory.filter((i) => {
    const def = shopItems.find((s) => s.id === i.itemId);
    return def && (def.type === 'medicine' || def.type === 'checkup');
  });
  const toyItems = state.inventory.filter((i) => {
    const def = shopItems.find((s) => s.id === i.itemId);
    return def && def.type === 'toy';
  });

  return (
    <div className="space-y-4">
      <PageBanner
        title="宠物小屋"
        subtitle="喂食洗澡 · 换装打扮 · 细心照料"
        theme="pink"
        mood="happy"
        icon={<PawPrint size={15} />}
        right={<StarBadge amount={state.stars} size="md" />}
      />

      {/* Pet selector */}
      <div className="flex justify-center gap-2">
        {state.pets.map((p, i) => (
          <button
            key={p.id}
            onClick={() => setSelectedPet(i)}
            className={`px-4 py-1.5 rounded-2xl text-sm font-extrabold transition-all ${
              selectedPet === i
                ? 'bg-[#FF8FB1] text-white border-b-4 border-[#DB527D]'
                : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#FBB6CE]'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Pet display */}
      <Card className="p-4">
        <div className="bg-gradient-to-b from-pink-50 to-white rounded-xl p-3 flex justify-center">
          <PetSVG pet={pet} size={200} />
        </div>
        <div className="text-center mt-2">
          <div className="font-bold text-gray-800">{pet.name}</div>
          <div className="text-xs text-gray-400">
            {pet.breed === 'ragdoll' ? '布偶猫' : '英国短毛蓝猫'}
          </div>
          <div className="text-xs text-gray-500">{getMoodLabel(pet)}</div>
          <div className="flex justify-center gap-1 mt-2 flex-wrap">
            {getPetStatusTags(pet).map((tag, i) => (
              <StatusTag key={i} status={tag.status} text={tag.text} />
            ))}
          </div>
          {pet.isSick && (
            <div className="mt-2 bg-rose-50 border border-rose-200 rounded-lg p-2 text-sm text-rose-600">
              {pet.name}生病了！原因：{pet.sicknessReason || '需要治疗'}
            </div>
          )}
        </div>
      </Card>

      {/* Status bars */}
      <Card className="p-4 space-y-3">
        <ProgressBar value={100 - pet.hunger} label="饱足度" color="yellow" />
        <ProgressBar value={100 - pet.thirst} label="水分" color="sky" />
        <ProgressBar value={pet.health} label="健康" color="green" />
        <ProgressBar value={pet.happiness} label="快乐" color="yellow" />
        <ProgressBar value={pet.cleanliness} label="清洁" color="sky" />
      </Card>

      {message && (
        <div className="text-center text-sm font-medium text-amber-700 bg-amber-50 rounded-xl py-2">{message}</div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-3 gap-2">
        <Button variant="secondary" size="sm" onClick={feedFree} className="flex flex-col items-center gap-1">
          <Utensils size={20} /> 喂食
          <span className="text-[10px] text-amber-600 font-normal">−{FEED_STAR_COST}⭐</span>
        </Button>
        <Button variant="secondary" size="sm" onClick={waterFree} className="flex flex-col items-center gap-1">
          <Droplet size={20} /> 喂水
          <span className="text-[10px] text-amber-600 font-normal">−{WATER_STAR_COST}⭐</span>
        </Button>
        <Button variant="secondary" size="sm" onClick={cleanPet} className="flex flex-col items-center gap-1">
          <ShowerHead size={20} /> 洗澡
          <span className="text-[10px] text-amber-600 font-normal">−{BATH_STAR_COST}⭐</span>
        </Button>
      </div>

      <Button
        variant="secondary"
        className={`w-full flex items-center justify-center gap-2 ${pet.isSick ? 'ring-2 ring-rose-300' : ''}`}
        onClick={visitVet}
      >
        <Stethoscope size={20} /> 带它去看病
        <span className="text-xs text-amber-600 font-normal">−{VET_STAR_COST}⭐</span>
      </Button>

      {/* Inventory items */}
      {(foodItems.length > 0 || medItems.length > 0 || toyItems.length > 0) && (
        <Card className="p-4">
          <div className="font-bold text-gray-800 mb-3">背包物品</div>
          {foodItems.length > 0 && (
            <div className="mb-3">
              <div className="text-xs text-gray-400 mb-2">食物/饮水</div>
              <div className="flex gap-2 flex-wrap">
                {foodItems.map((inv) => {
                  const def = shopItems.find((s) => s.id === inv.itemId)!;
                  return (
                    <button
                      key={inv.itemId}
                      onClick={() => applyItem(inv.itemId)}
                      className="flex items-center gap-1 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
                    >
                      <span className="text-xl shrink-0 w-5 h-5 inline-flex items-center justify-center">
                        {(() => {
                          const url = SHOP_ICONS[def.id];
                          return url ? (
                            <img
                              src={url}
                              alt={def.name}
                              width={20}
                              height={20}
                              loading="lazy"
                              className="w-5 h-5 object-contain"
                              onError={(e) => {
                                const img = e.currentTarget as HTMLImageElement;
                                img.style.display = 'none';
                                const span = document.createElement('span');
                                span.className = 'text-xl';
                                span.textContent = def.icon;
                                img.parentElement?.appendChild(span);
                              }}
                            />
                          ) : <span className="text-xl">{def.icon}</span>;
                        })()}
                      </span>
                      <span className="text-xs text-gray-600">{def.name} x{inv.quantity}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {medItems.length > 0 && (
            <div className="mb-3">
              <div className="text-xs text-gray-400 mb-2 flex items-center gap-1"><Stethoscope size={14} /> 药品/体检</div>
              <div className="flex gap-2 flex-wrap">
                {medItems.map((inv) => {
                  const def = shopItems.find((s) => s.id === inv.itemId)!;
                  return (
                    <button
                      key={inv.itemId}
                      onClick={() => applyItem(inv.itemId)}
                      className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
                    >
                      <span className="text-xl shrink-0 w-5 h-5 inline-flex items-center justify-center">
                        {(() => {
                          const url = SHOP_ICONS[def.id];
                          return url ? (
                            <img
                              src={url}
                              alt={def.name}
                              width={20}
                              height={20}
                              loading="lazy"
                              className="w-5 h-5 object-contain"
                              onError={(e) => {
                                const img = e.currentTarget as HTMLImageElement;
                                img.style.display = 'none';
                                const span = document.createElement('span');
                                span.className = 'text-xl';
                                span.textContent = def.icon;
                                img.parentElement?.appendChild(span);
                              }}
                            />
                          ) : <span className="text-xl">{def.icon}</span>;
                        })()}
                      </span>
                      <span className="text-xs text-gray-600">{def.name} x{inv.quantity}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {toyItems.length > 0 && (
            <div>
              <div className="text-xs text-gray-400 mb-2 flex items-center gap-1"><Sparkles size={14} /> 玩具</div>
              <div className="flex gap-2 flex-wrap">
                {toyItems.map((inv) => {
                  const def = shopItems.find((s) => s.id === inv.itemId)!;
                  return (
                    <button
                      key={inv.itemId}
                      onClick={() => applyItem(inv.itemId)}
                      className="flex items-center gap-1 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2"
                    >
                      <span className="text-xl shrink-0 w-5 h-5 inline-flex items-center justify-center">
                        {(() => {
                          const url = SHOP_ICONS[def.id];
                          return url ? (
                            <img
                              src={url}
                              alt={def.name}
                              width={20}
                              height={20}
                              loading="lazy"
                              className="w-5 h-5 object-contain"
                              onError={(e) => {
                                const img = e.currentTarget as HTMLImageElement;
                                img.style.display = 'none';
                                const span = document.createElement('span');
                                span.className = 'text-xl';
                                span.textContent = def.icon;
                                img.parentElement?.appendChild(span);
                              }}
                            />
                          ) : <span className="text-xl">{def.icon}</span>;
                        })()}
                      </span>
                      <span className="text-xs text-gray-600">{def.name} x{inv.quantity}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Accessory management */}
      <Card className="p-4">
        <div className="font-bold text-gray-800 mb-3">配饰打扮</div>
        {(['hat', 'clothes', 'item'] as const).map((slot) => {
          const equipped = pet.accessories[slot];
          const owned = state.inventory.filter((i) => {
            const def = shopItems.find((s) => s.id === i.itemId);
            return def && def.type === 'accessory' && def.accessorySlot === slot;
          });
          return (
            <div key={slot} className="mb-3">
              <div className="text-xs text-gray-400 mb-1">
                {slot === 'hat' ? '帽子' : slot === 'clothes' ? '衣服' : '配饰'}
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => {
                    updateState((s) => { s.pets[selectedPet].accessories[slot] = null; });
                  }}
                  className={`px-3 py-2 rounded-lg text-xs border ${!equipped ? 'bg-gray-200 border-gray-300' : 'bg-white border-gray-200'}`}
                >
                  不戴
                </button>
                {owned.map((inv) => {
                  const def = shopItems.find((s) => s.id === inv.itemId)!;
                  const accKey = def.id === 'acc_item_star' ? 'star_toy' : def.id.replace(/acc_(hat|clo|clothes|item)_/, '');
                  return (
                    <button
                      key={inv.itemId}
                      onClick={() => {
                        updateState((s) => { s.pets[selectedPet].accessories[slot] = accKey; });
                      }}
                      className={`px-3 py-2 rounded-lg text-xs border ${equipped === accKey ? 'bg-pink-100 border-pink-300' : 'bg-white border-gray-200'}`}
                    >
                      {def.icon} {def.name}
                    </button>
                  );
                })}
                {owned.length === 0 && <span className="text-xs text-gray-300">去商城购买配饰</span>}
              </div>
            </div>
          );
        })}
      </Card>

      {message && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-gray-800 text-white px-4 py-2 rounded-xl text-sm z-40">
          {message}
        </div>
      )}
    </div>
  );
}
