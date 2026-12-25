/**
 * 读题/读文的两个小工具（2026-12-11）
 *   splitClauses：把一段话切成「一句一块」，让「必须读完全文」变成可操作的按钮。
 *   读题秒数：只存本机，当「体温计」用，不往云端塞。
 */
export function splitClauses(text: string): string[] {
  return text
    .split(/[。！？]/)
    .flatMap((s) => s.split(/[，、；,]/))
    .map((s) => s.trim())
    .filter(Boolean);
}

const READTIME_KEY = 'ls_read_seconds';
export function saveReadSeconds(id: string, sec: number) {
  try {
    const m = JSON.parse(localStorage.getItem(READTIME_KEY) || '{}');
    m[id] = sec;
    localStorage.setItem(READTIME_KEY, JSON.stringify(m));
  } catch { /* 无痕模式忽略 */ }
}
export function avgReadSeconds(ids: string[]): number | null {
  try {
    const m = JSON.parse(localStorage.getItem(READTIME_KEY) || '{}');
    const v = ids.map((id) => m[id]).filter((x) => typeof x === 'number') as number[];
    if (!v.length) return null;
    return Math.round(v.reduce((a, b) => a + b, 0) / v.length);
  } catch { return null; }
}
