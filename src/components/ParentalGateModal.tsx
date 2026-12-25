import { useState, useEffect } from 'react';
import { Modal, Button } from '@/components/ui';
import { ShieldCheck } from 'lucide-react';
import {
  generateParentalGateChallenge,
  verifyParentalGateAnswer,
  type ParentalGateChallenge,
} from '@/lib/coppa';
import { useHeritagePrefs } from '@/lib/heritagePrefs';

interface ParentalGateModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: () => void;
  purposeEn?: string;
  purposeZh?: string;
}

/**
 * COPPA-compliant Parental Gate modal protecting billing links,
 * parent dashboard access, external URLs, and data deletion.
 */
export function ParentalGateModal({
  open,
  onClose,
  onVerified,
  purposeEn = 'Please verify you are a parent or guardian to continue.',
  purposeZh = '请完成家长验证后再继续操作。',
}: ParentalGateModalProps) {
  const { parentLocale } = useHeritagePrefs();
  const isEn = parentLocale === 'en';
  const [challenge, setChallenge] = useState<ParentalGateChallenge>(() => generateParentalGateChallenge());
  const [input, setInput] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (open) {
      setChallenge(generateParentalGateChallenge());
      setInput('');
      setErr('');
    }
  }, [open]);

  const handleSubmit = () => {
    if (verifyParentalGateAnswer(challenge, input)) {
      setErr('');
      onVerified();
    } else {
      setErr(isEn ? 'Not quite — please try again.' : '答案不对，请再试一次。');
      setInput('');
      setChallenge(generateParentalGateChallenge());
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEn ? 'Parent Verification (COPPA Gate)' : '家长验证（成人门禁）'}
    >
      <div className="space-y-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center mx-auto">
          <ShieldCheck size={24} />
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          {isEn ? purposeEn : purposeZh}
        </p>
        <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl py-3 px-4 font-black text-xl text-slate-800">
          {isEn ? challenge.promptEn : challenge.promptZh}
        </div>
        <input
          type="number"
          inputMode="numeric"
          value={input}
          onChange={(e) => { setInput(e.target.value); setErr(''); }}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
          placeholder={isEn ? 'Enter answer' : '输入结果'}
          className="w-full text-center text-lg font-extrabold rounded-xl border-2 border-slate-200 py-2.5 focus:border-sky-400 focus:outline-none"
        />
        {err && <div className="text-xs font-bold text-rose-600 bg-rose-50 rounded-xl p-2">{err}</div>}
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {isEn ? 'Cancel' : '取消'}
          </Button>
          <Button variant="primary" className="flex-1" onClick={handleSubmit}>
            {isEn ? 'Continue' : '确认继续'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
