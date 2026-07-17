import { notFound, redirect } from 'next/navigation';
import { DashboardShell } from '@/components/Shell';
import { Card, CardHeader } from '@/components/Card';
import { DataTable } from '@/components/DataTable';
import { currentOrganiser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { organiserCanAccessEvent } from '@/lib/access';

export default async function ExportsPage({ params }: { params: Promise<{ eventId: string }> }) {
  const organiser = await currentOrganiser();
  if (!organiser) redirect('/organiser/login');
  const { eventId } = await params;
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  if (!event || !organiserCanAccessEvent(event, organiser.id)) notFound();
  const jobs = await prisma.exportJob.findMany({ where: { eventId: event.id }, orderBy: { createdAt: 'desc' } });

  return (
    <DashboardShell title="Exports" subtitle={event.name}>
      <Card>
        <CardHeader eyebrow="Event exports" title="Reports and Excel files" description="Download organiser reports and review generated export files. Private booth lead records stay with the relevant booth owner." />
        {jobs.length ? (
          <DataTable headers={['Type', 'Status', 'File', 'Created']} rows={jobs.map((job) => [job.type, job.status, job.fileUrl || '-', job.createdAt.toLocaleString('en-IN')])} />
        ) : (
          <>
            <p className="text-sm text-slate-600">No export jobs have been created yet. You can download the organiser analytics workbook now.</p>
            <a className="mt-4 inline-flex min-h-11 items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white" href={`/api/exports/event/${event.id}`}>Download organiser analytics Excel</a>
          </>
        )}
      </Card>
    </DashboardShell>
  );
}
