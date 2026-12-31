'use client';
import { useState } from 'react';
import { Modal, SmallButton, fieldClass, labelClass } from './ui';
import { money } from '@/lib/catalog';
import { useAction } from '@/lib/client';

/** The super admin records an Enterprise plan after the money is in the bank account. */
export function EnterpriseDialog({ person, onClose }: { person: { id: string; name: string; current: boolean }; onClose: () => void }) {
  const { run, busy } = useAction();
  const [f, setF] = useState({ limit: 0, months: 1, amount: 0 });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: Number(e.target.value) });
  return (
    <Modal open onClose={onClose} title={`Enterprise plan for ${person.name}`} description={person.current ? 'The new months are added to the end of their plan.' : 'The plan starts today and replaces any plan they have.'}>
      <form className="space-y-4" onSubmit={async e => {
        e.preventDefault();
        const months = `${f.months} month${f.months === 1 ? '' : 's'}`;
        if (await run({ type: 'enterprisePlan', id: person.id, ...f }, { confirm: { title: `Did ${person.name} pay ${money(f.amount)}?`, text: `This gives them ${f.limit} active listings for ${months}, and records the payment.\nLook for the money in the bank account first.`, button: 'Yes, start the plan' } })) onClose();
      }}>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={labelClass}>Active listings<input required type="number" min={1} max={10000} step={1} className={fieldClass} value={f.limit || ''} onChange={set('limit')} /></label>
          <label className={labelClass}>Months<input required type="number" min={1} max={12} step={1} className={fieldClass} value={f.months || ''} onChange={set('months')} /></label>
          <label className={labelClass}>Total paid (₦)<input required type="number" min={1000} step={1} className={fieldClass} value={f.amount || ''} onChange={set('amount')} /></label>
        </div>
        <SmallButton disabled={busy}>Start plan</SmallButton>
      </form>
    </Modal>
  );
}
