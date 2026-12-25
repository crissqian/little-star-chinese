import { useState } from 'react';
import { Modal, Button } from '@/components/ui';
import { ParentalGateModal } from '@/components/ParentalGateModal';
import { Check, Crown, ExternalLink, ShieldCheck, KeyRound } from 'lucide-react';
import {
  getBillingConfig,
  buildCheckoutUrl,
  isValidPassCode,
  type BillingPlan,
} from '@/lib/billing';
import { useHeritagePrefs } from '@/lib/heritagePrefs';
import { updateState } from '@/lib/syncEngine';
import type { AppState } from '@/types';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  parentEmail?: string;
}

export function UpgradeModal({ open, onClose, state, parentEmail }: UpgradeModalProps) {
  const { parentLocale } = useHeritagePrefs();
  const isEn = parentLocale === 'en';
  const config = getBillingConfig();
  const [pendingPlan, setPendingPlan] = useState<BillingPlan | null>(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [passCode, setPassCode] = useState('');
  const [codeMsg, setCodeMsg] = useState('');

  const requestCheckout = (plan: BillingPlan) => {
    setPendingPlan(plan);
    setGateOpen(true);
    setNotice('');
  };

  const handleGateVerified = () => {
    setGateOpen(false);
    if (!pendingPlan) return;
    const url = buildCheckoutUrl(pendingPlan, state.familyCode, parentEmail);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      setNotice(
        isEn
          ? 'Checkout opened in a new tab. After payment, paste your LSC-XXXX-XXXX Pass Code below (or wait for webhook sync).'
          : '已在新标签页打开美元结账页。付款后可在下方输入订单激活码（LSC-XXXX-XXXX）或等待自动同步。',
      );
    } else {
      setNotice(
        isEn
          ? `Checkout URL not configured yet (set VITE_CHECKOUT_URL_LIFETIME / VITE_CHECKOUT_URL_ANNUAL for Creem, Lemon Squeezy, Paddle, or Stripe). Support: ${config.supportEmail}`
          : `尚未配置结账链接（请在环境变量中配置 Creem / Lemon Squeezy / Paddle / Stripe 的 VITE_CHECKOUT_URL_LIFETIME）。客服：${config.supportEmail}`,
      );
    }
  };

  const handleActivateCode = () => {
    const normalized = passCode.trim().toUpperCase();
    if (!isValidPassCode(normalized)) {
      setCodeMsg(
        isEn
          ? 'Invalid format. Pass codes look like LSC-ABCD-1234.'
          : '激活码格式不正确，示例：LSC-ABCD-1234。',
      );
      return;
    }
    updateState((s) => {
      s.planTier = 'family_pass';
      s.planActivatedAt = new Date().toISOString();
      s.planOrderRef = normalized;
    });
    setCodeMsg(isEn ? 'Founding Family Pass activated! Thank you.' : '创始家庭版已激活，感谢支持！');
    setPassCode('');
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={isEn ? 'Upgrade to Founding Family Pass' : '升级创始家庭版（美元一次性买断）'}
      >
        <div className="space-y-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800 flex items-start gap-2">
            <ShieldCheck size={16} className="shrink-0 mt-0.5 text-emerald-600" />
            <div>
              {isEn
                ? 'Zero ads · Zero auto-renewal traps · 30-day no-questions-asked money-back guarantee.'
                : '零广告 · 永不悄悄自动续费 · 30 天无理由全额退款保障。'}
            </div>
          </div>

          <div className="space-y-3">
            {config.plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl border-2 p-4 space-y-2.5 ${
                  plan.id === 'lifetime'
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-slate-800 flex items-center gap-1.5 text-sm">
                      {plan.id === 'lifetime' && <Crown size={15} className="text-amber-500" />}
                      {isEn ? plan.nameEn : plan.nameZh}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {isEn ? plan.cadenceEn : plan.cadenceZh}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-black text-slate-900">${plan.priceUsd}</div>
                    <div className="text-[10px] font-bold text-slate-400">USD</div>
                  </div>
                </div>

                <ul className="space-y-1 text-xs text-slate-600">
                  {(isEn ? plan.highlightsEn : plan.highlightsZh).map((h) => (
                    <li key={h} className="flex items-start gap-1.5">
                      <Check size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className="w-full"
                  variant={plan.id === 'lifetime' ? 'success' : 'secondary'}
                  size="sm"
                  onClick={() => requestCheckout(plan)}
                >
                  <ExternalLink size={14} className="mr-1.5 inline" />
                  {isEn
                    ? `Unlock for $${plan.priceUsd} USD`
                    : `立即解锁（$${plan.priceUsd} 美元）`}
                </Button>
              </div>
            ))}
          </div>

          {notice && (
            <div className="text-xs bg-sky-50 border border-sky-200 text-sky-800 rounded-xl p-3 leading-relaxed">
              {notice}
            </div>
          )}

          <div className="border-t border-slate-100 pt-3 space-y-2">
            <div className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <KeyRound size={14} className="text-slate-400" />
              {isEn ? 'Already purchased? Enter Pass Code' : '已付款？输入订单激活码'}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={passCode}
                onChange={(e) => { setPassCode(e.target.value.toUpperCase()); setCodeMsg(''); }}
                placeholder="LSC-XXXX-XXXX"
                className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-xl border border-slate-200 focus:border-sky-400 focus:outline-none"
              />
              <Button size="sm" variant="primary" onClick={handleActivateCode}>
                {isEn ? 'Activate' : '激活'}
              </Button>
            </div>
            {codeMsg && <div className="text-xs font-semibold text-emerald-700">{codeMsg}</div>}
          </div>
        </div>
      </Modal>

      <ParentalGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        onVerified={handleGateVerified}
        purposeEn="Parent verification is required before opening USD billing checkout."
        purposeZh="打开美元支付页面前需要完成家长成人验证。"
      />
    </>
  );
}
