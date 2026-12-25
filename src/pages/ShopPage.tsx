import { useState } from 'react';
import type { AppState, ShopItemDef } from '@/types';
import { Card, Button, StarBadge, Modal } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { shopItems } from '@/lib/content';
import { updateState } from '@/lib/syncEngine';
import { chargeStars } from '@/lib/spend';
import { STICKER_PACKS } from '@/lib/stickers';
import { SHOP_ICONS } from '@/lib/shopIcons';
import { ShoppingBag, Check } from 'lucide-react';

interface ShopPageProps {
  state: AppState;
}

export function ShopPage({ state }: ShopPageProps) {
  const [filter, setFilter] = useState<string>('all');
  const [selected, setSelected] = useState<ShopItemDef | null>(null);
  const [bought, setBought] = useState(false);
  const [stickerMsg, setStickerMsg] = useState('');

  const categories = [
    { id: 'all', label: '全部' },
    { id: 'food', label: '食物' },
    { id: 'drink', label: '饮水' },
    { id: 'medicine', label: '药品' },
    { id: 'checkup', label: '体检' },
    { id: 'toy', label: '玩具' },
    { id: 'accessory', label: '配饰' },
  ];

  const filtered = filter === 'all' ? shopItems : shopItems.filter((i) => i.type === filter);

  const handleBuy = (item: ShopItemDef) => {
    setSelected(item);
    setBought(false);
  };

  const confirmBuy = () => {
    if (!selected) return;
    if (state.stars < selected.cost) return;
    updateState((s) => {
      if (!chargeStars(s, selected.cost)) return;
      const existing = s.inventory.find((i) => i.itemId === selected.id);
      if (existing) existing.quantity += 1;
      else s.inventory.push({ itemId: selected.id, quantity: 1 });
    });
    setBought(true);
  };

  const handleBuyStickerPack = (packId: string, price: number) => {
    if (state.stickers.includes(packId)) return;
    if (state.stars < price) {
      setStickerMsg('星星余额不足');
      setTimeout(() => setStickerMsg(''), 2000);
      return;
    }
    updateState((s) => {
      if (!chargeStars(s, price)) return;
      if (!s.stickers.includes(packId)) s.stickers.push(packId);
    });
    setStickerMsg('解锁成功！贴纸已加入收藏');
    setTimeout(() => setStickerMsg(''), 2000);
  };

  return (
    <div className="space-y-4">
      <PageBanner
        title="星星商城"
        subtitle="给猫咪挑粮食、玩具与可爱贴纸"
        theme="indigo"
        mood="cheer"
        icon={<ShoppingBag size={15} />}
        right={<StarBadge amount={state.stars} size="lg" />}
      />

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setFilter(c.id)}
            className={`px-3.5 py-1.5 rounded-2xl text-sm font-extrabold whitespace-nowrap transition-all ${
              filter === c.id
                ? 'bg-[#6366F1] text-white border-b-4 border-[#4338CA]'
                : 'bg-white text-slate-500 border-2 border-slate-200 hover:border-[#A5B4FC]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Items grid */}
      <div className="grid grid-cols-2 gap-3">
        {filtered.map((item) => {
          const inInv = state.inventory.find((i) => i.itemId === item.id);
          const canAfford = state.stars >= item.cost;
          return (
            <Card key={item.id} className="p-3">
              <div className="text-center">
                <div className="flex items-center justify-center h-16 mb-2">
                  <img
                    src={SHOP_ICONS[item.id]}
                    alt={item.name}
                    width={64}
                    height={64}
                    loading="lazy"
                    className="w-16 h-16 object-contain"
                    onError={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      img.style.display = 'none';
                      const span = document.createElement('span');
                      span.className = 'text-4xl';
                      span.textContent = item.icon;
                      img.parentElement?.appendChild(span);
                    }}
                  />
                </div>
                <div className="font-bold text-sm text-gray-800">{item.name}</div>
                <div className="text-xs text-gray-400 mt-1">{item.description}</div>
                <div className="mt-2 flex items-center justify-center gap-1">
                  <StarBadge amount={item.cost} size="sm" />
                  {inInv && <span className="text-xs text-gray-400">x{inInv.quantity}</span>}
                </div>
                <Button
                  size="sm"
                  variant={canAfford ? 'primary' : 'secondary'}
                  disabled={!canAfford}
                  className="w-full mt-2"
                  onClick={() => handleBuy(item)}
                >
                  {canAfford ? '购买' : '星星不够'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Sticker packs section */}
      <div className="pt-2">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🎨</span>
          <h3 className="font-bold text-gray-800">猫咪贴纸包</h3>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {STICKER_PACKS.map((pack) => {
            const owned = state.stickers.includes(pack.id);
            const canAfford = state.stars >= pack.price;
            const coverUrl = pack.stickers.find((s) => s.mood === 'happy')?.url;
            return (
              <Card key={pack.id} className="p-3">
                <div className="text-center">
                  <div className="w-full aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-pink-50 to-amber-50 mb-2 flex items-center justify-center">
                    <img
                      src={coverUrl}
                      alt={pack.name}
                      loading="lazy"
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="font-bold text-sm text-gray-800">{pack.name}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{pack.subtitle}</div>
                  <div className="mt-2 flex items-center justify-center gap-1">
                    <StarBadge amount={pack.price} size="sm" />
                  </div>
                  {owned ? (
                    <div className="w-full mt-2 py-2 rounded-xl bg-emerald-50 text-emerald-600 text-sm font-medium flex items-center justify-center gap-1">
                      <Check size={14} /> 已获得
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant={canAfford ? 'primary' : 'secondary'}
                      disabled={!canAfford}
                      className="w-full mt-2"
                      onClick={() => handleBuyStickerPack(pack.id, pack.price)}
                    >
                      {canAfford ? '解锁' : '星星不够'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
        {stickerMsg && (
          <div className="mt-2 text-center text-sm text-emerald-600 bg-emerald-50 rounded-lg p-2">{stickerMsg}</div>
        )}
      </div>

      {/* Buy confirmation modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="确认购买">
        {selected && !bought && (
          <div className="text-center">
            <div className="flex items-center justify-center h-20 mb-3">
              <img
                src={SHOP_ICONS[selected.id]}
                alt={selected.name}
                width={64}
                height={64}
                loading="lazy"
                className="w-16 h-16 object-contain"
                onError={(e) => {
                  const img = e.currentTarget as HTMLImageElement;
                  img.style.display = 'none';
                  const span = document.createElement('span');
                  span.className = 'text-5xl';
                  span.textContent = selected.icon;
                  img.parentElement?.appendChild(span);
                }}
              />
            </div>
            <div className="font-bold text-lg text-gray-800">{selected.name}</div>
            <div className="text-sm text-gray-400 mt-1">{selected.description}</div>
            <div className="mt-3 mb-4">
              <StarBadge amount={selected.cost} size="lg" />
            </div>
            <Button
              variant={state.stars >= selected.cost ? 'primary' : 'secondary'}
              disabled={state.stars < selected.cost}
              className="w-full"
              onClick={confirmBuy}
            >
              确认购买 ({state.stars >= selected.cost ? '够了' : '星星不够'})
            </Button>
          </div>
        )}
        {selected && bought && (
          <div className="text-center">
            <div className="text-5xl mb-3">🎉</div>
            <div className="font-bold text-lg text-gray-800">购买成功！</div>
            <div className="text-sm text-gray-400 mt-1">已放入背包</div>
            <Button className="w-full mt-4" onClick={() => setSelected(null)}>
              <Check size={16} className="mr-1" /> 好的
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
