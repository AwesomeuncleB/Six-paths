'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Panel, SmallButton, Table, fieldClass } from './ui';
import type { ListKind, ListPage, ListQuery } from '@/lib/admin-lists';
import { CHANGED, postJson } from '@/lib/client';

type Filters = Partial<Omit<ListQuery, 'kind' | 'page'>>;

/** One page of an admin list. It loads again after each action, and an old reply never replaces a newer one. */
export function useList<K extends ListKind>(kind: K, filters: Filters = {}) {
  const key = JSON.stringify(filters);
  const [at, setAt] = useState({ key, page: 1 });
  const [data, setData] = useState<ListPage<K> | null>(null);
  const [error, setError] = useState('');
  // New filters start at page 1.
  const page = at.key === key ? at.page : 1;
  useEffect(() => {
    let current = true;
    const load = () => postJson<ListPage<K>>('/api/admin/list', { kind, page, ...(JSON.parse(key) as Filters) })
      .then(r => { if (current) { setData(r); setError(''); } }, e => { if (current) setError(e instanceof Error ? e.message : 'We could not load this list.'); });
    // Waits until the admin stops typing.
    const t = setTimeout(load, key === '{}' ? 0 : 250);
    window.addEventListener(CHANGED, load);
    return () => { current = false; clearTimeout(t); window.removeEventListener(CHANGED, load); };
  }, [kind, page, key]);
  return { data, error, setPage: (n: number) => setAt({ key, page: n }) };
}

export function Pager({ data, setPage }: { data: { page: number; pages: number }; setPage: (n: number) => void }) {
  if (data.pages < 2) return null;
  return (
    <div className="mt-10 flex items-center justify-between gap-3 text-sm">
      <SmallButton variant="outline" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>Previous</SmallButton>
      <span className="tabular text-muted-foreground">Page {data.page.toLocaleString('en-NG')} of {data.pages.toLocaleString('en-NG')}</span>
      <SmallButton variant="outline" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}>Next</SmallButton>
    </div>
  );
}

/** A panel with a list from the server. `row` gets the page too, for the names of people and listings. */
export function PagedPanel<K extends ListKind>({ kind, title, description, action, head, row, empty, search, hideEmpty }: {
  kind: K; title: string; description?: string; action?: ReactNode; head: string[]; row: (r: ListPage<K>['rows'][number], page: ListPage<K>) => ReactNode[]; empty: string; search?: string; hideEmpty?: boolean;
}) {
  const [q, setQ] = useState('');
  const { data, error, setPage } = useList(kind, search ? { q } : {});
  if (hideEmpty && !data?.total) return null;
  return (
    <Panel title={title} description={data && data.total > 25 ? `${data.total.toLocaleString('en-NG')} in total` : description} action={action}>
      {search && <label className="relative mb-10 block"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input type="search" aria-label={search} placeholder={search} className={`${fieldClass} mt-0 pl-9`} value={q} onChange={e => setQ(e.target.value)} /></label>}
      {error ? <p role="alert" className="py-2 text-sm text-error">{error}</p> : data ? <Table head={head} rows={data.rows.map(r => row(r, data))} empty={q ? 'Nothing matches this search.' : empty} /> : <p className="py-6 text-center text-sm text-muted-foreground">Loading</p>}
      {data && <Pager data={data} setPage={setPage} />}
    </Panel>
  );
}
