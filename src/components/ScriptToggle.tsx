import { useHeritagePrefs } from '@/lib/heritagePrefs';
import { updateState, getState } from '@/lib/syncEngine';

interface ScriptLevelBarProps {
  showLevel?: boolean;
  compact?: boolean;
}

/**
 * One-tap switcher for Simplified / Traditional Chinese (简体 / 繁體)
 * and Heritage Starter (Level 0-1) / Grade 2 Full bank.
 */
export function ScriptLevelBar({ showLevel = true, compact = false }: ScriptLevelBarProps) {
  const { scriptVariant, readingLevel, setScriptVariant, setReadingLevel } = useHeritagePrefs();

  const toggleScript = (next: 'simplified' | 'traditional') => {
    setScriptVariant(next);
    if (getState()) {
      updateState((s) => { s.scriptVariant = next; });
    }
  };

  const toggleLevel = (next: 'starter' | 'g2') => {
    setReadingLevel(next);
    if (getState()) {
      updateState((s) => { s.readingLevel = next; });
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? 'text-[11px]' : 'text-xs'}`}>
      <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 font-extrabold">
        <button
          type="button"
          onClick={() => toggleScript('simplified')}
          className={`px-2.5 py-1 rounded-lg transition-all ${
            scriptVariant === 'simplified'
              ? 'bg-white text-sky-700 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          简体
        </button>
        <button
          type="button"
          onClick={() => toggleScript('traditional')}
          className={`px-2.5 py-1 rounded-lg transition-all ${
            scriptVariant === 'traditional'
              ? 'bg-white text-sky-700 shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          繁體
        </button>
      </div>

      {showLevel && (
        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200 font-extrabold">
          <button
            type="button"
            onClick={() => toggleLevel('starter')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              readingLevel === 'starter'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {scriptVariant === 'traditional' ? '啟蒙 L0-1' : '启蒙 L0-1'}
          </button>
          <button
            type="button"
            onClick={() => toggleLevel('g2')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              readingLevel === 'g2'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {scriptVariant === 'traditional' ? '進階 G2' : '进阶 G2'}
          </button>
        </div>
      )}
    </div>
  );
}
