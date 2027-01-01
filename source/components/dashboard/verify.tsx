'use client';
import { useState } from 'react';
import { BadgeCheck, CheckCircle2, Clock, FileUp, Mail, Phone, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { Pager, useList } from './paged';
import { Modal, Panel, SmallButton, Table, fieldClass, labelClass } from './ui';
import { shortDate } from '@/lib/catalog';
import { useAction } from '@/lib/client';
import { checkDefs, checkStatus, requiredChecks, verificationProgress, verifyReason } from '@/lib/verification';
import type { CheckId, CheckStatus, PublicUser } from '@/lib/types';

const tone: Record<CheckStatus, string> = {
  'Not started': 'bg-muted text-muted-foreground',
  'Code sent': 'bg-amber-50 text-amber-800',
  Submitted: 'bg-amber-50 text-amber-800',
  Verified: 'bg-emerald-50 text-emerald-800',
  Rejected: 'bg-red-50 text-red-800',
};
const statusText: Record<CheckStatus, string> = { 'Not started': 'Not started', 'Code sent': 'Code sent', Submitted: 'In review', Verified: 'Verified', Rejected: 'Not approved' };

export function CheckPill({ status }: { status: CheckStatus }) {
  const Icon = status === 'Verified' ? CheckCircle2 : status === 'Rejected' ? XCircle : Clock;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${tone[status]}`}><Icon className="size-3.5" />{statusText[status]}</span>;
}

/** Shown on the overview until the account is fully verified. */
export function VerifyBanner({ user, onOpen }: { user: PublicUser; onOpen: () => void }) {
  const p = verificationProgress(user);
  if (p.complete || !p.total) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
      <ShieldAlert className="size-5 shrink-0" />
      <p className="min-w-0 flex-1 text-sm"><strong>Verify your account</strong> to {verifyReason(user)}. {p.done} of {p.total} checks done.</p>
      <SmallButton onClick={onOpen}>Continue verification</SmallButton>
    </div>
  );
}

export function VerificationPanel({ user }: { user: PublicUser }) {
  const p = verificationProgress(user);
  const [doc, setDoc] = useState<CheckId | null>(null);
  return (
    <>
      <Panel title="Account verification" description={p.complete ? 'You are fully verified.' : `Finish these checks to ${verifyReason(user)}.`}
        action={<span className="tabular text-sm font-medium">{p.done} / {p.total}</span>}>
        <div className="-mt-1 mb-5 h-2 overflow-hidden rounded-full bg-muted"><div className="gold-bg h-full rounded-full transition-all" style={{ width: `${(p.done / Math.max(1, p.total)) * 100}%` }} /></div>
        <ul className="-my-2 divide-y divide-border">
          {requiredChecks(user).map(id => {
            const def = checkDefs[id];
            const c = user.verification?.[id];
            const status = checkStatus(user.verification, id);
            return (
              <li key={id} className="py-4">
                <div className="flex flex-wrap items-start gap-3">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full ${status === 'Verified' ? 'bg-emerald-50 text-emerald-700' : 'bg-accent text-gold-dark'}`}>
                    {id === 'email' ? <Mail className="size-4" /> : id === 'phone' ? <Phone className="size-4" /> : status === 'Verified' ? <BadgeCheck className="size-4" /> : <FileUp className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">{def.label}<CheckPill status={status} /></p>
                    <p className="text-sm text-muted-foreground">{status === 'Verified' && c?.details ? c.details : def.hint}</p>
                    {status === 'Rejected' && c?.note && <p className="mt-1 text-sm text-red-700">Reason: {c.note}</p>}
                    {status === 'Submitted' && <p className="mt-1 text-xs text-muted-foreground">Sent {shortDate(c!.updatedAt)}{c?.file ? ` · ${c.file}` : ''}</p>}
                  </div>
                  {status !== 'Verified' && def.kind === 'document' && status !== 'Submitted' && (
                    <SmallButton onClick={() => setDoc(id)}>{status === 'Rejected' ? 'Send again' : 'Upload'}</SmallButton>
                  )}
                </div>
                {status !== 'Verified' && status !== 'Submitted' && def.kind === 'code' && <CodeStep check={id as 'email' | 'phone'} to={id === 'email' ? user.email : user.phone} sent={status === 'Code sent'} />}
              </li>
            );
          })}
        </ul>
      </Panel>
      {doc && <DocumentForm check={doc} onClose={() => setDoc(null)} />}
    </>
  );
}

function CodeStep({ check, to, sent }: { check: 'email' | 'phone'; to: string; sent: boolean }) {
  const { run, busy } = useAction();
  const [code, setCode] = useState('');
  const [hint, setHint] = useState('');
  const send = async () => { const r = await run({ type: 'sendCode', check }); if (r) setHint(r.message); };
  return (
    <div className="mt-3 flex flex-wrap items-end gap-2 pl-12">
      {!sent ? (
        <SmallButton disabled={busy} onClick={send}>Send code to {to}</SmallButton>
      ) : (
        <>
          <label className={labelClass}>6-digit code
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} className={`${fieldClass} w-36 tracking-[0.3em]`} />
          </label>
          <SmallButton disabled={busy || code.length !== 6} onClick={async () => { if (await run({ type: 'confirmCode', check, code })) setCode(''); }}>Verify</SmallButton>
          <SmallButton variant="outline" disabled={busy} onClick={send}>Send a new code</SmallButton>
          {hint && <p className="basis-full text-xs text-muted-foreground">{hint}</p>}
        </>
      )}
    </div>
  );
}

