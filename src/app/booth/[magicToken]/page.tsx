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

const stages = ['NEW', 'CONTACTED', 'QUALIFIED', 'FOLLOW_UP', 'CLOSED_WON', 'CLOSED_LOST'] as const;

export default async function BoothDashboardPage({
  params,
  searchParams
}: {
  params: Promise<{ magicToken: string }>;
  searchParams: Promise<{ q?: string; stage?: string }>;
}) {
  const { magicToken } = await params;
  const boothId = await boothIdForMagicToken(magicToken);
  const booth = boothId ? await prisma.booth.findUnique({ where: { id: boothId }, include: { event: true, _count: { select: { scans: true, leads: true } } } }) : null;
  if (!booth || !boothDashboardIsActive(booth)) notFound();
  const { q = '', stage = '' } = await searchParams;
  const stageFilter = stages.includes(stage as typeof stages[number]) ? stage as typeof stages[number] : undefined;
  const leads = await prisma.lead.findMany({
    where: {
      boothId: booth.id,
      ...(stageFilter ? { stage: stageFilter } : {}),
      ...(q ? { OR: [
        { visitor: { name: { contains: q, mode: 'insensitive' } } },
        { visitor: { company: { contains: q, mode: 'insensitive' } } },
        { visitor: { email: { contains: q, mode: 'insensitive' } } }
      ] } : {})
    },
    include: { visitor: true, notes: { orderBy: { createdAt: 'desc' }, take: 3 } },
    orderBy: { updatedAt: 'desc' }
  });
  const boothUrl = absoluteUrl(`/e/${booth.event.slug}/booth/${booth.boothQrToken}`);

  return (
    <DashboardShell title={booth.companyName} subtitle={`${booth.event.name} · Booth ${booth.boothNumber || 'pending'}`} organiserNav={false}>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row"><ButtonLink href={`/booth/${magicToken}/scan`}>Scan visitor badge</ButtonLink><ButtonLink href={`/booth/${magicToken}/edit`} variant="secondary">Edit booth profile</ButtonLink><ButtonLink href={`/api/exports/booth/${magicToken}`} variant="secondary">Export leads</ButtonLink></div>
      <div className="grid gap-4 sm:grid-cols-3"><MetricCard label="Booth QR scans" value={booth._count.scans} /><MetricCard label="Leads" value={booth._count.leads} /><MetricCard label="Google Sheet" value={booth.sheetUrl ? 'Ready' : 'Pending'} /></div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card><CardHeader eyebrow="Booth QR" title="Print/display this QR" description="Visitors scan this to view booth profile and share details." /><QRCodeBox value={boothUrl} label="Booth QR" /></Card>
        <Card>
          <CardHeader eyebrow="Leads" title="Private booth leads" description="Search, qualify, and follow up only on leads generated for this booth." />
          <form className="mb-4 grid gap-3 sm:grid-cols-[1fr_180px_auto]">
            <input name="q" defaultValue={q} placeholder="Search name, company, email" className="min-h-11 rounded-xl border border-slate-200 px-3" />
            <select name="stage" defaultValue={stage} className="min-h-11 rounded-xl border border-slate-200 px-3"><option value="">All stages</option>{stages.map((value) => <option key={value} value={value}>{value.replace('_', ' ')}</option>)}</select>
            <button className="min-h-11 rounded-full bg-slate-950 px-5 text-sm font-semibold text-white">Filter</button>
          </form>
          {leads.length ? <DataTable headers={['Visitor', 'Contact', 'Stage and follow-up', 'Notes', 'Update']} rows={leads.map((lead) => [
            <div key="v"><p className="font-semibold">{lead.visitor.name}</p><p className="text-xs text-slate-500">{lead.visitor.company}</p></div>,
            <div key="c"><p>{lead.visitor.phone}</p><p className="text-xs">{lead.visitor.email}</p></div>,
            <div key="s"><p>{lead.stage.replace('_', ' ')}</p><p className="text-xs text-slate-500">{lead.nextFollowUpAt ? formatDateTime(lead.nextFollowUpAt) : 'No follow-up scheduled'}</p></div>,
            <div key="n" className="space-y-1 text-xs">{lead.notes.length ? lead.notes.map((note) => <p key={note.id}>{note.body}</p>) : <p>{lead.visitorNote || lead.boothOwnerNote || '-'}</p>}</div>,
            <form key="f" action={`/api/booth/${magicToken}/leads/${lead.id}`} method="post" className="min-w-56 space-y-2">
              <select name="stage" defaultValue={lead.stage} className="min-h-10 w-full rounded-lg border border-slate-200 px-2">{stages.map((value) => <option key={value} value={value}>{value.replace('_', ' ')}</option>)}</select>
              <input type="datetime-local" name="nextFollowUpAt" defaultValue={lead.nextFollowUpAt?.toISOString().slice(0, 16) || ''} className="min-h-10 w-full rounded-lg border border-slate-200 px-2" />
              <textarea name="note" maxLength={2000} placeholder="Append a note" className="w-full rounded-lg border border-slate-200 p-2" />
              <button className="min-h-10 w-full rounded-full bg-[#0a63ff] px-3 text-sm font-semibold text-white">Save lead</button>
            </form>
          ])} /> : <p className="text-sm text-slate-600">No leads match this view.</p>}
        </Card>
      </div>
    </DashboardShell>
  );
}
