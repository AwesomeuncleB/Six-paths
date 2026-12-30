'use client';
import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Modal, SmallButton, fieldClass, labelClass } from './ui';
import { suspendReasons } from '@/lib/access';
import { useAction } from '@/lib/client';

/** Suspending takes two steps: a reason and a note first, then a check of what it does, confirmed by typing a word. */
export function SuspendDialog({ person, effects, onClose, onDone }: { person: { id: string; name: string }; effects: string[]; onClose: () => void; onDone?: () => void }) {
  const { run, busy } = useAction();
  const [step, setStep] = useState(1);
  const [reason, setReason] = useState<(typeof suspendReasons)[number] | ''>('');
  const [note, setNote] = useState('');
  const [word, setWord] = useState('');
  return (
    <Modal open onClose={onClose} title={`Suspend ${person.name}`} description={`Step ${step} of 2`}>
      {step === 1 ? (
        <form className="space-y-4" onSubmit={e => { e.preventDefault(); setStep(2); }}>
          <label className={labelClass}>Reason (we send this to them)
            <select required className={fieldClass} value={reason} onChange={e => setReason(e.target.value as typeof reason)}><option value="">Choose a reason</option>{suspendReasons.map(r => <option key={r}>{r}</option>)}</select>
          </label>
          <label className={labelClass}>What happened? (only admins see this)
            <textarea required minLength={10} maxLength={500} rows={3} className={`${fieldClass} h-auto py-2`} value={note} onChange={e => setNote(e.target.value)} />
          </label>
          <div className="flex gap-2"><SmallButton>Continue</SmallButton></div>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={async e => { e.preventDefault(); if (reason && await run({ type: 'suspendUser', id: person.id, reason, note })) { onDone?.(); onClose(); } }}>
          <div className="rounded-xl border border-error-line bg-error-soft p-4 text-sm text-error">
            <p className="flex items-center gap-2 font-semibold"><TriangleAlert className="size-4" />What will happen</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">{['They are signed out at once and cannot sign in.', ...effects, 'They get an email with the reason. You can reactivate the account later.'].map(x => <li key={x}>{x}</li>)}</ul>
          </div>
          <label className={labelClass}>Type SUSPEND to confirm<input required autoComplete="off" className={fieldClass} value={word} onChange={e => setWord(e.target.value)} /></label>
          <div className="flex gap-2">
            <SmallButton variant="danger" disabled={busy || word.trim().toUpperCase() !== 'SUSPEND'}>Suspend account</SmallButton>
            <button type="button" onClick={() => setStep(1)} className="rounded-lg border border-border bg-card px-3 text-sm hover:border-ink/40">Back</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
