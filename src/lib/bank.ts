import { useState, useEffect, useMemo } from 'react';
import { getReadingLevel, useHeritagePrefs, type ReadingLevel } from '@/lib/heritagePrefs';
import { convertBankScript } from '@/lib/chineseScript';

/**
 * 题库来源（按分级区分）：
 * - starter: 海外华裔启蒙 Level 0-1（100-300 高频生活字 + 短句逐句点读）
 * - g2: 二年级完整题库（1,000+ 字与进阶阅读）
 */
const BANK_URLS_BY_LEVEL: Record<ReadingLevel, string[]> = {
  starter: ['./bank_heritage_starter.json'],
  g2: [
    './bank_g2.json',
    'https://fscnzyihywubexjydxpz.supabase.co/storage/v1/object/public/stickers/pets/content/bank_g2.webp',
  ],
};

function cacheKeyFor(level: ReadingLevel): string {
  return level === 'starter' ? 'xxs_bank_heritage_starter' : 'xxs_bank_g2';
}

function metaKeyFor(level: ReadingLevel): string {
  return level === 'starter' ? 'xxs_bank_meta_starter' : 'xxs_bank_meta';
}

export interface BankChar { z: string; p: string; w: string; }
export interface BankConfuse { s: string; a: string; o: string[]; }
export interface BankDuoyin { z: string; r: [string, string][]; }
export interface BankLogic { q: string; o: string[]; a: string; why: string; }
export interface BankReadingQ { q: string; o: string[]; a: string; why: string; }
export interface BankPlay {
  prompt?: string;
  leftLabel?: string;
  rightLabel?: string;
  left: string[];
  right: string[];
  total?: number;
  noSame?: boolean;
  mustMatch?: boolean;
  concat?: boolean;
}
/** 读题闸门：先过这一关才给选项，防止靠排除法跳步 */
export interface BankGate { q: string; o: string[]; a: string; }
export interface BankReading { id: string; t: string; lv: string; text: string; qs: BankReadingQ[]; play?: BankPlay; gate?: BankGate; }
export interface BankBookQ { q: string; o: string[]; a: string; why: string; }
export interface BankBook { n: number; t: string; qs: BankBookQ[]; }
export interface BankWord { w: string; zh: string; e: string; }
export interface BankSentence { en: string; cn: string; }
export interface BankExtraReading { t: string; cat: string; text: string; qs: BankReadingQ[]; }
export interface BankWeeklyGroup { tag: string; a: { t: string; text: string; qs: BankReadingQ[] }[]; }

export interface BankData {
  CHARS: BankChar[];
  CONFUSE: BankConfuse[];
  DUOYIN: BankDuoyin[];
  LOGIC: BankLogic[];
  READING: BankReading[];
  BOOK: BankBook[];
  WORDS: BankWord[];
  SENTENCES: BankSentence[];
  ENCY?: BankExtraReading[];
  CLASSIC?: BankExtraReading[];
  WEEKLY?: BankWeeklyGroup[];
  MATH?: BankReading[];
  meta?: { grade?: string; version?: string; source?: string; [k: string]: unknown };
}

function readCache(level: ReadingLevel): BankData | null {
  try {
    const raw = localStorage.getItem(cacheKeyFor(level));
    if (!raw) return null;
    const data = JSON.parse(raw) as BankData;
    if (data.CHARS && data.CONFUSE && data.DUOYIN && data.LOGIC && data.READING && data.BOOK && data.WORDS && data.SENTENCES) {
      return data;
    }
  } catch { /* ignore */ }
  return null;
}

function writeCache(level: ReadingLevel, data: BankData): void {
  try { localStorage.setItem(cacheKeyFor(level), JSON.stringify(data)); } catch { /* ignore */ }
}

function cachedVersion(level: ReadingLevel): string {
  try {
    const v = localStorage.getItem(metaKeyFor(level));
    if (v) return v;
    return readCache(level)?.meta?.version ?? '';
  } catch { return ''; }
}

function rememberVersion(level: ReadingLevel, version: string): void {
  try { localStorage.setItem(metaKeyFor(level), version); } catch { /* ignore */ }
}

/** 只读地看一眼本机缓存，用于「先渲染再静默更新」 */
export function peekBank(level: ReadingLevel = getReadingLevel()): BankData | null {
  return readCache(level);
}

async function fetchBank(level: ReadingLevel): Promise<BankData> {
  const urls = BANK_URLS_BY_LEVEL[level];
  let lastErr: unknown = null;
  for (const url of urls) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const resp = await fetch(url, { signal: controller.signal, cache: 'no-cache' }).finally(() => clearTimeout(timeout));
      if (!resp.ok) throw new Error(`Bank load failed (${resp.status})`);
      const text = await resp.text();
      return JSON.parse(text) as BankData;
    } catch (e) {
      lastErr = e;
      clearTimeout(timeout);
    }
  }
  throw lastErr ?? new Error('Bank load failed');
}

const bankPromises: Partial<Record<ReadingLevel, Promise<BankData>>> = {};

export function loadBank(level: ReadingLevel = getReadingLevel()): Promise<BankData> {
  const existing = bankPromises[level];
  if (existing) return existing;

  const p = (async () => {
    const cached = readCache(level);
    try {
      const data = await fetchBank(level);
      const before = cachedVersion(level);
      const after = String(data.meta?.version ?? '');
      if (after && before && after === before && cached) {
        const sameSize = JSON.stringify(cached).length === JSON.stringify(data).length;
        if (sameSize) return cached;
      }
      writeCache(level, data);
      rememberVersion(level, after);
      return data;
    } catch (err) {
      delete bankPromises[level];
      if (cached) return cached;
      throw err;
    }
  })();

  bankPromises[level] = p;
  return p;
}

/** 让下一次 loadBank() 重新走网络（题库版本检查 / 手动刷新用） */
export function invalidateBank(): void {
  delete bankPromises.starter;
  delete bankPromises.g2;
}

export function useBank(): { data: BankData | null; loading: boolean; error: string } {
  const { readingLevel, scriptVariant } = useHeritagePrefs();
  const [rawData, setRawData] = useState<BankData | null>(() => readCache(readingLevel));
  const [loading, setLoading] = useState(!readCache(readingLevel));
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const cached = readCache(readingLevel);
    if (cached) {
      setRawData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError('');
    loadBank(readingLevel)
      .then((d) => {
        if (mounted) {
          setRawData(d);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (mounted) {
          setRawData((prev) => prev ?? readCache(readingLevel));
          setError(e instanceof Error ? e.message : 'Failed to load curriculum bank');
          setLoading(false);
        }
      });
    return () => { mounted = false; };
  }, [readingLevel]);

  const data = useMemo(
    () => (rawData ? convertBankScript(rawData, scriptVariant) : null),
    [rawData, scriptVariant],
  );

  return { data, loading, error };
}
