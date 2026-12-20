'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Button } from '@/components/ui/button';
import { browsePath } from '@/lib/urls';

type Values = { max?: string; beds?: string; sort?: string };
const sorts = [['', 'Featured first'], ['low', 'Lowest price'], ['high', 'Highest price'], ['new', 'Newest']];

/** Price, bedrooms and order. Opens from the bottom on a phone and in the middle on a wide screen. */
export function Filters({ values, keep, unit, hasBeds, count }: { values: Values; keep: Record<string, string | undefined>; unit: string; hasBeds: boolean; count: number }) {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const router = useRouter();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const search: Record<string, string | undefined> = { ...keep };
    new FormData(e.currentTarget).forEach((v, k) => { search[k] = String(v).trim(); });
    start(() => router.push(browsePath(search)));
    setOpen(false);
  }
  const pill = 'relative flex min-h-11 cursor-pointer items-center rounded-chip border border-line-input px-4 transition-colors hover:border-text has-checked:border-text has-checked:bg-ink has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold-dark';
  const pills = (name: string, options: string[][], value = '') => options.map(([v, label]) => (
    <label key={v} className={pill}><input type="radio" name={name} value={v} defaultChecked={value === v} className="sr-only" />{label}</label>
  ));
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild><Button variant="outline" loading={busy}><SlidersHorizontal strokeWidth={1.5} />Filters{count > 0 && ` (${count})`}</Button></Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/50" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-t-photo bg-surface text-text shadow-float outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-full sm:max-w-lg sm:-translate-1/2 sm:rounded-photo">
          <div className="flex items-center justify-between border-b border-line py-2 pl-6 pr-2">
            <Dialog.Title className="text-xl font-semibold">Filters</Dialog.Title>
            <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Close filters"><X strokeWidth={1.5} /></Button></Dialog.Close>
          </div>
          <form onSubmit={submit}>
            <div className="space-y-6 p-6">
              <label className="block font-semibold">Highest price{unit && ` ${unit.replace('/ ', 'per ')}`} (₦)
                <input name="max" type="number" inputMode="numeric" min={0} defaultValue={values.max} placeholder="No limit" className="focus-ring mt-2 h-11 w-full rounded-input border border-line-input bg-surface px-3 font-normal placeholder:text-text-muted" />
              </label>
              {hasBeds && <fieldset><legend className="mb-2 font-semibold">Bedrooms</legend><div className="flex flex-wrap gap-2">{pills('beds', [['', 'Any'], ...['1', '2', '3', '4', '5'].map(n => [n, `${n}+`])], values.beds)}</div></fieldset>}
              <fieldset><legend className="mb-2 font-semibold">Order</legend><div className="flex flex-wrap gap-2">{pills('sort', sorts, values.sort)}</div></fieldset>
            </div>
            <div className="sticky bottom-0 border-t border-line bg-surface px-6 py-4"><Button type="submit" className="w-full">Show listings</Button></div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
