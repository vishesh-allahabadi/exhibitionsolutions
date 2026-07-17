import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentOrganiser } from '@/lib/auth';
import { organiserCanAccessEvent } from '@/lib/access';
import { prisma } from '@/lib/prisma';
import { absoluteUrl } from '@/lib/qr';
import { formatDateTime } from '@/lib/strings';

export default async function EventStaffPage({
  params,
  searchParams
}: {
  params: Promise<{ eventId: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const staff = await prisma.eventStaff.findMany({
    where: { eventId: event.id },
    include: { _count: { select: { checkIns: true } } },
    orderBy: { createdAt: 'desc' }
  });
  const { token } = await searchParams;

  return (
    <DashboardShell title="Event staff access" subtitle={event.name}>
      {token ? (
        <Card>
          <CardHeader eyebrow="Copy now" title="New staff access link" description="This bearer link is shown once. Store it in the approved event operations channel." />
          <p className="break-all rounded-xl bg-slate-50 p-3 text-sm">{absoluteUrl(`/staff/${token}/check-in`)}</p>
        </Card>
      ) : null}
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card>
          <CardHeader eyebrow="Scoped access" title="Create staff link" description="Check-in staff can access only the selected event until the link expires." />
          <form action={`/api/events/${event.id}/staff`} method="post" className="space-y-4">
            <input type="hidden" name="action" value="create" />
            <label className="block text-sm font-semibold">Staff name<input name="name" required minLength={2} className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-3" /></label>
            <label className="block text-sm font-semibold">Role<select name="role" className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 px-3"><option value="CHECK_IN">Check-in</option><option value="OPS">Operations</option></select></label>
            <Button>Create access link</Button>
          </form>
        </Card>
        <Card>
          <CardHeader eyebrow="Active links" title="Event staff" description="Revoke a link immediately when a device or staff assignment changes." />
          <DataTable headers={['Name', 'Role', 'Expires', 'Check-ins', 'Status', 'Actions']} rows={staff.map((member) => [
            member.name,
            member.role,
            formatDateTime(member.expiresAt),
            member._count.checkIns,
            member.revokedAt ? 'Revoked' : member.expiresAt > new Date() ? 'Active' : 'Expired',
            <div key={member.id} className="flex flex-wrap gap-2">
              <form action={`/api/events/${event.id}/staff`} method="post"><input type="hidden" name="action" value="rotate" /><input type="hidden" name="staffId" value={member.id} /><Button>Rotate</Button></form>
              {!member.revokedAt ? <form action={`/api/events/${event.id}/staff`} method="post"><input type="hidden" name="action" value="revoke" /><input type="hidden" name="staffId" value={member.id} /><Button>Revoke</Button></form> : null}
            </div>
          ])} />
        </Card>
      </div>
    </DashboardShell>
  );
}
