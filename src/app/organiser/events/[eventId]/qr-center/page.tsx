import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { QRCodeBox } from '@/components/QRCodeBox';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { absoluteUrl } from '@/lib/qr';
import { organiserCanAccessEvent } from '@/lib/access';

export default async function QrCenterPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId }, include: { booths: true, visitors: true } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const registrationUrl = absoluteUrl(`/e/${event.slug}/visitor-register`);

  return (
    <DashboardShell title="QR center" subtitle={event.name}>
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card><CardHeader eyebrow="Entry QR" title="Visitor registration QR" description="Print this at entry desks and pre-event materials." /><QRCodeBox value={registrationUrl} label="Event registration" /></Card>
        <Card><CardHeader eyebrow="Booth QRs" title="Approved booth QR links" description="Each booth QR points to its public booth profile and lead sharing flow." /><DataTable headers={['Booth', 'Company', 'Status', 'QR URL']} rows={event.booths.map((booth) => [booth.boothNumber || 'Pending', booth.companyName, booth.status, <span key="u" className="break-all text-xs">{absoluteUrl(`/e/${event.slug}/booth/${booth.boothQrToken}`)}</span>])} /></Card>
      </div>
      <div className="mt-6"><Card><CardHeader eyebrow="Visitor badges" title="Generated badge QR count" description="Visitor badge QR codes are available from each visitor badge page. Bulk print pack generation is wired as an export job in the next iteration." /><p className="text-4xl font-black text-slate-950">{event.visitors.length}</p><p className="mt-2 text-sm text-slate-500">visitor badges generated</p></Card></div>
    </DashboardShell>
  );
}
