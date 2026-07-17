import { notFound, redirect } from 'next/navigation';
import { AdminShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { activeSupportGrant, auditAdminAction } from '@/lib/admin';
import { currentAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/strings';

export default async function AdminPrivateLeadsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const admin = await currentAdmin();
  if (!admin) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event) notFound();
  const grant = await activeSupportGrant(admin.id, event.id);
  if (!grant) notFound();

  const leads = await prisma.lead.findMany({
    where: { eventId: event.id },
    include: { booth: true, visitor: true },
    orderBy: { updatedAt: 'desc' }
  });
  await auditAdminAction({
    adminId: admin.id,
    eventId: event.id,
    action: 'support_access.private_leads_viewed',
    reason: grant.reason,
    targetType: 'Event',
    targetId: event.id,
    metadata: { leadCount: leads.length, grantId: grant.id }
  });

  return (
    <AdminShell title="Private lead support view" subtitle={`${event.name} · access expires ${formatDateTime(grant.expiresAt)}`}>
      <Card>
        <CardHeader eyebrow="Break-glass access" title="Booth-owned lead records" description="Use only for the support reason recorded in the active grant." />
        <DataTable headers={['Booth', 'Visitor', 'Company', 'Phone', 'Email', 'Updated']} rows={leads.map((lead) => [
          lead.booth.companyName,
          lead.visitor.name,
          lead.visitor.company,
          lead.visitor.phone,
          lead.visitor.email,
          formatDateTime(lead.updatedAt)
        ])} />
      </Card>
    </AdminShell>
  );
}
