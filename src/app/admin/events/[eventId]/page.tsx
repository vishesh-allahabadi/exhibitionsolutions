import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { AdminShell } from '@/components/Shell';
import { Button } from '@/components/Button';
import { Card, CardHeader, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { activeSupportGrant } from '@/lib/admin';
import { currentAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { formatDateTime } from '@/lib/strings';

export default async function AdminEventPage({ params }: { params: Promise<{ eventId: string }> }) {
  const admin = await currentAdmin();
  if (!admin) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    include: {
      organiser: true,
      entitlement: true,
      booths: { orderBy: { companyName: 'asc' } },
      _count: { select: { visitors: true, leads: true, scans: true, checkIns: true } }
    }
  });
  if (!event) notFound();
  const [grant, failedEmails, failedSheets, failedWebhooks] = await Promise.all([
    activeSupportGrant(admin.id, event.id),
    prisma.emailLog.findMany({ where: { status: 'FAILED' }, orderBy: { createdAt: 'desc' }, take: 20 }),
    prisma.sheetSyncLog.findMany({ where: { boothId: { in: event.booths.map((booth) => booth.id) }, status: 'FAILED' }, orderBy: { createdAt: 'desc' }, take: 20 }),
    prisma.webhookDelivery.findMany({
      where: {
        endpoint: { eventId: event.id },
        status: { in: ['FAILED', 'ABANDONED'] }
      },
      include: { endpoint: true, outboxEvent: true },
      orderBy: { createdAt: 'desc' },
      take: 20
    })
  ]);
  const actionUrl = `/api/admin/events/${event.id}/actions`;

  return (
    <AdminShell title={event.name} subtitle={`${event.organiser.companyName} · ${event.status}`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard label="Visitors" value={event._count.visitors} />
        <MetricCard label="Leads" value={event._count.leads} />
        <MetricCard label="Scans" value={event._count.scans} />
        <MetricCard label="Check-ins" value={event._count.checkIns} />
        <MetricCard label="Billing" value={event.entitlement?.status || 'Pending'} />
      </div>
      <div className="mt-6">
        <Card>
          <CardHeader eyebrow="Outbound webhooks" title="Failed integration deliveries" description="Organisers can review and test endpoint settings without exposing private booth lead data." />
          <DataTable headers={['Endpoint', 'Event', 'Status', 'Attempt', 'HTTP', 'Next attempt']} rows={failedWebhooks.map((delivery) => [
            delivery.endpoint.name,
            delivery.outboxEvent.type,
            delivery.status,
            delivery.attempt,
            delivery.httpStatus || '-',
            formatDateTime(delivery.nextAttemptAt)
          ])} />
        </Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader eyebrow="Support actions" title="Event controls" description="Every action is written to the admin audit log." />
          <div className="space-y-4">
            {[
              ['extend_access', 'Extend organiser access'],
              ['archive_event', 'Archive event'],
              ['waive_billing', 'Grant pilot billing waiver']
            ].map(([action, label]) => (
              <form key={action} action={actionUrl} method="post" className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <input type="hidden" name="action" value={action} />
                <input name="reason" required minLength={10} placeholder="Required support reason" className="min-h-11 rounded-xl border border-slate-200 px-3" />
                <Button>{label}</Button>
              </form>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader eyebrow="Private data" title="Time-limited support access" description="Private booth leads are inaccessible until a reasoned 30-minute grant is active." />
          {grant ? (
            <div>
              <p className="text-sm text-slate-600">Access expires {formatDateTime(grant.expiresAt)}.</p>
              <Link className="mt-4 inline-flex min-h-11 items-center rounded-full bg-slate-950 px-5 text-sm font-semibold text-white" href={`/admin/events/${event.id}/leads`}>Open private lead support view</Link>
            </div>
          ) : (
            <form action={actionUrl} method="post" className="space-y-3">
              <input type="hidden" name="action" value="grant_support" />
              <textarea name="reason" required minLength={10} placeholder="Explain the customer support need" className="w-full rounded-xl border border-slate-200 p-3" />
              <Button>Grant 30-minute access</Button>
            </form>
          )}
        </Card>
      </div>
      <div className="mt-6">
        <Card>
          <CardHeader eyebrow="Booth access" title="Rotate private dashboard links" description="Rotation revokes the previous link and emails a new one to the booth contact." />
          <DataTable headers={['Booth', 'Contact', 'Expires', 'Rotate']} rows={event.booths.map((booth) => [
            `${booth.boothNumber || '-'} · ${booth.companyName}`,
            booth.email,
            formatDateTime(booth.dashboardAccessExpiresAt),
            <form key={booth.id} action={actionUrl} method="post">
              <input type="hidden" name="action" value="rotate_booth" />
              <input type="hidden" name="targetId" value={booth.id} />
              <input type="hidden" name="reason" value="Private booth access link rotation requested by support" />
              <Button>Rotate</Button>
            </form>
          ])} />
        </Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader eyebrow="Email" title="Failed deliveries" description="Only logs containing the original body can be retried." />
          <DataTable headers={['Recipient', 'Subject', 'Retry']} rows={failedEmails.map((log) => [
            log.to,
            log.subject,
            log.bodyHtml ? <form key={log.id} action={actionUrl} method="post"><input type="hidden" name="action" value="retry_email" /><input type="hidden" name="targetId" value={log.id} /><input type="hidden" name="reason" value="Retry failed email delivery" /><Button>Retry</Button></form> : 'Legacy log'
          ])} />
        </Card>
        <Card>
          <CardHeader eyebrow="Google Sheets" title="Failed lead syncs" description="Retries remain idempotent after a successful delivery." />
          <DataTable headers={['Lead', 'Error', 'Retry']} rows={failedSheets.map((log) => [
            log.leadId || '-',
            log.error || '-',
            log.leadId ? <form key={log.id} action={actionUrl} method="post"><input type="hidden" name="action" value="retry_sheet" /><input type="hidden" name="targetId" value={log.leadId} /><input type="hidden" name="reason" value="Retry failed Google Sheet sync" /><Button>Retry</Button></form> : '-'
          ])} />
        </Card>
      </div>
    </AdminShell>
  );
}
