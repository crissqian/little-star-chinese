import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { toScript, convertBankScript } from '@/lib/chineseScript';
import {
  generateParentalGateChallenge,
  verifyParentalGateAnswer,
} from '@/lib/coppa';
import {
  getBillingConfig,
  buildCheckoutUrl,
  isValidPassCode,
} from '@/lib/billing';
import type { BankData } from '@/lib/bank';

const ROOT = resolve(__dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), 'utf-8');
}

describe('Path C P0: Simplified / Traditional Chinese script switcher', () => {
  it('converts common simplified characters and phrases accurately into Traditional Chinese', () => {
    expect(toScript('小星星学习岛', 'simplified')).toBe('小星星学习岛');
    expect(toScript('小星星学习岛', 'traditional')).toBe('小星星學習島');
    expect(toScript('图书馆借书', 'traditional')).toBe('圖書館借書');
    expect(toScript('护眼二十分钟', 'traditional')).toBe('護眼二十分鐘');
  });

  it('converts starter BankData without mutating the source simplified bank', () => {
    const raw = JSON.parse(readRepoFile('public/bank_heritage_starter.json')) as BankData;
    const trad = convertBankScript(raw, 'traditional');
    expect(raw.CHARS.some((c) => c.z === '学')).toBe(true);
    expect(trad.CHARS.some((c) => c.z === '學')).toBe(true);
    expect(trad.READING[0].t).toBe(toScript(raw.READING[0].t, 'traditional'));
  });
});

describe('Path C P0: Heritage Starter Level 0-1 curriculum bank', () => {
  it('contains valid schema, >=60 starter chars, >=15 everyday readings, and valid answer keys', () => {
    const bank = JSON.parse(readRepoFile('public/bank_heritage_starter.json')) as BankData;
    expect(bank.CHARS.length).toBeGreaterThanOrEqual(60);
    expect(bank.CONFUSE.length).toBeGreaterThanOrEqual(20);
    expect(bank.DUOYIN.length).toBeGreaterThanOrEqual(12);
    expect(bank.LOGIC.length).toBeGreaterThanOrEqual(12);
    expect(bank.READING.length).toBeGreaterThanOrEqual(15);
    expect(bank.BOOK.length).toBeGreaterThanOrEqual(5);
    expect(bank.WORDS.length).toBeGreaterThanOrEqual(20);
    expect(bank.SENTENCES.length).toBeGreaterThanOrEqual(15);
    expect((bank.MATH ?? []).length).toBeGreaterThanOrEqual(6);

    for (const r of bank.READING) {
      expect(r.qs.length).toBeGreaterThanOrEqual(2);
      for (const q of r.qs) {
        expect(q.o).toContain(q.a);
      }
    }
  });
});

describe('Path C P0: COPPA 2026 compliance & Parental Gate', () => {
  it('generates and verifies adult-level Parental Gate arithmetic challenges', () => {
    const ch = generateParentalGateChallenge(() => 0.5);
    expect(ch.answer).toBeGreaterThanOrEqual(36);
    expect(verifyParentalGateAnswer(ch, String(ch.answer))).toBe(true);
    expect(verifyParentalGateAnswer(ch, String(ch.answer + 1))).toBe(false);
    expect(verifyParentalGateAnswer(ch, 'abc')).toBe(false);
  });

  it('ships static crawlable COPPA Privacy Policy & Terms pages with zero ad trackers', () => {
    const privacy = readRepoFile('public/privacy.html');
    const terms = readRepoFile('public/terms.html');
    expect(privacy).toContain('COPPA');
    expect(privacy).toContain('Zero Ads');
    expect(privacy).toContain('Permanently Delete All Family Data');
    expect(terms).toContain('30-day');
    expect(terms).toContain('$29');
  });
});

describe('Path C P0: USD Billing & Pass Code validation', () => {
  it('exposes transparent anti-subscription-fatigue plans ($29 lifetime / $24 annual)', () => {
    const cfg = getBillingConfig();
    expect(cfg.plans).toHaveLength(2);
    expect(cfg.plans[0].priceUsd).toBe(29);
    expect(cfg.plans[1].priceUsd).toBe(24);
  });

  it('appends non-PII family reference_id to checkout URLs safely', () => {
    const built = buildCheckoutUrl(
      {
        id: 'lifetime',
        nameEn: 'Pass',
        nameZh: '买断',
        priceUsd: 29,
        cadenceEn: 'once',
        cadenceZh: '一次',
        checkoutUrl: 'https://checkout.example.com/buy/lsc',
        highlightsEn: [],
        highlightsZh: [],
      },
      'ABCD1234',
      'parent@example.com',
    );
    expect(built).toContain('reference_id=ABCD1234');
    expect(built).toContain('plan=lifetime');
  });

  it('validates LSC-XXXX-XXXX Pass Code format strictly', () => {
    expect(isValidPassCode('LSC-AB12-CD34')).toBe(true);
    expect(isValidPassCode('lsc-99aa-88bb')).toBe(true);
    expect(isValidPassCode('INVALID')).toBe(false);
  });
});

describe('Path C P0: Overseas English GEO & AI Crawler readiness', () => {
  it('allows AI search crawlers in robots.txt and publishes English GEO guides + llms.txt', () => {
    const robots = readRepoFile('public/robots.txt');
    expect(robots).toContain('OAI-SearchBot');
    expect(robots).toContain('PerplexityBot');
    expect(robots).toContain('Bingbot');

    const llms = readRepoFile('public/llms.txt');
    expect(llms).toContain('Little Star Chinese');
    expect(llms).toContain('$29');

    const guide = readRepoFile('public/guide/index.html');
    expect(guide).toContain('FAQPage');
    expect(guide).toContain('HowTo');
    expect(guide).toContain('LingoAce');
    expect(guide).toContain('iHuman');

    const compare = readRepoFile('public/guide/vs-ihuman-lingoace.html');
    expect(compare).toContain('Boba Chinese');
    expect(compare).toContain('WuKong');
  });
});
