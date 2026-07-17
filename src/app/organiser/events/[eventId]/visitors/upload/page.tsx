import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { Button } from '@/components/Button';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { organiserCanAccessEvent } from '@/lib/access';

export default async function VisitorUploadPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();

  return <DashboardShell title="Upload visitors" subtitle={event.name}><Card><CardHeader eyebrow="Excel import" title="Upload pre-registered visitors" description="Required columns: name, phone, email, company, designation, city, interest category." /><form action="/api/import/visitors" method="post" encType="multipart/form-data" className="space-y-4"><input type="hidden" name="eventId" value={event.id} /><input name="file" type="file" accept=".xlsx,.csv" required className="w-full rounded-2xl border border-slate-200 bg-white p-3" /><Button>Upload visitors</Button></form></Card></DashboardShell>;
}
