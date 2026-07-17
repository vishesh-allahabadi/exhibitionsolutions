import { notFound } from 'next/navigation';
import { CheckInScanner } from '@/components/CheckInScanner';
import { Button } from '@/components/Button';
import { Card, CardHeader, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { PublicEventShell } from '@/components/Shell';
import { prisma } from '@/lib/prisma';
import { normalizeEmail, normalizePhone } from '@/lib/identity';
import { staffAccessIsActive, staffForToken } from '@/lib/staff';
import { formatDateTime } from '@/lib/strings';

export default async function StaffCheckInPage({
  params,
  searchParams
}: {
  params: Promise<{ staffToken: string }>;
  searchParams: Promise<{ q?: string; checked?: string }>;
}) {
  const { staffToken } = await params;
  const staff = await staffForToken(staffToken);
  if (!staff || !staffAccessIsActive(staff)) notFound();
  const { q = '' } = await searchParams;
  const normalizedQueryPhone = normalizePhone(q);
  const normalizedQueryEmail = normalizeEmail(q);
  const [checkInCount, matches] = await Promise.all([
    prisma.checkIn.count({ where: { eventId: staff.eventId } }),
    q.trim().length >= 2 ? prisma.visitor.findMany({
      where: {
        eventId: staff.eventId,
        OR: [
          { name: { contains: q.trim(), mode: 'insensitive' } },
          ...(normalizedQueryPhone ? [{ normalizedPhone: { contains: normalizedQueryPhone } }] : []),
          ...(normalizedQueryEmail.includes('@') ? [{ normalizedEmail: normalizedQueryEmail }] : [])
        ]
      },
      include: { checkIns: { where: { eventId: staff.eventId }, take: 1 } },
      take: 20
    }) : []
  ]);

  return (
    <PublicEventShell event={staff.event}>
      <div className="grid gap-4 sm:grid-cols-2">
        <MetricCard label="Checked in" value={checkInCount} />
        <MetricCard label="Staff access" value={staff.role === 'CHECK_IN' ? 'Check-in desk' : 'Operations'} helper={`Expires ${formatDateTime(staff.expiresAt)}`} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
        <Card>
          <CardHeader eyebrow="Badge scanner" title="Scan visitor badge" description="Repeat scans do not create duplicate check-ins." />
          <CheckInScanner staffToken={staffToken} />
        </Card>
        <Card>
          <CardHeader eyebrow="Manual lookup" title="Search registered visitors" description="Search by name, phone, or exact email when a badge cannot be scanned." />
          <form className="mb-4 flex gap-2">
            <input name="q" defaultValue={q} placeholder="Name, phone, or email" className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3" />
            <Button>Search</Button>
          </form>
          {matches.length ? <DataTable headers={['Visitor', 'Company', 'Status', 'Action']} rows={matches.map((visitor) => [
            visitor.name,
            visitor.company,
            visitor.checkIns.length ? 'Checked in' : 'Not checked in',
            <form key={visitor.id} action={`/api/staff/${staffToken}/check-in`} method="post"><input type="hidden" name="visitorId" value={visitor.id} /><input type="hidden" name="source" value="SEARCH" /><Button>{visitor.checkIns.length ? 'Confirm' : 'Check in'}</Button></form>
          ])} /> : <p className="text-sm text-slate-600">{q ? 'No matching registered visitors.' : 'Enter a search term to find a visitor.'}</p>}
        </Card>
      </div>
    </PublicEventShell>
  );
}
