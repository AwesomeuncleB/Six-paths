'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Action, ActionResult } from './actions';
import { askFirst, type Question } from './confirm';

export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((data as { error?: string }).error || 'Something went wrong. Please try again.');
  return data as T;
}

export const CHANGED = 'sixpaths:changed';

/** Run a server action, ask first when `confirm` is set, toast the outcome and refresh server data. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function run(action: Action, opts: { quiet?: boolean; confirm?: Question } = {}): Promise<ActionResult | null> {
    if (busy || (opts.confirm && !(await askFirst(opts.confirm)))) return null;
    setBusy(true);
    try {
      const result = await postJson<ActionResult>('/api/action', action);
      // The browser is about to leave for Monnify's page, and nothing has changed yet.
      if (result.checkoutUrl) return result;
      if (!opts.quiet) toast.success(result.message);
      router.refresh();
      // Lists that load by themselves listen for this.
      window.dispatchEvent(new Event(CHANGED));
      return result;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Something went wrong.');
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { run, busy };
}
