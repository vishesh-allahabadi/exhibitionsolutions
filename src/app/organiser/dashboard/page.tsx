import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { ButtonLink } from '@/components/Button';
import { Card, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDate } from '@/lib/strings';

export default async function OrganiserDashboardPage() {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');

  const events = await prisma.event.findMany({
    where: { organiserId: organiser.id },
    include: { _count: { select: { booths: true, visitors: true, leads: true, scans: true } } },
    orderBy: { createdAt: 'desc' }
  });

  return (
    <DashboardShell title="Organiser dashboard" subtitle={`${organiser.companyName} workspace`}>
      <div className="mb-5 flex flex-wrap justify-end gap-3">
        {organiser.role === 'ADMIN' ? <ButtonLink href="/admin" variant="secondary">Admin operations</ButtonLink> : null}
        <ButtonLink href="/organiser/events/new">Create new event</ButtonLink>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <MetricCard label="Events" value={events.length} />
        <MetricCard label="Visitors" value={events.reduce((sum, event) => sum + event._count.visitors, 0)} />
        <MetricCard label="Booths" value={events.reduce((sum, event) => sum + event._count.booths, 0)} />
        <MetricCard label="Lead exchanges" value={events.reduce((sum, event) => sum + event._count.leads, 0)} />
      </div>
      <div className="mt-6">
        {events.length ? (
          <DataTable headers={['Event', 'Dates', 'Visitors', 'Booths', 'Leads', 'Action']} rows={events.map((event) => [
            <div key="event"><p className="font-bold text-slate-950">{event.name}</p><p className="text-xs text-slate-500">{event.venue}, {event.city}</p></div>,
            `${formatDate(event.startDate)} - ${formatDate(event.endDate)}`,
            event._count.visitors,
            event._count.booths,
            event._count.leads,
            <ButtonLink key="open" href={`/organiser/events/${event.id}`} variant="secondary">Open</ButtonLink>
          ])} />
        ) : (
          <Card><p className="text-slate-600">No events yet. Create the first event and the system will generate visitor and exhibitor forms automatically.</p></Card>
        )}
      </div>
    </DashboardShell>
  );
}
