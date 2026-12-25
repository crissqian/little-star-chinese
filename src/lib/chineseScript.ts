import * as OpenCC from 'opencc-js/cn2t';
import type { BankData } from '@/lib/bank';
import { getScriptVariant, type ScriptVariant } from '@/lib/heritagePrefs';

const cnToTw = OpenCC.Converter({ from: 'cn', to: 'tw' });
const cache = new Map<string, string>();
const MAX_CACHE = 4000;

/**
 * Convert Simplified Chinese text into Traditional Chinese (Taiwan standard)
 * when `variant === 'traditional'`. Cached in memory for instant UI re-renders.
 */
export function toScript(text: string, variant: ScriptVariant = getScriptVariant()): string {
  if (!text || variant !== 'traditional') return text;
  const hit = cache.get(text);
  if (hit !== undefined) return hit;
  const converted = cnToTw(text);
  if (cache.size >= MAX_CACHE) {
    cache.clear();
  }
  cache.set(text, converted);
  return converted;
}

/**
 * Return a BankData view transformed to Traditional Chinese when needed.
 * Original simplified BankData object is never mutated.
 */
export function convertBankScript(bank: BankData, variant: ScriptVariant): BankData {
  if (variant !== 'traditional') return bank;
  const t = (s: string) => toScript(s, 'traditional');
  return {
    ...bank,
    CHARS: bank.CHARS.map((c) => ({ ...c, z: t(c.z), w: t(c.w) })),
    CONFUSE: bank.CONFUSE.map((c) => ({
      s: t(c.s),
      a: t(c.a),
      o: c.o.map(t),
    })),
    DUOYIN: bank.DUOYIN.map((d) => ({
      z: t(d.z),
      r: d.r.map(([py, ex]) => [py, t(ex)] as [string, string]),
    })),
    LOGIC: bank.LOGIC.map((l) => ({
      q: t(l.q),
      o: l.o.map(t),
      a: t(l.a),
      why: t(l.why),
    })),
    READING: bank.READING.map((r) => ({
      ...r,
      t: t(r.t),
      lv: t(r.lv),
      text: t(r.text),
      qs: r.qs.map((q) => ({ q: t(q.q), o: q.o.map(t), a: t(q.a), why: t(q.why) })),
      gate: r.gate
        ? { q: t(r.gate.q), o: r.gate.o.map(t), a: t(r.gate.a) }
        : undefined,
    })),
    BOOK: bank.BOOK.map((b) => ({
      ...b,
      t: t(b.t),
      qs: b.qs.map((q) => ({ q: t(q.q), o: q.o.map(t), a: t(q.a), why: t(q.why) })),
    })),
    WORDS: bank.WORDS.map((w) => ({ ...w, zh: t(w.zh) })),
    SENTENCES: bank.SENTENCES.map((s) => ({ ...s, cn: t(s.cn) })),
    ENCY: bank.ENCY?.map((r) => ({
      ...r,
      t: t(r.t),
      cat: t(r.cat),
      text: t(r.text),
      qs: r.qs.map((q) => ({ q: t(q.q), o: q.o.map(t), a: t(q.a), why: t(q.why) })),
    })),
    CLASSIC: bank.CLASSIC?.map((r) => ({
      ...r,
      t: t(r.t),
      cat: t(r.cat),
      text: t(r.text),
      qs: r.qs.map((q) => ({ q: t(q.q), o: q.o.map(t), a: t(q.a), why: t(q.why) })),
    })),
    WEEKLY: bank.WEEKLY?.map((g) => ({
      tag: t(g.tag),
      a: g.a.map((r) => ({
        t: t(r.t),
        text: t(r.text),
        qs: r.qs.map((q) => ({ q: t(q.q), o: q.o.map(t), a: t(q.a), why: t(q.why) })),
      })),
    })),
    MATH: bank.MATH?.map((r) => ({
      ...r,
      t: t(r.t),
      lv: t(r.lv),
      text: t(r.text),
      qs: r.qs.map((q) => ({ q: t(q.q), o: q.o.map(t), a: t(q.a), why: t(q.why) })),
      gate: r.gate
        ? { q: t(r.gate.q), o: r.gate.o.map(t), a: t(r.gate.a) }
        : undefined,
    })),
  };
}
