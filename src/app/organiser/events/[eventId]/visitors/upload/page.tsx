import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { ImportPreviewForm } from '@/components/ImportPreviewForm';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { organiserCanAccessEvent } from '@/lib/access';

export default async function VisitorUploadPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();

  return <DashboardShell title="Upload visitors" subtitle={event.name}><Card><CardHeader eyebrow="Excel import" title="Preview pre-registered visitors" description="Required columns: name, phone, email, company, designation, city, interest category." /><ImportPreviewForm endpoint="/api/import/visitors" eventId={event.id} description="Preview detects invalid rows and phone/email identity conflicts before any record is written." /></Card></DashboardShell>;
}
