import type { AppState } from '@/types';

export type PaymentProvider = 'creem' | 'lemonsqueezy' | 'paddle' | 'stripe' | 'unconfigured';

export interface BillingPlan {
  id: 'lifetime' | 'annual';
  nameEn: string;
  nameZh: string;
  priceUsd: number;
  cadenceEn: string;
  cadenceZh: string;
  badgeEn?: string;
  badgeZh?: string;
  checkoutUrl: string;
  highlightsEn: string[];
  highlightsZh: string[];
}

export interface BillingConfig {
  provider: PaymentProvider;
  supportEmail: string;
  plans: BillingPlan[];
}

const env = (import.meta.env ?? {}) as Record<string, string | undefined>;

export function getBillingConfig(): BillingConfig {
  const rawProvider = (env.VITE_PAYMENT_PROVIDER || '').toLowerCase();
  const provider: PaymentProvider =
    rawProvider === 'creem' ||
    rawProvider === 'lemonsqueezy' ||
    rawProvider === 'paddle' ||
    rawProvider === 'stripe'
      ? rawProvider
      : 'unconfigured';

  const lifetimeUrl = (env.VITE_CHECKOUT_URL_LIFETIME || '').trim();
  const annualUrl = (env.VITE_CHECKOUT_URL_ANNUAL || '').trim();
  const supportEmail = (env.VITE_SUPPORT_EMAIL || 'hello@littlestarchinese.com').trim();

  return {
    provider,
    supportEmail,
    plans: [
      {
        id: 'lifetime',
        nameEn: 'Founding Family Pass (Lifetime)',
        nameZh: '创始家庭买断版（永久有效）',
        priceUsd: 29,
        cadenceEn: 'One-time payment · Never auto-renews',
        cadenceZh: '一次性买断 · 永不自动扣费',
        badgeEn: 'Most Popular',
        badgeZh: '最受欢迎',
        checkoutUrl: lifetimeUrl,
        highlightsEn: [
          'Up to 3 child profiles with isolated cloud sync (iPad / Mac / Web)',
          'Full Heritage Level 0–1 + Grade 2 curriculum (1,000+ characters & stories)',
          'Instant Simplified & Traditional Chinese + Taiwan Mandarin audio preference',
          'Weekly Parent Progress Cards, 30-day snapshots & 30-day money-back guarantee',
        ],
        highlightsZh: [
          '最多支持 3 个孩子档案，iPad / Mac / 网页端云同步隔离',
          '解锁启蒙 Level 0–1 + 二年级完整题库（1,000+ 字与分层阅读）',
          '一键切换简体 / 繁體（含优先台湾国语发音）',
          '每周家长成长周报长图、30 天云端快照 + 30 天无理由退款',
        ],
      },
      {
        id: 'annual',
        nameEn: 'Annual Family Pass',
        nameZh: '家庭年度通行证',
        priceUsd: 24,
        cadenceEn: 'Per year · Manual renewal only (no auto-charge)',
        cadenceZh: '每年一次 · 手动续费（绝不悄悄扣款）',
        checkoutUrl: annualUrl,
        highlightsEn: [
          'All Founding Family Pass features for 12 full months',
          'Zero auto-renewal trap — renew only if your family loves it',
          '30-day no-questions-asked full refund',
        ],
        highlightsZh: [
          '12 个月完整使用家庭版全部功能与题库',
          '无自动续费套路，到期由家长自主决定是否续费',
          '同样享受 30 天无理由全额退款保障',
        ],
      },
    ],
  };
}

/**
 * Build a Merchant-of-Record checkout URL carrying non-PII family reference metadata
 * so webhooks can automatically activate `planTier = 'family_pass'`.
 */
export function buildCheckoutUrl(plan: BillingPlan, familyCode: string, parentEmail?: string): string | null {
  if (!plan.checkoutUrl) return null;
  try {
    const url = new URL(plan.checkoutUrl);
    if (familyCode) url.searchParams.set('reference_id', familyCode);
    if (parentEmail) url.searchParams.set('checkout[email]', parentEmail);
    url.searchParams.set('plan', plan.id);
    return url.toString();
  } catch {
    return null;
  }
}

export function isFamilyPassActive(state: Pick<AppState, 'planTier'>): boolean {
  return state.planTier === 'family_pass';
}

/**
 * Validate a manual license/order code format (`LSC-XXXX-XXXX`) issued via email/webhook
 * so parents can activate their Founding Family Pass on any device immediately.
 */
export function isValidPassCode(code: string): boolean {
  return /^LSC-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code.trim().toUpperCase());
}
