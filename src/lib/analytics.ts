import { supabase } from '@/lib/supabaseClient';

export type AnalyticsEventName =
  | 'signup'
  | 'first_task_done'
  | 'day3_retained'
  | 'report_viewed'
  | 'share_clicked'
  | 'paid_intent';

const REF_STORAGE_KEY = 'lsl_ref_channel';
const ONCE_PREFIX = 'lsl_evt_once_';

/** 捕获落地页 ?ref= 参数到 sessionStorage（不写追踪 Cookie） */
export function captureRefParam(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = (params.get('ref') || '').trim().slice(0, 32);
    if (ref) {
      sessionStorage.setItem(REF_STORAGE_KEY, ref);
      return ref;
    }
    return sessionStorage.getItem(REF_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function getRefParam(): string {
  if (typeof window === 'undefined') return '';
  try {
    return sessionStorage.getItem(REF_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

async function hashFamilyCode(code: string): Promise<string> {
  const input = `lsl_salt_${code}`;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
      return Array.from(new Uint8Array(buf))
        .slice(0, 12)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // fallback below
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

/** 上报第一方匿名事件（游客态不上报；网络/未建表时静默跳过） */
export async function trackEvent(
  familyCode: string,
  eventName: AnalyticsEventName,
  props: Record<string, string | number | boolean> = {},
  options: { once?: boolean } = {},
): Promise<void> {
  if (!familyCode || familyCode === 'GUEST001') return;

  const onceKey = `${ONCE_PREFIX}${familyCode}_${eventName}`;
  if (options.once) {
    try {
      if (localStorage.getItem(onceKey) === '1') return;
    } catch {
      // ignore
    }
  }

  try {
    const familyHash = await hashFamilyCode(familyCode);
    const { error } = await supabase.from('analytics_events').insert({
      family_hash: familyHash,
      event_name: eventName,
      event_props: props,
    });
    if (!error && options.once) {
      try {
        localStorage.setItem(onceKey, '1');
      } catch {
        // ignore
      }
    }
  } catch {
    // 静默失败，绝不影响孩子学习流程
  }
}
