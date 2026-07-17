import { notFound } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { ButtonLink } from '@/components/Button';
import { Card, CardHeader, MetricCard } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { QRCodeBox } from '@/components/QRCodeBox';
import { prisma } from '@/lib/prisma';
import { absoluteUrl } from '@/lib/qr';
import { formatDateTime } from '@/lib/strings';
import { boothDashboardIsActive } from '@/lib/access';
import { boothIdForMagicToken } from '@/lib/booth-access';

export default async function BoothDashboardPage({ params }: { params: Promise<{ magicToken: string }> }) {
  const { magicToken } = await params;
  const boothId = await boothIdForMagicToken(magicToken);
  const booth = boothId ? await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true, leads: { include: { visitor: true }, orderBy: { updatedAt: 'desc' } }, _count: { select: { scans: true, leads: true } } } }) : null;
  if (!booth || !boothDashboardIsActive(booth)) notFound();
  const boothUrl = absoluteUrl(`/e/${booth.event.slug}/booth/${booth.boothQrToken}`);

  return (
    <DashboardShell title={booth.companyName} subtitle={`${booth.event.name} · Booth ${booth.boothNumber || 'pending'}`} organiserNav={false}>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row"><ButtonLink href={`/booth/${magicToken}/scan`}>Scan visitor badge</ButtonLink><ButtonLink href={`/booth/${magicToken}/edit`} variant="secondary">Edit booth profile</ButtonLink></div>
      <div className="grid gap-4 sm:grid-cols-3"><MetricCard label="Booth QR scans" value={booth._count.scans} /><MetricCard label="Leads" value={booth._count.leads} /><MetricCard label="Google Sheet" value={booth.sheetUrl ? 'Ready' : 'Pending'} /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]"><Card><CardHeader eyebrow="Booth QR" title="Print/display this QR" description="Visitors scan this to view booth profile and share details." /><QRCodeBox value={boothUrl} label="Booth QR" /></Card><Card><CardHeader eyebrow="Leads" title="Private booth leads" description="Only this booth owner can view these visitor details." />{booth.leads.length ? <DataTable headers={['Visitor', 'Company', 'Phone', 'Email', 'Note', 'Time']} rows={booth.leads.map((lead) => [lead.visitor.name, lead.visitor.company, lead.visitor.phone, lead.visitor.email, lead.visitorNote || lead.boothOwnerNote || '-', formatDateTime(lead.updatedAt)])} /> : <p className="text-sm text-slate-600">No leads yet. Display the booth QR or scan visitor badge QRs from the scanner page.</p>}</Card></div>
    </DashboardShell>
  );
}
