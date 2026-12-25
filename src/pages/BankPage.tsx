import { useState } from 'react';
import type { AppState } from '@/types';
import { Card, Button, StarBadge, Modal } from '@/components/ui';
import { PageBanner } from '@/components/PageBanner';
import { updateState } from '@/lib/syncEngine';
import { nextInterestInDays, nextInterestAmount, INTEREST_PERIOD_DAYS } from '@/lib/dailySettle';
import { sideQuotaLeft } from '@/lib/sideIncome';
import { PiggyBank, TrendingUp, Lock, Unlock } from 'lucide-react';

interface BankPageProps {
  state: AppState;
}

export function BankPage({ state }: BankPageProps) {
  const [showDeposit, setShowDeposit] = useState<'checking' | 'fixed' | null>(null);
  const [amount, setAmount] = useState('');
  const [showWithdraw, setShowWithdraw] = useState<'checking' | 'fixed' | null>(null);

  const deposit = () => {
    const n = parseInt(amount, 10);
    if (!n || n <= 0 || n > state.stars) return;
    updateState((s) => {
      s.stars -= n;
      if (showDeposit === 'checking') {
        s.bank.checking += n;
      } else {
        // 只有「从 0 开始存」才重新起算 30 天；中途追加本金不重置计息日。
        // 否则孩子天天往里存钱，30 天的钟永远走不完，利息永远不到期。
        const wasEmpty = s.bank.fixed === 0;
        s.bank.fixed += n;
        if (wasEmpty) {
          s.bank.fixedDepositDate = new Date().toISOString();
          s.bank.lastInterestDate = undefined;
        }
      }
    });
    setShowDeposit(null);
    setAmount('');
  };

  const withdraw = () => {
    const n = parseInt(amount, 10);
    if (!n || n <= 0) return;
    if (showWithdraw === 'checking' && n > state.bank.checking) return;
    if (showWithdraw === 'fixed' && n > state.bank.fixed) return;
    updateState((s) => {
      if (showWithdraw === 'checking') {
        s.bank.checking -= n;
      } else {
        s.bank.fixed -= n;
      }
      s.stars += n;
    });
    setShowWithdraw(null);
    setAmount('');
  };

  const fixedDays = state.bank.fixedDepositDate
    ? Math.floor((Date.now() - new Date(state.bank.fixedDepositDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  return (
    <div className="space-y-4">
      <PageBanner
        title="星星小金库"
        subtitle="活期随存随取 · 定期攒出小利息"
        theme="amber"
        mood="happy"
        icon={<PiggyBank size={15} />}
        right={<StarBadge amount={state.stars} size="lg" />}
      />

      {/* Checking account */}
      <Card className="p-5 bg-gradient-to-br from-sky-50 to-blue-50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-sky-200 flex items-center justify-center">
              <Unlock size={20} className="text-sky-700" />
            </div>
            <div>
              <div className="font-bold text-gray-800">活期储蓄</div>
              <div className="text-xs text-gray-400">随存随取</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-sky-700">{state.bank.checking}</div>
            <div className="text-xs text-gray-400">⭐ 星星</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" onClick={() => setShowDeposit('checking')}>存入</Button>
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => setShowWithdraw('checking')}>取出</Button>
        </div>
      </Card>

      {/* Fixed account */}
      <Card className="p-5 bg-gradient-to-br from-amber-50 to-yellow-50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-amber-200 flex items-center justify-center">
              <Lock size={20} className="text-amber-700" />
            </div>
            <div>
              <div className="font-bold text-gray-800">定期储蓄</div>
              <div className="text-xs text-gray-400">
                利率 {Math.round(state.bank.fixedInterestRate * 100)}% · 已存 {fixedDays} 天
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-amber-700">{state.bank.fixed}</div>
            <div className="text-xs text-gray-400">⭐ 星星</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" onClick={() => setShowDeposit('fixed')}>存入</Button>
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => setShowWithdraw('fixed')}>取出</Button>
        </div>
        {state.bank.fixed > 0 && (
          <div className="mt-3 bg-amber-100/50 rounded-lg p-2 text-xs text-amber-700 space-y-1">
            <div className="flex items-center gap-1">
              <TrendingUp size={14} />
              每 {INTEREST_PERIOD_DAYS} 天结一次息：+{nextInterestAmount(state)} ⭐
            </div>
            <div className="text-amber-600/80">
              {nextInterestInDays(state) === 0
                ? sideQuotaLeft(state) < nextInterestAmount(state)
                  ? '利息已经算好了，等下周额度释放就到账（一分不会丢）'
                  : '今天就会结息，下次打开小金库就能看到'
                : `还有 ${nextInterestInDays(state)} 天结息`}
            </div>
            <div className="text-amber-600/60">
              到期那天，利息会真的加到你的星星里（不是只改数字）
            </div>
            <div className="text-amber-600/50">
              中途再存：不用重新等，从第一次存的那天算
            </div>
            <div className="text-amber-600/50">
              全部取出再存：要重新计时（真银行也是这样）
            </div>
          </div>
        )}
      </Card>

      {/* Tip */}
      <Card className="p-4">
        <div className="text-sm text-gray-500">
          <div className="font-bold text-gray-700 mb-2">学习理财小知识</div>
          <ul className="space-y-1 text-xs">
            <li>• 活期储蓄：随时可以存取，方便灵活</li>
            <li>• 定期储蓄：存得越久，利息越多</li>
            <li>• 把暂时不用的星星存起来，越攒越多！</li>
          </ul>
        </div>
      </Card>

      {/* Deposit/Withdraw modal */}
      <Modal
        open={!!showDeposit || !!showWithdraw}
        onClose={() => { setShowDeposit(null); setShowWithdraw(null); setAmount(''); }}
        title={showDeposit ? '存入星星' : '取出星星'}
      >
        <div className="space-y-3">
          <div className="text-sm text-gray-400">
            可用：{showDeposit ? state.stars : showWithdraw === 'checking' ? state.bank.checking : state.bank.fixed} ⭐
          </div>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="输入星星数量"
            className="w-full p-3 rounded-xl border border-gray-200 text-lg focus:border-amber-400 focus:outline-none"
          />
          <Button
            className="w-full"
            variant={showDeposit ? 'primary' : 'secondary'}
            onClick={showDeposit ? deposit : withdraw}
          >
            确认{showDeposit ? '存入' : '取出'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
