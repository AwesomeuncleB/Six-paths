import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { AdminDashboard } from '@/components/dashboard/admin';
import { AgentDashboard } from '@/components/dashboard/agent';
import { RepairerDashboard } from '@/components/dashboard/repairer';
import { TenantDashboard } from '@/components/dashboard/tenant';
import { currentUser } from '@/lib/session';
import { tick } from '@/lib/tick';
import { dashboardView } from '@/lib/views';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard', robots: { index: false, follow: false } };

export default async function DashboardPage() {
  await tick();
  const user = await currentUser();
  if (!user) redirect('/signin?next=/dashboard');
  const view = await dashboardView(user);
  return (
    <Suspense>
      {view.role === 'tenant' && <TenantDashboard view={view} />}
      {view.role === 'agent' && <AgentDashboard view={view} />}
      {view.role === 'repairer' && <RepairerDashboard view={view} />}
      {view.role === 'admin' && <AdminDashboard view={view} />}
    </Suspense>
  );
}
