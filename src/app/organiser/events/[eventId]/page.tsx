import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Button, ButtonLink } from '@/components/Button';
import { Card, CardHeader, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { absoluteUrl } from '@/lib/qr';
import { eventAnalytics, engagementScore } from '@/lib/analytics';

export default async function EventOverviewPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || event.organiserId !== organiser.id) notFound();
  const analytics = await eventAnalytics(event.id);
  const pendingBooths = await prisma.booth.findMany({ where: { eventId: event.id, status: 'PENDING_APPROVAL' }, orderBy: { createdAt: 'desc' } });

  return (
    <DashboardShell title={event.name} subtitle={`${event.venue}, ${event.city}`}>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <ButtonLink href={`/organiser/events/${event.id}/forms`} variant="secondary">Forms</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/exhibitors/upload`} variant="secondary">Exhibitor upload</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/visitors/upload`} variant="secondary">Visitor upload</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/qr-center`} variant="secondary">QR center</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/analytics`} variant="secondary">Analytics</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/exports`} variant="secondary">Exports</ButtonLink>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard label="Registered visitors" value={analytics.visitors} />
        <MetricCard label="Booths" value={analytics.booths} />
        <MetricCard label="Scans" value={analytics.scans} />
        <MetricCard label="Lead exchanges" value={analytics.leads} />
        <MetricCard label="Pending booths" value={pendingBooths.length} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
        <Card>
          <CardHeader eyebrow="Auto-generated links" title="Share these forms" description="Organiser can send these links or embed them on their website." />
          <div className="space-y-3 text-sm">
            <p><span className="font-bold">Visitor form:</span> <span className="break-all text-slate-600">{absoluteUrl(`/e/${event.slug}/visitor-register`)}</span></p>
            <p><span className="font-bold">Exhibitor form:</span> <span className="break-all text-slate-600">{absoluteUrl(`/e/${event.slug}/exhibitor-register`)}</span></p>
          </div>
        </Card>
        <Card>
          <CardHeader eyebrow="Top booths" title="Booth performance" description="Counts only. No private lead details exposed to organiser." />
          <DataTable headers={['Booth', 'Category', 'Scans', 'Leads', 'Score']} rows={analytics.topBooths.map((booth) => [
            <div key="b"><p className="font-bold text-slate-950">{booth.companyName}</p><p className="text-xs text-slate-500">{booth.boothNumber || 'Booth pending'}</p></div>,
            booth.category,
            booth._count.scans,
            booth._count.leads,
            engagementScore(booth._count.scans, booth._count.leads)
          ])} />
        </Card>
      </div>
      <div className="mt-6">
        <Card>
          <CardHeader eyebrow="Approval queue" title="Pending exhibitor registrations" description="Approve real exhibitors before booth QR, dashboard, and sheet provisioning." />
          {pendingBooths.length ? <DataTable headers={['Company', 'Contact', 'Category', 'Booth', 'Approve']} rows={pendingBooths.map((booth) => [
            booth.companyName,
            <div key="c">{booth.contactPerson}<br/><span className="text-xs text-slate-500">{booth.email}</span></div>,
            booth.category,
            booth.boothNumber || 'Unassigned',
            <form key="f" action={`/api/booths/${booth.id}/approve`} method="post"><Button>Approve</Button></form>
          ])} /> : <p className="text-sm text-slate-600">No pending booths. A rare moment of peace.</p>}
        </Card>
      </div>
    </DashboardShell>
  );
}
