export interface ParentalGateChallenge {
  promptEn: string;
  promptZh: string;
  answer: number;
}

const CONSENT_KEY = 'lsc_coppa_consent_at';

/**
 * Generate a randomized adult-level arithmetic challenge (COPPA Parental Gate)
 * that prevents young children (ages 5–8) from accidentally entering billing,
 * external links, or parent data controls.
 */
export function generateParentalGateChallenge(rng: () => number = Math.random): ParentalGateChallenge {
  const a = 12 + Math.floor(rng() * 7); // 12..18
  const b = 3 + Math.floor(rng() * 5);  // 3..7
  return {
    promptEn: `What is ${a} × ${b}?`,
    promptZh: `请计算：${a} × ${b} = ?`,
    answer: a * b,
  };
}

export function verifyParentalGateAnswer(challenge: ParentalGateChallenge, rawInput: string): boolean {
  const parsed = Number(rawInput.trim());
  return Number.isFinite(parsed) && parsed === challenge.answer;
}

export function getCoppaConsentAt(): string {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(CONSENT_KEY) || '' : '';
  } catch {
    return '';
  }
}

export function recordCoppaConsent(isoTimestamp: string = new Date().toISOString()): string {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CONSENT_KEY, isoTimestamp);
    }
  } catch {
    // ignore storage errors
  }
  return isoTimestamp;
}

/**
 * Permanently purge all local child/family data keys from localStorage and CacheStorage.
 */
export async function purgeLocalChildData(): Promise<number> {
  let removed = 0;
  try {
    if (typeof localStorage !== 'undefined') {
      const prefixes = ['star_island_', 'lsl_', 'xxs_', 'lsc_'];
      const keysToDelete: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && prefixes.some((p) => k.startsWith(p))) {
          keysToDelete.push(k);
        }
      }
      for (const k of keysToDelete) {
        localStorage.removeItem(k);
        removed += 1;
      }
    }
  } catch {
    // ignore
  }
  try {
    if (typeof caches !== 'undefined') {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    }
  } catch {
    // ignore
  }
  return removed;
}