function DocumentForm({ check, onClose }: { check: CheckId; onClose: () => void }) {
  const def = checkDefs[check];
  const { run, busy } = useAction();
  const [details, setDetails] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const tooBig = !!file && file.size > 10 * 1024 * 1024;
  return (
    <Modal open onClose={onClose} title={def.label} description={def.hint}>
      <form className="space-y-4" onSubmit={async e => {
        e.preventDefault();
        if (!file || tooBig) return;
        const body = new FormData(); body.set('file', file); body.set('check', check);
        const uploaded = await fetch('/api/verification-documents', { method: 'POST', body });
        const result = await uploaded.json().catch(() => ({})) as { id?: string; name?: string; error?: string };
        if (!uploaded.ok || !result.id) { window.alert(result.error || 'We could not upload your document. Please try again.'); return; }
        if (await run({ type: 'submitCheck', check: check as 'id', details, file: result.id })) onClose();
      }}>
        <label className={labelClass}>{def.field}<input required maxLength={300} value={details} onChange={e => setDetails(e.target.value)} className={fieldClass} /></label>
        <label className={labelClass}>Document (JPG or PDF, up to 10 MB)
          <input required type="file" accept="image/jpeg,application/pdf" onChange={e => setFile(e.target.files?.[0] ?? null)} className="mt-1 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-ink file:px-3 file:py-2 file:text-xs file:font-medium file:text-white" />
        </label>
        {tooBig && <p role="alert" className="text-sm text-red-700">That file is larger than 10 MB.</p>}
        <SmallButton disabled={busy || !file || tooBig}><ShieldCheck className="size-3.5" />Send for review</SmallButton>
      </form>
    </Modal>
  );
}

/** Admin queue: every document waiting for a decision. */
export function VerificationQueue() {
  const { run, busy } = useAction();
  const [rejecting, setRejecting] = useState<{ userId: string; check: CheckId; name: string } | null>(null);
  const [note, setNote] = useState('');
  const { data, setPage } = useList('reviews');
  const queue = (data?.rows ?? []).flatMap(u => requiredChecks(u).filter(c => checkStatus(u.verification, c) === 'Submitted').map(c => ({ u, c, item: u.verification![c]! })));
  const roleName = (u: PublicUser) => u.role === 'tenant' ? 'Client' : u.role === 'repairer' ? 'Repairer' : u.lister === 'owner' ? 'Owner' : 'Agent';
  return (
    <>
      <Panel title="Waiting for review" description={queue.length ? `${queue.length} document${queue.length === 1 ? '' : 's'} to check` : undefined}>
        <Table head={['Person', 'Check', 'Details', 'File', 'Sent', '']} empty={data ? 'Nothing to review.' : 'Loading'}
          rows={queue.map(({ u, c, item }) => [
            <span key="n"><span className="block font-medium">{u.name}</span><span className="text-xs text-muted-foreground">{roleName(u)}</span></span>,
            checkDefs[c].label, <span key="d" className="text-muted-foreground">{item.details}</span>, <details key="f" className="min-w-48"><summary className="cursor-pointer text-sm font-medium underline">View document</summary><iframe className="mt-2 h-80 w-64 rounded-lg border border-border bg-white" title={`${u.name} — ${checkDefs[c].label}`} src={`/api/verification-documents?id=${encodeURIComponent(item.file ?? '')}`} /></details>, shortDate(item.updatedAt),
            <span key="a" className="flex gap-1.5">
              <SmallButton disabled={busy} onClick={() => run({ type: 'reviewCheck', userId: u.id, check: c, approve: true }, { confirm: { title: 'Approve this check?', text: `${u.name}: ${checkDefs[c].label}.\nApprove it only when you have seen the document and it matches this person.`, button: 'Approve check' } })}>Approve</SmallButton>
              <SmallButton variant="outline" disabled={busy} onClick={() => { setNote(''); setRejecting({ userId: u.id, check: c, name: u.name }); }}>Reject</SmallButton>
            </span>,
          ])} />
        {data && <Pager data={data} setPage={setPage} />}
      </Panel>
      {rejecting && (
        <Modal open onClose={() => setRejecting(null)} title={`Reject ${checkDefs[rejecting.check].label.toLowerCase()}`} description={`${rejecting.name} will see your reason and can send it again.`}>
          <label className={labelClass}>Reason<input value={note} maxLength={300} onChange={e => setNote(e.target.value)} placeholder="e.g. The photo is blurred. Please send a clearer copy." className={fieldClass} /></label>
          <SmallButton disabled={busy || !note.trim()} onClick={async () => { if (await run({ type: 'reviewCheck', userId: rejecting.userId, check: rejecting.check, approve: false, note })) setRejecting(null); }}>Reject</SmallButton>
        </Modal>
      )}
    </>
  );
}
