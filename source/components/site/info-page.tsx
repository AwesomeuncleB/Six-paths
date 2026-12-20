import { Breadcrumb } from './breadcrumb';

/** The frame for company pages: breadcrumb, heading and text. */
export function InfoPage({ title, path, wide = false, children }: { title: string; path: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className="page-width min-h-[60vh] py-(--section-space)">
      <Breadcrumb current={title} path={path} />
      <h1 className="mt-4 text-3xl font-semibold lg:text-4xl">{title}</h1>
      <div className={`mt-4 space-y-4 ${wide ? '' : 'max-w-2xl'}`}>{children}</div>
    </div>
  );
}
