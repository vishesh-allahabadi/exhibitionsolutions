import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { ButtonLink } from '@/components/Button';
import { Card, CardHeader, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { organiserCanAccessEvent } from '@/lib/access';
import { currentOrganiser } from '@/lib/auth';
import { buildPostEventSummary } from '@/lib/post-event';
import { prisma } from '@/lib/prisma';

export default async function EventSummaryPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const summary = await buildPostEventSummary(event.id);
  return (
    <DashboardShell title="Post-event summary" subtitle={`${event.name} · deterministic operational totals`}>
      <div className="mb-5"><ButtonLink href={`/api/exports/event/${event.id}/summary`} variant="secondary">Download summary JSON</ButtonLink></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Object.entries(summary.totals).map(([label, value]) => <MetricCard key={label} label={label} value={value} />)}
      </div>
      <div className="mt-6">
        <Card>
          <CardHeader eyebrow="Booth counts" title="Event performance by booth" description="No AI-written claims or inferred analysis are included." />
          <DataTable headers={['Booth', 'Company', 'Category', 'Scans', 'Leads']} rows={summary.booths.map((booth) => [
            booth.boothNumber || '-',
            booth.companyName,
            booth.category,
            booth.scans,
            booth.leads
          ])} />
        </Card>
      </div>
    </DashboardShell>
  );
}
