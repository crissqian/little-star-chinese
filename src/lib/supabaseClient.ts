import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://edhwcrjgomuiuhswlbeo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVkaHdjcmpnb211aXVoc3dsYmVvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0MDY3NjgsImV4cCI6MjExMjk4Mjc2OH0.VrfRu6ygvYHQyQF-tBZsbh8ksPDLe7ajkZywTt0CnAs';

// 断网时 supabase-js 的请求可能挂起很久（无浏览器级 fetch 超时），
// 会让 initState 一直 await 下去、界面卡在「加载中」。
// 这里给所有云端请求加 6 秒硬超时，超时当普通错误走本地缓存分支。
const NETWORK_TIMEOUT_MS = 6000;

const fetchWithTimeout: typeof fetch = (input, init) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), NETWORK_TIMEOUT_MS);
  const outer = init?.signal;
  if (outer) {
    if (outer.aborted) ctrl.abort();
    else outer.addEventListener('abort', () => ctrl.abort(), { once: true });
  }
  return fetch(input, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  global: { fetch: fetchWithTimeout },
});

/** 6 秒内连不上云端就当离线——用于决定要不要等云同步 */
export const CLOUD_TIMEOUT_MS = NETWORK_TIMEOUT_MS;

export const SUPABASE_CONFIG = {
  url: SUPABASE_URL,
  anonKey: SUPABASE_ANON_KEY,
};

/**
 * 家庭码就是访问凭证。
 * 线上 Supabase 后端的 create_family 只接受 8 位大写字母/数字
 * （实测：littlebear1 / xingxing 都返回 code_format），
 * 所以前端也按同一规则校验，避免提交后才失败。
 */
export function isValidFamilyCode(code: string): boolean {
  return /^[A-Z0-9]{8}$/.test(code);
}

/**
 * 把用户输入规范成家庭码：转大写、去掉非法字符。
 * 注意：这里不能截断长度。
 * 输入框的 onChange 每次按键都会调用本函数，如果在这里 slice(0,8)，
 * 第 9 个字符起就会被丢弃，'littlebear1' 只会变成 'LITTLEBE'。
 * 长度是否正确交给 isValidFamilyCode 判断，不够长只是按钮灰着，用户能继续输入。
 */
export function normalizeFamilyCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * 常见写法的别名 → 实际 8 位家庭码。
 * 后端只认 ^[A-Z0-9]{8}$，而用户记的是 littlebear1（10 位）。
 * 与其让用户改记法，不如在入口处把习惯写法映射过去。
 */
const CODE_ALIASES: Record<string, string> = {
  LITTLEBEAR1: 'LITTLEB1',
  LITTLEBEAR: 'LITTLEB1',
};

/** 输入 → 实际使用的家庭码（先查别名，再要求 8 位合法） */
export function resolveFamilyCode(input: string): string {
  const n = normalizeFamilyCode(input);
  return CODE_ALIASES[n] ?? n;
}
