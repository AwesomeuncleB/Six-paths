'use client';
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { onQuestion, type Question } from '@/lib/confirm';
import { SmallButton } from './ui';

/** Shows the questions from `askFirst`, one at a time. Closing the window means no. */
export function ConfirmHost() {
  const [q, setQ] = useState<(Question & { answer: (yes: boolean) => void }) | null>(null);
  useEffect(() => { onQuestion(setQ); return () => onQuestion(null); }, []);
  const answer = (yes: boolean) => { q?.answer(yes); setQ(null); };
  return (
    <Dialog open={!!q} onOpenChange={v => { if (!v) answer(false); }}>
      {q && (
        <DialogContent role="alertdialog" showCloseButton={false} className="sm:max-w-md">
          <DialogHeader><DialogTitle>{q.title}</DialogTitle><DialogDescription className="whitespace-pre-line text-foreground">{q.text}</DialogDescription></DialogHeader>
          <div className="flex flex-wrap justify-end gap-2">
            <SmallButton variant="outline" onClick={() => answer(false)}>Cancel</SmallButton>
            <SmallButton variant={q.danger ? 'danger' : 'gold'} onClick={() => answer(true)}>{q.button}</SmallButton>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
