import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Button, ButtonLink } from '@/components/Button';
import { Card, CardHeader, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { absoluteUrl } from '@/lib/qr';
import { eventAnalytics, engagementScore } from '@/lib/analytics';
import { organiserCanAccessEvent } from '@/lib/access';

export default async function EventOverviewPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { entitlement: true } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const analytics = await eventAnalytics(event.id);
  const pendingBooths = await prisma.booth.findMany({ where: { eventId: event.id, status: 'PENDING_APPROVAL' }, orderBy: { createdAt: 'desc' } });

  return (
    <DashboardShell title={event.name} subtitle={`${event.venue}, ${event.city}`}>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ButtonLink href={`/organiser/events/${event.id}/forms`} variant="secondary">Forms</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/exhibitors/upload`} variant="secondary">Exhibitor upload</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/visitors/upload`} variant="secondary">Visitor upload</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/qr-center`} variant="secondary">QR center</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/analytics`} variant="secondary">Analytics</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/exports`} variant="secondary">Exports</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/staff`} variant="secondary">Event staff</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/duplicates`} variant="secondary">Duplicates</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/billing`} variant="secondary">Billing</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/integrations`} variant="secondary">Integrations</ButtonLink>
        <ButtonLink href={`/organiser/events/${event.id}/summary`} variant="secondary">Post-event summary</ButtonLink>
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
          <CardHeader eyebrow="Event controls" title="Status and registration access" description={`Publishing live follows the configured billing policy. Current entitlement: ${event.entitlement?.status || 'PENDING'}.`} />
          <form action={`/api/events/${event.id}/settings`} method="post" className="grid gap-4 sm:grid-cols-[minmax(180px,260px)_1fr_auto] sm:items-end">
            <label className="block text-sm font-semibold text-slate-800">
              Status
              <select name="status" defaultValue={event.status} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3">
                <option value="DRAFT">Draft</option>
                <option value="LIVE">Live</option>
                <option value="COMPLETED">Completed</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-5 pb-2 text-sm font-semibold text-slate-700">
              <label className="flex items-center gap-2"><input type="checkbox" name="visitorFormEnabled" defaultChecked={event.visitorFormEnabled} className="h-5 w-5" /> Visitor form</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="exhibitorFormEnabled" defaultChecked={event.exhibitorFormEnabled} className="h-5 w-5" /> Exhibitor form</label>
            </div>
            <Button>Save controls</Button>
          </form>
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
          ])} /> : <p className="text-sm text-slate-600">No pending booth approvals right now.</p>}
        </Card>
      </div>
    </DashboardShell>
  );
}
