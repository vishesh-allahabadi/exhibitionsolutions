import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { QRCodeBox } from '@/components/QRCodeBox';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { absoluteUrl } from '@/lib/qr';
import { organiserCanAccessEvent } from '@/lib/access';

function EmbedBlock({ title, src }: { title: string; src: string }) {
  const code = `<iframe src="${src}" width="100%" height="720" frameborder="0"></iframe>`;
  return <div className="rounded-2xl bg-slate-950 p-4 text-white"><p className="mb-2 text-sm font-bold">{title}</p><pre className="overflow-x-auto whitespace-pre-wrap text-xs text-slate-200">{code}</pre></div>;
}

export default async function EventFormsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const visitorUrl = absoluteUrl(`/e/${event.slug}/visitor-register`);
  const exhibitorUrl = absoluteUrl(`/e/${event.slug}/exhibitor-register`);

  return (
    <DashboardShell title="Generated forms" subtitle={event.name}>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card><CardHeader eyebrow="Visitor form" title="Visitor registration" description="Share this at entry, pre-registration campaigns, or embed it on the organiser website." /><QRCodeBox value={visitorUrl} label="Visitor registration QR" /></Card>
        <Card><CardHeader eyebrow="Exhibitor form" title="Booth owner registration" description="Exhibitor submissions stay pending until organiser approval." /><QRCodeBox value={exhibitorUrl} label="Exhibitor registration QR" /></Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <EmbedBlock title="Visitor embed code" src={absoluteUrl(`/embed/${event.slug}/visitor-register`)} />
        <EmbedBlock title="Exhibitor embed code" src={absoluteUrl(`/embed/${event.slug}/exhibitor-register`)} />
      </div>
    </DashboardShell>
  );
}
