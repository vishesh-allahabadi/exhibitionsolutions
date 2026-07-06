import { notFound } from 'next/navigation';
import { PublicEventShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { QRCodeBox } from '@/components/QRCodeBox';
import { prisma } from '@/lib/prisma';
import { absoluteUrl } from '@/lib/qr';
import { formatDateTime } from '@/lib/strings';

export default async function VisitorBadgePage({ params }: { params: Promise<{ visitorToken: string }> }) {
  const { visitorToken } = await params;
  const visitor = await prisma.visitor.findUnique({ where: { badgeToken: visitorToken }, include: { event: true, leads: { include: { booth: true }, orderBy: { updatedAt: 'desc' } } } });
  if (!visitor) notFound();
  const badgeUrl = absoluteUrl(`/v/${visitor.badgeToken}`);

  return (
    <PublicEventShell event={visitor.event}>
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <Card><CardHeader eyebrow="Visitor badge" title={visitor.name} description={`${visitor.company} · ${visitor.designation}`} /><QRCodeBox value={badgeUrl} label="Show this badge QR to booth owners" /></Card>
        <Card><CardHeader eyebrow="Your expo profile" title="Registered details" description="These details are shared only with booths you interact with." /><div className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2"><p><strong>Phone:</strong><br />{visitor.phone}</p><p><strong>Email:</strong><br />{visitor.email}</p><p><strong>City:</strong><br />{visitor.city}</p><p><strong>Interest:</strong><br />{visitor.interestCategory}</p></div></Card>
      </div>
      <Card className="mt-5"><CardHeader eyebrow="Saved booths" title="Booths you interacted with" description="Your exchanged booth details stay here." />{visitor.leads.length ? <DataTable headers={['Booth', 'Company', 'Contact', 'Time']} rows={visitor.leads.map((lead) => [lead.booth.boothNumber || '-', lead.booth.companyName, lead.booth.email, formatDateTime(lead.updatedAt)])} /> : <p className="text-sm text-slate-600">No booth interactions yet. Scan a booth QR or show this badge QR to a booth owner.</p>}</Card>
    </PublicEventShell>
  );
}
