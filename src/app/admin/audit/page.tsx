import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/strings';

export default async function AdminAuditPage() {
  const admin = await currentAdmin();
  if (!admin) redirect('/organiser/login');
  const logs = await prisma.adminAuditLog.findMany({
    include: { admin: true, event: true },
    orderBy: { createdAt: 'desc' },
    take: 200
  });
  return (
    <AdminShell title="Admin audit log" subtitle="Immutable support and access activity">
      <Card>
        <CardHeader eyebrow="Audit" title="Recent admin actions" description="Reasons are required for sensitive support operations." />
        <DataTable headers={['Time', 'Admin', 'Event', 'Action', 'Reason']} rows={logs.map((log) => [
          formatDateTime(log.createdAt),
          log.admin.email,
          log.event?.name || '-',
          log.action,
          log.reason || '-'
        ])} />
      </Card>
    </AdminShell>
  );
}
