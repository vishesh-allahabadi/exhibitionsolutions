import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/Shell';
import { Card, CardHeader, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/strings';

export default async function AdminPage() {
  const admin = await currentAdmin();
  if (!admin) redirect('/organiser/login');

  const [organisers, events, booths, failedEmails, failedSheets, failedWebhooks, billingReviews, recentEvents, demoRequests] = await Promise.all([
    prisma.organiser.count(),
    prisma.event.count(),
    prisma.booth.count(),
    prisma.emailLog.count({ where: { status: 'FAILED' } }),
    prisma.sheetSyncLog.count({ where: { status: 'FAILED' } }),
    prisma.webhookDelivery.count({ where: { status: { in: ['FAILED', 'ABANDONED'] } } }),
    prisma.eventEntitlement.count({ where: { reviewRequiredAt: { not: null } } }),
    prisma.event.findMany({
      include: { organiser: true, entitlement: true, _count: { select: { booths: true, visitors: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 20
    }),
    prisma.demoRequest.findMany({ where: { status: 'new' }, orderBy: { createdAt: 'desc' }, take: 20 })
  ]);

  return (
    <AdminShell title="Operations overview" subtitle={`Signed in as ${admin.email}`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Organisers" value={organisers} />
        <MetricCard label="Events" value={events} />
        <MetricCard label="Booths" value={booths} />
        <MetricCard label="Failed emails" value={failedEmails} />
        <MetricCard label="Failed Sheet syncs" value={failedSheets} />
        <MetricCard label="Failed webhooks" value={failedWebhooks} />
        <MetricCard label="Billing reviews" value={billingReviews} />
        <MetricCard label="Demo requests" value={demoRequests.length} />
      </div>
      <div className="mt-6">
        <Card>
          <CardHeader eyebrow="Support queue" title="Recent events" description="Operational metadata only. Private booth leads require a time-limited support grant." />
          <DataTable
            headers={['Event', 'Organiser', 'Status', 'Billing', 'Access expires', 'Visitors', 'Booths', 'Open']}
            rows={recentEvents.map((event) => [
              event.name,
              event.organiser.companyName,
              event.status,
              event.entitlement?.status || 'Not configured',
              formatDateTime(event.organiserAccessExpiresAt),
              event._count.visitors,
              event._count.booths,
              <Link key={event.id} className="font-semibold text-[#0a63ff]" href={`/admin/events/${event.id}`}>Review</Link>
            ])}
          />
        </Card>
      </div>
      <div className="mt-6">
        <Card>
          <CardHeader eyebrow="Commercial queue" title="New demo requests" description="Contact details are visible only to authenticated Bigdoor admins." />
          <DataTable headers={['Name', 'Company', 'Email', 'Phone', 'Use case', 'Received']} rows={demoRequests.map((request) => [
            request.name,
            request.company,
            request.email,
            request.phone || '-',
            request.useCase,
            formatDateTime(request.createdAt)
          ])} />
        </Card>
      </div>
    </AdminShell>
  );
}
