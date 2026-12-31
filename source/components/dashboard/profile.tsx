'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Camera } from 'lucide-react';
import { AccountPanel } from './account';
import { Modal, SmallButton } from './ui';
import { Avatar } from '@/components/site/avatar';
import { useAction } from '@/lib/client';
import { uploadPhoto } from '@/lib/shrink-photo';
import type { PublicUser } from '@/lib/types';

/** The person's own details and profile photo. */
export function ProfileDialog({ user, role, open, onClose }: { user: PublicUser; role: string; open: boolean; onClose: () => void }) {
  const { run, busy } = useAction();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const wait = busy || uploading;

  async function choose(file: File) {
    setUploading(true); setError('');
    try { await run({ type: 'profilePhoto', photo: await uploadPhoto(file, { square: true }) }); } catch (e) { setError(e instanceof Error ? e.message : 'We could not save the photo.'); }
    setUploading(false);
  }

  return (
    <Modal open={open} onClose={onClose} title="Your profile" description={role}>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={user.name} photo={user.photo} size={88} />
        <div>
          <div className="flex flex-wrap gap-2">
            <label className={`inline-flex min-h-11 items-center gap-2 rounded-lg bg-gold px-4 text-sm font-semibold text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-dark ${wait ? 'opacity-60' : 'cursor-pointer'}`}>
              <Camera className="size-4" />{uploading ? 'Saving' : user.photo ? 'Change photo' : 'Add a photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" disabled={wait} className="sr-only" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) choose(f); }} />
            </label>
            {user.photo && <SmallButton variant="outline" disabled={wait} onClick={() => run({ type: 'profilePhoto', photo: null })}>Remove</SmallButton>}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{user.role === 'agent' ? 'Visitors see this photo on your listings.' : 'Six Paths sees this photo with your account.'}</p>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <dl className="grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
        {([['Name', user.name], ['Email', user.email], ['Phone', user.phone || 'Not set']] as const).map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-muted-foreground">{k}</dt><dd className="break-words font-medium">{v}</dd></div>)}
      </dl>
      {user.role !== 'admin' && <AccountPanel payee={user.payee} title="Your bank account" text={user.role === 'tenant' ? 'We return your caution deposit here.' : user.role === 'repairer' ? 'We pay you for your jobs here.' : user.lister === 'owner' ? 'We pay you the money from your properties here.' : 'We pay your commission here.'} />}
      <Link href="/forgot-password" className="justify-self-start text-sm font-medium text-gold-dark hover:underline">Change password</Link>
    </Modal>
  );
}
