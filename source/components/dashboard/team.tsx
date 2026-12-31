'use client';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { SuspendDialog } from './suspend';
import { Modal, Panel, SmallButton, Table, fieldClass, labelClass } from './ui';
import { StatusPill } from '@/components/site/listing-card';
import { areas, type Area } from '@/lib/access';
import { useAction } from '@/lib/client';
import type { PublicUser } from '@/lib/types';

type Form = { id?: string; name: string; email: string; access: Area[] };

/** Where the super admin adds sub-admins and chooses what each one can open. */
export function TeamPanel({ admins, me }: { admins: PublicUser[]; me: string }) {
  const { run, busy } = useAction();
  const [form, setForm] = useState<Form | null>(null);
  const [suspending, setSuspending] = useState<PublicUser | null>(null);
  const label = (id: Area) => areas.find(a => a.id === id)!.label;

  async function save(f: Form) {
    const done = await run(f.id ? { type: 'adminAccess', id: f.id, access: f.access } : { type: 'addAdmin', name: f.name, email: f.email, access: f.access }, { confirm: { title: `Give ${f.id ? f.name : f.email} this access?`, text: `They can open: ${f.access.map(label).join(', ')}.`, button: 'Yes, give access' } });
    if (done) setForm(null);
  }

  return (
    <>
      <Panel title="Team" description="Only you can change settings, add admins and see admin activity." action={<SmallButton onClick={() => setForm({ name: '', email: '', access: [] })}><Plus className="size-3.5" />Add an admin</SmallButton>}>
        <Table head={['Name', 'Email', 'Can open', 'Status', '']} empty="No admins."
          rows={admins.map(a => [
            <span key="n" className="font-medium">{a.name}</span>, a.email, a.access ? a.access.map(label).join(', ') : 'Everything (super admin)', <StatusPill key="s" status={a.status} />,
            a.id === me || !a.access ? null : <span key="b" className="flex gap-1.5">
              <SmallButton variant="outline" disabled={busy} onClick={() => setForm({ id: a.id, name: a.name, email: a.email, access: a.access! })}>Change access</SmallButton>
              <SmallButton variant="outline" disabled={busy} onClick={() => a.status === 'Active' ? setSuspending(a) : run({ type: 'userStatus', id: a.id, status: 'Active' }, { confirm: { title: `Reactivate ${a.name}?`, text: 'They can open the admin area again.', button: 'Reactivate' } })}>{a.status === 'Active' ? 'Suspend' : 'Reactivate'}</SmallButton>
            </span>,
          ])} />
      </Panel>
      {suspending && <SuspendDialog person={suspending} effects={['They lose access to the admin area.']} onClose={() => setSuspending(null)} />}
      {form && (
        <Modal open onClose={() => setForm(null)} title={form.id ? `Change access: ${form.name}` : 'Add an admin'} description={form.id ? 'The change applies at once.' : 'We email them a link to set their own password.'}>
          <form className="space-y-4" onSubmit={e => { e.preventDefault(); save(form); }}>
            {!form.id && <div className="grid gap-3 sm:grid-cols-2">
              <label className={labelClass}>Full name<input required maxLength={100} className={fieldClass} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
              <label className={labelClass}>Email<input required type="email" maxLength={200} className={fieldClass} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
            </div>}
            <fieldset>
              <legend className={labelClass}>What they can open</legend>
              <div className="mt-1 divide-y divide-border rounded-xl border border-border bg-card">
                {areas.map(a => (
                  <label key={a.id} className="flex cursor-pointer items-start gap-3 px-4 py-3 text-sm">
                    <input type="checkbox" className="mt-0.5 size-4 accent-gold-dark" checked={form.access.includes(a.id)} onChange={e => setForm({ ...form, access: e.target.checked ? [...form.access, a.id] : form.access.filter(x => x !== a.id) })} />
                    <span><span className="block font-medium">{a.label}</span><span className="text-muted-foreground">{a.hint}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <SmallButton disabled={busy || !form.access.length}>{form.id ? 'Save access' : 'Send invitation'}</SmallButton>
          </form>
        </Modal>
      )}
    </>
  );
}
