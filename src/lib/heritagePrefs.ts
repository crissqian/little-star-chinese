import { useEffect, useState } from 'react';

export type ScriptVariant = 'simplified' | 'traditional';
export type ParentLocale = 'en' | 'zh';
export type ReadingLevel = 'starter' | 'g2';

const SCRIPT_KEY = 'lsc_script_variant';
const LOCALE_KEY = 'lsc_parent_locale';
const LEVEL_KEY = 'lsc_reading_level';
const PREF_EVENT = 'lsc:prefs-changed';

function safeGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSet(key: string, val: string): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, val);
  } catch {
    // ignore storage quota errors
  }
}

function emitPrefChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PREF_EVENT));
  }
}

export function getScriptVariant(): ScriptVariant {
  const v = safeGet(SCRIPT_KEY);
  return v === 'traditional' ? 'traditional' : 'simplified';
}

export function setScriptVariant(variant: ScriptVariant): void {
  safeSet(SCRIPT_KEY, variant);
  emitPrefChange();
}

export function getParentLocale(): ParentLocale {
  const v = safeGet(LOCALE_KEY);
  return v === 'zh' ? 'zh' : 'en';
}

export function setParentLocale(locale: ParentLocale): void {
  safeSet(LOCALE_KEY, locale);
  emitPrefChange();
}

export function getReadingLevel(): ReadingLevel {
  const v = safeGet(LEVEL_KEY);
  return v === 'g2' ? 'g2' : 'starter';
}

export function setReadingLevel(level: ReadingLevel): void {
  safeSet(LEVEL_KEY, level);
  emitPrefChange();
}

export function useHeritagePrefs() {
  const [scriptVariant, setLocalScript] = useState<ScriptVariant>(() => getScriptVariant());
  const [parentLocale, setLocalLocale] = useState<ParentLocale>(() => getParentLocale());
  const [readingLevel, setLocalLevel] = useState<ReadingLevel>(() => getReadingLevel());

  useEffect(() => {
    const sync = () => {
      setLocalScript(getScriptVariant());
      setLocalLocale(getParentLocale());
      setLocalLevel(getReadingLevel());
    };
    window.addEventListener(PREF_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PREF_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    scriptVariant,
    parentLocale,
    readingLevel,
    setScriptVariant,
    setParentLocale,
    setReadingLevel,
  };
}
