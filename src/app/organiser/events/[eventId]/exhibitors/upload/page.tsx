import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Button } from '@/components/Button';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { organiserCanAccessEvent } from '@/lib/access';

export default async function ExhibitorUploadPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();

  return <DashboardShell title="Upload exhibitors" subtitle={event.name}><Card><CardHeader eyebrow="Excel import" title="Upload booth owner sheet" description="Required columns: booth number, company name, contact person, email, phone, category, hall/zone, catalog URL." /><form action="/api/import/exhibitors" method="post" encType="multipart/form-data" className="space-y-4"><input type="hidden" name="eventId" value={event.id} /><input name="file" type="file" accept=".xlsx,.csv" required className="w-full rounded-2xl border border-slate-200 bg-white p-3" /><Button>Upload exhibitors</Button></form></Card></DashboardShell>;
}
